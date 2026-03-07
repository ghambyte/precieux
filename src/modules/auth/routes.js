const express = require('express');
const { body } = require('express-validator');
const validate = require('../../middleware/validate');
const controller = require('./controller');

const router = express.Router();

// POST /api/auth/request-otp
router.post(
  '/request-otp',
  [body('phone').isMobilePhone().withMessage('Numéro de téléphone invalide')],
  validate,
  controller.requestOTP
);

// POST /api/auth/verify-otp
router.post(
  '/verify-otp',
  [
    body('phone').isMobilePhone().withMessage('Numéro de téléphone invalide'),
    body('code').isLength({ min: 6, max: 6 }).withMessage('Code OTP invalide'),
  ],
  validate,
  controller.verifyOTP
);

module.exports = router;
