const { Op } = require('sequelize');
const { Message } = require('../models');
const ApiError = require('../utils/ApiError');

async function createMessage(payload, tenantId) {
  if (payload.tenantId !== tenantId) throw new ApiError(403, 'tenantId must match x-tenant-id');
  return Message.create({ ...payload, tenantId, status: 'QUEUED' });
}

async function getMessage(messageId, tenantId) {
  const message = await Message.findOne({ where: { id: messageId, tenantId } });
  if (!message) throw new ApiError(404, 'Message not found');
  return message;
}

async function listConversationMessages(conversationId, tenantId, limit, cursor) {
  const where = { conversationId, tenantId };
  if (cursor) {
    const cursorMessage = await Message.findOne({ where: { id: cursor, conversationId, tenantId }, attributes: ['id', 'createdAt'] });
    if (!cursorMessage) throw new ApiError(400, 'Invalid cursor for this conversation');
    where[Op.or] = [
      { createdAt: { [Op.gt]: cursorMessage.createdAt } },
      { createdAt: cursorMessage.createdAt, id: { [Op.gt]: cursorMessage.id } }
    ];
  }
  const rows = await Message.findAll({ where, order: [['createdAt', 'ASC'], ['id', 'ASC']], limit: limit + 1 });
  const hasMore = rows.length > limit;
  const messages = hasMore ? rows.slice(0, limit) : rows;
  return { messages, nextCursor: hasMore ? messages[messages.length - 1].id : null, hasMore };
}
module.exports = { createMessage, getMessage, listConversationMessages };
