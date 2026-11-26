const Message = require('./Message');
const WebhookEvent = require('./WebhookEvent');
Message.hasMany(WebhookEvent, { foreignKey: 'messageId', as: 'events', onDelete: 'RESTRICT' });
WebhookEvent.belongsTo(Message, { foreignKey: 'messageId', as: 'message' });
module.exports = { Message, WebhookEvent };
