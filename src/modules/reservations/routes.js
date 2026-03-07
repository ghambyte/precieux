const express = require('express');
const { body } = require('express-validator');
const validate = require('../../middleware/validate');
const { authenticate } = require('../../middleware/auth');
const controller = require('./controller');

const router = express.Router();

// POST /api/reservations
router.post(
  '/',
  authenticate,
  [body('article_id').isUUID().withMessage('Article requis')],
  validate,
  controller.createReservation
);

// PUT /api/reservations/:id/confirm
router.put('/:id/confirm', authenticate, controller.confirmReservation);

// PUT /api/reservations/:id/cancel
router.put('/:id/cancel', authenticate, controller.cancelReservation);

// PUT /api/reservations/:id/complete
router.put('/:id/complete', authenticate, controller.completeReservation);

// GET /api/reservations
router.get('/', authenticate, controller.getReservations);

module.exports = router;
