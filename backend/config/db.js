const { Sequelize } = require('sequelize');

const db = new Sequelize(
  process.env.DB_NAME || 'studentdb',
  process.env.DB_USER || '',
  process.env.DB_PASSWORD || '',
  {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    dialect: 'mysql',
    logging: false,
  }
);

module.exports = db;
