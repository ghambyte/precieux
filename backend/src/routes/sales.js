const express = require('express');
const router = express.Router();
const saleController = require('../controllers/saleController');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);

router.get('/', saleController.getAll);
router.get('/:id', saleController.getById);
router.post('/cash', saleController.createCashSale);
router.post('/installment', saleController.createInstallmentSale);

module.exports = router;
