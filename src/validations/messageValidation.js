const Joi = require('joi');
const createMessage = Joi.object({
  tenantId: Joi.string().trim().min(1).max(100).pattern(/^[a-zA-Z0-9_-]+$/).required(),
  conversationId: Joi.string().trim().min(1).max(150).required(),
  to: Joi.string().trim().pattern(/^\+?[1-9]\d{7,14}$/).required(),
  text: Joi.string().trim().min(1).max(4000).required()
}).required();
const listMessages = Joi.object({
  limit: Joi.number().integer().min(1).max(100).default(20),
  cursor: Joi.string().uuid().optional()
});
module.exports = { createMessage, listMessages };
