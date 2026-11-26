const express = require('express');
const { randomUUID } = require('crypto');
const messageRoutes = require('./src/routes/messageRoutes');
const webhookRoutes = require('./src/routes/webhookRoutes');
const conversationRoutes = require('./src/routes/conversationRoutes');
const tenantMiddleware = require('./src/middlewares/tenantMiddleware');
const errorHandler = require('./src/middlewares/errorHandler');
const ApiError = require('./src/utils/ApiError');

const app = express();
app.disable('x-powered-by');
app.use((req, res, next) => { req.id = randomUUID(); res.setHeader('X-Request-Id', req.id); next(); });
app.use(express.json({ limit: '32kb' }));
app.get('/health', async (req, res, next) => {
  try {
    const sequelize = require('./src/config/database');
    await sequelize.authenticate();
    res.status(200).json({ success: true, data: { status: 'ok', database: 'connected' } });
  } catch (error) { next(error); }
});
app.use('/api/v1/messages', tenantMiddleware, messageRoutes);
app.use('/api/v1/conversations', tenantMiddleware, conversationRoutes);
app.use('/api/v1/webhooks', webhookRoutes);
app.use((req, res, next) => next(new ApiError(404, 'Route not found')));
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) return next(new ApiError(400, 'Malformed JSON body'));
  return next(err);
});
app.use(errorHandler);
module.exports = app;
