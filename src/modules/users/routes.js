const express = require('express');
const { body } = require('express-validator');
const validate = require('../../middleware/validate');
const { authenticate } = require('../../middleware/auth');
const controller = require('./controller');

const router = express.Router();

// GET /api/users/me
router.get('/me', authenticate, controller.getProfile);

// PUT /api/users/me
router.put(
  '/me',
  authenticate,
  [
    body('name').optional().isLength({ min: 1, max: 100 }),
    body('city').optional().isLength({ max: 100 }),
    body('quartier').optional().isLength({ max: 100 }),
    body('bio').optional().isLength({ max: 500 }),
    body('latitude').optional().isFloat({ min: -90, max: 90 }),
    body('longitude').optional().isFloat({ min: -180, max: 180 }),
  ],
  validate,
  controller.updateProfile
);

// GET /api/users/:id
router.get('/:id', controller.getPublicProfile);

// GET /api/users/:id/articles
router.get('/:id/articles', controller.getUserArticles);

// POST /api/users/:id/rate
router.post(
  '/:id/rate',
  authenticate,
  [
    body('score').isInt({ min: 1, max: 5 }).withMessage('Note entre 1 et 5'),
    body('reservation_id').optional().isUUID(),
    body('comment').optional().isLength({ max: 500 }),
  ],
  validate,
  controller.rateUser
);

module.exports = router;
