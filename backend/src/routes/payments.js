const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);

router.post('/', paymentController.recordPayment);
router.get('/sale/:saleId', paymentController.getPaymentsBySale);
router.get('/overdue', paymentController.getOverdueInstallments);
router.get('/upcoming', paymentController.getUpcomingInstallments);
router.get('/recovery', paymentController.getRecoverySummary);

module.exports = router;
