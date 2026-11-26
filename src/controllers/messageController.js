const messageService = require('../services/messageService');
exports.create = async (req, res, next) => {
  try {
    const message = await messageService.createMessage(req.body, req.tenantId);
    return res.status(201).json({ success: true, data: { message } });
  } catch (error) { return next(error); }
};
exports.getById = async (req, res, next) => {
  try {
    const message = await messageService.getMessage(req.params.messageId, req.tenantId);
    return res.status(200).json({ success: true, data: { message } });
  } catch (error) { return next(error); }
};
exports.listConversation = async (req, res, next) => {
  try {
    const result = await messageService.listConversationMessages(req.params.conversationId, req.tenantId, req.validatedQuery.limit, req.validatedQuery.cursor);
    return res.status(200).json({ success: true, data: result });
  } catch (error) { return next(error); }
};
