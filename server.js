require('dotenv').config();
const app = require('./app');
const sequelize = require('./src/config/database');
require('./src/models');
const logger = require('./src/utils/logger');

const PORT = Number(process.env.PORT) || 3000;
async function startServer() {
  try {
    await sequelize.authenticate();
    await sequelize.sync(); // Reproducible schema setup for this assignment; use migrations in production.
    const server = app.listen(PORT, () => logger.info('Messaging API started', { port: PORT, environment: process.env.NODE_ENV || 'development' }));
    const shutdown = signal => {
      logger.info('Shutting down server', { signal });
      server.close(async () => { await sequelize.close(); process.exit(0); });
    };
    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (error) {
    logger.error('Unable to start application', { message: error.message, stack: error.stack });
    process.exit(1);
  }
}
if (require.main === module) startServer();
module.exports = { startServer };
