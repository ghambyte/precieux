const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);
router.use(authorize('super_admin'));

router.get('/users', adminController.getAllUsers);
router.get('/shops', adminController.getAllShops);
router.put('/users/:id/toggle', adminController.toggleUserStatus);
router.put('/shops/:id/toggle', adminController.toggleShopStatus);
router.get('/stats', adminController.getGlobalStats);

module.exports = router;
