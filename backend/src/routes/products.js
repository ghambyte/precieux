const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);

router.get('/categories', productController.getCategories);
router.post('/categories', productController.createCategory);
router.delete('/categories/:id', productController.deleteCategory);
router.get('/low-stock', productController.getLowStock);

router.get('/', productController.getAll);
router.get('/:id', productController.getById);
router.post('/', productController.create);
router.put('/:id', productController.update);
router.delete('/:id', productController.delete);
router.get('/:id/movements', productController.getStockMovements);

module.exports = router;
