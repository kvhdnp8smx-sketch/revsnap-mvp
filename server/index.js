const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const shopifyAuth = require('./routes/shopify-auth');
const shopifyWebhooks = require('./routes/shopify-webhooks');
const products = require('./routes/products');
const pricing = require('./routes/pricing');
const competitors = require('./routes/competitors');
const { initializeFirebase } = require('./config/firebase');
const { initializeScraperScheduler } = require('./services/scraper-scheduler');

// Load environment variables
dotenv.config();

// Initialize Firebase
initializeFirebase();

// Initialize competitor scraper scheduler
initializeScraperScheduler();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/shopify/auth', shopifyAuth);
app.use('/api/shopify/webhooks', shopifyWebhooks);
app.use('/api/products', products);
app.use('/api/pricing', pricing);
app.use('/api/competitors', competitors);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'RevSnap API is running' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

app.listen(PORT, () => {
  console.log(`🚀 RevSnap server running on port ${PORT}`);
});
