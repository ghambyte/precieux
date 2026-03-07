const express = require('express');
const { authenticate } = require('../../middleware/auth');
const controller = require('./controller');

const router = express.Router();

// GET /api/points
router.get('/', authenticate, controller.getPoints);

// GET /api/points/history
router.get('/history', authenticate, controller.getPointsHistory);

// POST /api/points/boost/:articleId
router.post('/boost/:articleId', authenticate, controller.boostArticle);

module.exports = router;
