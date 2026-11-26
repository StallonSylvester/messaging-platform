const Joi = require('joi');
module.exports = Joi.object({
  eventId: Joi.string().trim().min(1).max(200).required(),
  messageId: Joi.string().uuid().required(),
  status: Joi.string().valid('SENT', 'DELIVERED', 'READ', 'FAILED').required(),
  occurredAt: Joi.date().iso().required()
}).required();
