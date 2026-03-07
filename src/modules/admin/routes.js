const express = require('express');
const { authenticate, requireAdmin } = require('../../middleware/auth');
const controller = require('./controller');

const router = express.Router();

// All admin routes require authentication + admin role
router.use(authenticate, requireAdmin);

// GET /api/admin/stats
router.get('/stats', controller.getStats);

// GET /api/admin/users
router.get('/users', controller.getUsers);

// PUT /api/admin/users/:id/ban
router.put('/users/:id/ban', controller.banUser);

// PUT /api/admin/users/:id/unban
router.put('/users/:id/unban', controller.unbanUser);

// GET /api/admin/articles
router.get('/articles', controller.getArticles);

// DELETE /api/admin/articles/:id
router.delete('/articles/:id', controller.removeArticle);

// GET /api/admin/reports
router.get('/reports', controller.getReports);

// PUT /api/admin/reports/:id
router.put('/reports/:id', controller.updateReport);

module.exports = router;
