const path = require('path');
const { Sequelize } = require('sequelize');

const storage = process.env.DATABASE_STORAGE || path.join(process.cwd(), 'data', 'messaging.sqlite');
const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage,
  logging: false,
  define: { underscored: true, timestamps: true }
});

module.exports = sequelize;
