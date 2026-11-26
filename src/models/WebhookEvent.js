const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const WebhookEvent = sequelize.define('WebhookEvent', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  eventId: { type: DataTypes.STRING(200), allowNull: false, unique: true, field: 'event_id' },
  messageId: { type: DataTypes.UUID, allowNull: false, field: 'message_id' },
  status: { type: DataTypes.ENUM('SENT', 'DELIVERED', 'READ', 'FAILED'), allowNull: false },
  occurredAt: { type: DataTypes.DATE, allowNull: false, field: 'occurred_at' },
  processed: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false }
}, { tableName: 'webhook_events', indexes: [{ fields: ['message_id', 'occurred_at'] }] });
module.exports = WebhookEvent;
