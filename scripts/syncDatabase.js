require('dotenv').config();
const sequelize = require('../src/config/database');
require('../src/models');
(async () => {
  try { await sequelize.authenticate(); await sequelize.sync(); console.log('Database schema is ready.'); }
  catch (error) { console.error('Database setup failed:', error.message); process.exitCode = 1; }
  finally { await sequelize.close(); }
})();
