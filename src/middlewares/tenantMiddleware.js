const ApiError = require('../utils/ApiError');
module.exports = (req, res, next) => {
  const tenantId = req.get('x-tenant-id');
  if (!tenantId || tenantId.length > 100 || !/^[a-zA-Z0-9_-]+$/.test(tenantId)) {
    return next(new ApiError(400, 'A valid x-tenant-id header is required'));
  }
  req.tenantId = tenantId;
  next();
};
