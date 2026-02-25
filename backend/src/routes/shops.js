const express = require('express');
const router = express.Router();
const shopController = require('../controllers/shopController');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);

router.post('/', shopController.create);
router.get('/', shopController.getAll);
router.get('/:id', shopController.getById);
router.put('/:id', shopController.update);
router.delete('/:id', shopController.delete);
router.get('/:id/stats', shopController.getStats);

module.exports = router;
