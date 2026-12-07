require('dotenv').config();

const express = require('express');
const cors = require('cors');
const db = require('./config/db');
const studentRoutes = require('./routes/studentRoutes');
const markRoutes = require('./routes/markRoutes');

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/students', studentRoutes);
app.use('/api/marks', markRoutes);

app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'Request body must contain valid JSON' });
  }
  console.error(err);
  return res.status(500).json({ error: 'An unexpected server error occurred' });
});

async function start() {
  const missingSettings = ['DB_USER', 'DB_PASSWORD'].filter((setting) => !process.env[setting]);
  if (missingSettings.length > 0) {
    console.error(`Missing database settings: ${missingSettings.join(', ')}. Copy backend/.env.example to backend/.env and add your MySQL credentials.`);
    process.exitCode = 1;
    return;
  }

  try {
    await db.authenticate();
    console.log('Database connected.');
  } catch (error) {
    console.error('Unable to connect to MySQL. Check the backend .env settings and ensure MySQL is running.');
    console.error(error.message);
    process.exitCode = 1;
    return;
  }

  const port = Number(process.env.PORT) || 5000;
  const server = app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
  });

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
