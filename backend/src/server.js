require('dotenv').config();
const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const authRoutes = require('./routes/auth');
const transactionRoutes = require('./routes/transactions');

const app = express();
const port = process.env.PORT || 5000;

app.use(cors({
  origin: (origin, callback) => {
    const allowed = (process.env.CLIENT_ORIGIN || '').split(',').map(v => v.trim()).filter(Boolean);
    if (!origin || allowed.includes('*') || allowed.includes(origin)) return callback(null, true);
    return callback(new Error('Origin not allowed by CORS'));
  }
}));
app.use(express.json({ limit: '20kb' }));
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 50 }), authRoutes);
app.use('/api/transactions', transactionRoutes);

app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'Smart Expense Tracker API' }));
app.use((err, _req, res, _next) => {
  console.error(err.message);
  res.status(500).json({ error: 'Server error. Check API configuration.' });
});

app.listen(port, () => console.log(`Expense Tracker API listening on ${port}`));
