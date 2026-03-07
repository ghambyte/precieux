const express = require('express');
const { authenticate } = require('../../middleware/auth');
const controller = require('./controller');

const router = express.Router();

// GET /api/favorites
router.get('/', authenticate, controller.getFavorites);

// POST /api/favorites/:articleId
router.post('/:articleId', authenticate, controller.addFavorite);

// DELETE /api/favorites/:articleId
router.delete('/:articleId', authenticate, controller.removeFavorite);

module.exports = router;
