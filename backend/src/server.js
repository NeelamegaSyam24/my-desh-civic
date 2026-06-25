require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const rateLimit = require('express-rate-limit');

const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const complaintRoutes = require('./routes/complaintRoutes');

const app = express();

// Connect to MongoDB
connectDB();

// --- Security & Performance Middleware ---
// This is a pure JSON API, not an HTML-serving app, so the default
// Content-Security-Policy (meant for inline scripts/styles in HTML) adds
// no real protection here and can produce confusing header noise.
// crossOriginResourcePolicy is relaxed so the two separate frontend
// origins can read API responses without being treated as a cross-origin
// resource-loading attack.
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
app.use(compression()); // Gzip responses

// Baseline rate limit across the whole API, on top of the stricter
// OTP-specific limiter applied at the route level. This stops generic
// abuse/scraping even on endpoints that don't have their own limiter.
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300, // 300 requests per IP per 15 minutes
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'development',
});
app.use(globalLimiter);

// CORS configuration - allow both citizen and admin frontend origins
app.use(
  cors({
    origin: [
      process.env.FRONTEND_CITIZEN_URL || process.env.CLIENT_URL_CITIZEN || 'http://localhost:5500',
      process.env.FRONTEND_ADMIN_URL || process.env.CLIENT_URL_ADMIN || 'http://localhost:5501',
    ],
    credentials: true,
  })
);

// Logging in development
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// --- Routes ---
app.use('/api/auth', authRoutes);
app.use('/api/complaints', complaintRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: 'Endpoint not found' });
});

// Global error handler
app.use((err, req, res, next) => {
  // Multer errors (file too large, too many files, wrong type) -
  // surface these as clean 400s instead of generic 500s.
  if (err.name === 'MulterError') {
    const messages = {
      LIMIT_FILE_SIZE: 'File is too large. Maximum size is 25MB per file.',
      LIMIT_FILE_COUNT: 'Too many files. Maximum 4 files per complaint.',
      LIMIT_UNEXPECTED_FILE: 'Unexpected file field.',
    };
    return res.status(400).json({ message: messages[err.code] || 'File upload error' });
  }

  if (err.message && err.message.includes('Only JPEG, PNG, WEBP')) {
    return res.status(400).json({ message: err.message });
  }

  // Mongoose schema validation failures (bad enum, maxlength, etc.) -
  // these are client input errors, not server failures.
  if (err.name === 'ValidationError') {
    const firstError = Object.values(err.errors)[0];
    return res.status(400).json({ message: firstError?.message || 'Invalid input' });
  }

  // Malformed ObjectId in a route param (e.g. /complaints/not-a-valid-id)
  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid ID format' });
  }

  console.error('Unhandled error:', err);

  const statusCode = err.statusCode || 500;
  const message = process.env.NODE_ENV === 'production' 
    ? 'Internal server error' 
    : err.message;

  res.status(statusCode).json({ message });
});

// --- Start Server ---
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV}`);
});
