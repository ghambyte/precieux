const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');

const authRoutes = require('./modules/auth/routes');
const userRoutes = require('./modules/users/routes');
const articleRoutes = require('./modules/articles/routes');
const feedRoutes = require('./modules/feed/routes');
const messagingRoutes = require('./modules/messaging/routes');
const favoriteRoutes = require('./modules/favorites/routes');
const reservationRoutes = require('./modules/reservations/routes');
const reportRoutes = require('./modules/reports/routes');
const gamificationRoutes = require('./modules/gamification/routes');
const adminRoutes = require('./modules/admin/routes');
const notificationRoutes = require('./modules/notifications/routes');
const followRoutes = require('./modules/follows/routes');

const app = express();

// Security middleware
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX, 10) || 100,
  message: { error: 'Trop de requêtes, réessayez plus tard' },
});
app.use('/api/', limiter);

// Serve uploaded files in development
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/articles', articleRoutes);
app.use('/api/feed', feedRoutes);
app.use('/api/conversations', messagingRoutes);
app.use('/api/favorites', favoriteRoutes);
app.use('/api/reservations', reservationRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/points', gamificationRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/users', followRoutes); // /api/users/:id/follow, /api/users/:id/followers

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', name: 'Diayko API', version: '1.0.0' });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route non trouvée' });
});

// Error handler
app.use((err, req, res, _next) => {
  console.error('Unhandled error:', err);
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Fichier trop volumineux' });
  }
  if (err.message && err.message.includes('Format image')) {
    return res.status(400).json({ error: err.message });
  }
  res.status(500).json({ error: 'Erreur serveur' });
});

module.exports = app;
