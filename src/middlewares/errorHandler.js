const logger = require('../utils/logger');
module.exports = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = Number.isInteger(err.statusCode) ? err.statusCode : 500;
  if (status >= 500) logger.error('Request failed', { requestId: req.id, method: req.method, path: req.originalUrl, message: err.message, stack: err.stack });
  else logger.warn('Request rejected', { requestId: req.id, method: req.method, path: req.originalUrl, message: err.message });
  res.status(status).json({ success: false, error: { message: status === 500 ? 'Internal server error' : err.message, ...(err.details ? { details: err.details } : {}), requestId: req.id } });
};
