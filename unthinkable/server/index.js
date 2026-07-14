const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const initDb = require('./db/init');
const jobsRouter = require('./routes/jobs');
const resumesRouter = require('./routes/resumes');
const screenRouter = require('./routes/screen');

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize Database on Boot
initDb();

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static frontend assets
app.use(express.static(path.resolve(__dirname, '../public')));

// Register API Routes
app.use('/api/jd', jobsRouter);
app.use('/api/resumes', resumesRouter);
app.use('/api', screenRouter); // Mounts /api/screen and /api/candidates

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Express boundary error:', err);
  res.status(500).json({ error: err.message || 'An unexpected server error occurred.' });
});

// Start Server
app.listen(PORT, () => {
  console.log(`==================================================`);
  console.log(`  Smart Resume Screener server successfully booted`);
  console.log(`  Running on: http://localhost:${PORT}`);
  console.log(`==================================================`);
});
