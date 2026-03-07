const express = require('express');
const { body } = require('express-validator');
const validate = require('../../middleware/validate');
const { authenticate } = require('../../middleware/auth');
const controller = require('./controller');

const router = express.Router();

// GET /api/conversations
router.get('/', authenticate, controller.getConversations);

// POST /api/conversations
router.post(
  '/',
  authenticate,
  [
    body('article_id').isUUID().withMessage('Article requis'),
    body('message').notEmpty().isLength({ max: 1000 }).withMessage('Message requis (max 1000 caractères)'),
  ],
  validate,
  controller.startConversation
);

// GET /api/conversations/:id/messages
router.get('/:id/messages', authenticate, controller.getMessages);

// POST /api/conversations/:id/messages
router.post(
  '/:id/messages',
  authenticate,
  [body('content').notEmpty().isLength({ max: 1000 }).withMessage('Message requis')],
  validate,
  controller.sendMessage
);

module.exports = router;
