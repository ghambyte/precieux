const express = require('express');
const controller = require('./controller');

const router = express.Router();

// GET /api/feed
router.get('/', controller.getFeed);

// GET /api/feed/search
router.get('/search', controller.search);

// GET /api/categories
router.get('/categories', controller.getCategories);

module.exports = router;
