const { UniqueConstraintError } = require('sequelize');
const sequelize = require('../config/database');
const { Message, WebhookEvent } = require('../models');
const ApiError = require('../utils/ApiError');

const STATUS_RANK = { QUEUED: 0, SENT: 1, DELIVERED: 2, READ: 3, FAILED: 4 };
const TIMESTAMP_FIELD = { SENT: 'sentAt', DELIVERED: 'deliveredAt', READ: 'readAt', FAILED: 'failedAt' };

async function processProviderEvent(payload) {
  // The event row and message update commit together. A unique eventId is the idempotency key.
  try {
    return await sequelize.transaction(async transaction => {
      const existing = await WebhookEvent.findOne({ where: { eventId: payload.eventId }, transaction });
      if (existing) return { duplicate: true, event: existing };

      const message = await Message.findByPk(payload.messageId, { transaction, lock: transaction.LOCK.UPDATE });
      if (!message) throw new ApiError(404, 'Message not found for webhook event');

      const event = await WebhookEvent.create({ ...payload, occurredAt: new Date(payload.occurredAt), processed: true }, { transaction });
      const incomingTime = new Date(payload.occurredAt);
      const currentTime = message.lastStatusAt ? new Date(message.lastStatusAt) : null;
      const isNewer = !currentTime || incomingTime.getTime() >= currentTime.getTime();
      const isForward = STATUS_RANK[payload.status] > STATUS_RANK[message.status];
      const validTransition = !(payload.status === 'FAILED' && message.status === 'READ');

      // FAILED is terminal. Older events and lower/equal-ranked statuses are recorded but never regress state.
      if (isNewer && isForward && validTransition && message.status !== 'FAILED') {
        message.status = payload.status;
        message.lastStatusAt = incomingTime;
        message[TIMESTAMP_FIELD[payload.status]] = incomingTime;
        await message.save({ transaction });
      }
      return { duplicate: false, event, message, applied: Boolean(isNewer && isForward && validTransition && message.status === payload.status) };
    });
  } catch (error) {
    if (error instanceof UniqueConstraintError) {
      const event = await WebhookEvent.findOne({ where: { eventId: payload.eventId } });
      if (event) return { duplicate: true, event };
    }
    throw error;
  }
}
module.exports = { processProviderEvent };
