require('dotenv').config();

const express = require('express');
const cors = require('cors');
const db = require('./config/db');
const studentRoutes = require('./routes/studentRoutes');
const markRoutes = require('./routes/markRoutes');
const reportRoutes = require('./routes/reportRoutes');
const attendanceRoutes = require('./routes/attendanceRoutes');

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', async (req, res) => {
  try {
    await db.authenticate();
    res.json({ status: 'ok', database: 'connected', dialect: db.dialectName });
  } catch (err) {
    res.status(503).json({ status: 'error', database: 'disconnected', dialect: db.dialectName });
  }
});

app.use('/api/students', studentRoutes);
app.use('/api/marks', markRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/attendance', attendanceRoutes);

app.use('/api/*', (req, res) => {
  res.status(404).json({ error: `API endpoint not found: ${req.method} ${req.originalUrl}` });
});

app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'Request body must contain valid JSON' });
  }
  console.error(err);
  return res.status(500).json({ error: 'An unexpected server error occurred' });
});

async function start() {
  if (db.dialectName === 'mysql') {
    const missingSettings = ['DB_USER', 'DB_PASSWORD'].filter((setting) => !process.env[setting]);
    if (missingSettings.length > 0) {
      console.error(`Missing database settings: ${missingSettings.join(', ')}. Copy backend/.env.example to backend/.env and add your MySQL credentials.`);
      process.exitCode = 1;
      return;
    }
  }

  try {
    await db.initializeDatabase();
    if (db.dialectName === 'mysql') {
      console.log('MySQL database connected.');
    } else {
      console.log(`SQLite database ready at ${db.sqlitePath}`);
    }
  } catch (error) {
    console.error(`Unable to connect to ${db.dialectName === 'mysql' ? 'MySQL' : 'SQLite'}. Check the backend .env settings.`);
    const details = error.parent?.code || error.original?.code || error.code || error.message || String(error);
    console.error('Details:', details);
    process.exitCode = 1;
    return;
  }

  const port = Number(process.env.PORT) || 5000;
  const server = app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
  });

  const shutdown = async () => {
    server.close(async () => {
      try {
        await db.close();
      } catch (_) {
        // Ignore close errors during shutdown
      }
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
      console.error(`Port ${port} is already in use. Stop the other server or set a different PORT in backend/.env.`);
    } else {
      console.error('Unable to start the HTTP server:', error.message);
    }
    process.exitCode = 1;
  });
}

if (require.main === module) {
  start();
}

module.exports = app;
