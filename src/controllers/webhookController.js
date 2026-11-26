const webhookService = require('../services/webhookService');
exports.receiveProviderEvent = async (req, res, next) => {
  try {
    const result = await webhookService.processProviderEvent(req.body);
    return res.status(200).json({ success: true, data: { duplicate: result.duplicate, applied: result.applied ?? false, eventId: result.event.eventId, message: result.message || undefined } });
  } catch (error) { return next(error); }
};
