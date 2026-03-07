const express = require('express');
const { body } = require('express-validator');
const validate = require('../../middleware/validate');
const { authenticate } = require('../../middleware/auth');
const controller = require('./controller');

const router = express.Router();

// POST /api/reports
router.post(
  '/',
  authenticate,
  [
    body('reason')
      .isIn(['spam', 'fake', 'inappropriate', 'scam', 'harassment', 'other'])
      .withMessage('Raison invalide'),
    body('reported_user_id').optional().isUUID(),
    body('reported_article_id').optional().isUUID(),
    body('description').optional().isLength({ max: 1000 }),
  ],
  validate,
  controller.createReport
);

module.exports = router;
