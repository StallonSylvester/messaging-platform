const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Message = sequelize.define('Message', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  tenantId: { type: DataTypes.STRING(100), allowNull: false, field: 'tenant_id' },
  conversationId: { type: DataTypes.STRING(150), allowNull: false, field: 'conversation_id' },
  to: { type: DataTypes.STRING(32), allowNull: false },
  text: { type: DataTypes.STRING(4000), allowNull: false },
  status: { type: DataTypes.ENUM('QUEUED', 'SENT', 'DELIVERED', 'READ', 'FAILED'), allowNull: false, defaultValue: 'QUEUED' },
  queuedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, field: 'queued_at' },
  sentAt: { type: DataTypes.DATE, allowNull: true, field: 'sent_at' },
  deliveredAt: { type: DataTypes.DATE, allowNull: true, field: 'delivered_at' },
  readAt: { type: DataTypes.DATE, allowNull: true, field: 'read_at' },
  failedAt: { type: DataTypes.DATE, allowNull: true, field: 'failed_at' },
  lastStatusAt: { type: DataTypes.DATE, allowNull: true, field: 'last_status_at' }
}, {
  tableName: 'messages',
  indexes: [
    { fields: ['tenant_id', 'conversation_id', 'created_at', 'id'] },
    { fields: ['tenant_id', 'id'] }
  ]
});

module.exports = Message;
