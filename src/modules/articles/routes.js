const express = require('express');
const { body } = require('express-validator');
const validate = require('../../middleware/validate');
const { authenticate } = require('../../middleware/auth');
const upload = require('../../middleware/upload');
const controller = require('./controller');

const router = express.Router();

// POST /api/articles
router.post(
  '/',
  authenticate,
  upload.array('photos', 5),
  [
    body('title').notEmpty().isLength({ max: 200 }).withMessage('Titre requis (max 200 caractères)'),
    body('price').isInt({ min: 100 }).withMessage('Prix minimum 100 FCFA'),
    body('category_id').optional().isUUID(),
    body('description').optional().isLength({ max: 2000 }),
    body('size').optional().isLength({ max: 20 }),
    body('condition').optional().isIn(['new', 'like_new', 'good', 'fair']),
    body('city').optional().isLength({ max: 100 }),
    body('quartier').optional().isLength({ max: 100 }),
    body('latitude').optional().isFloat({ min: -90, max: 90 }),
    body('longitude').optional().isFloat({ min: -180, max: 180 }),
  ],
  validate,
  controller.createArticle
);

// GET /api/articles/:id
router.get('/:id', controller.getArticle);

// PUT /api/articles/:id
router.put(
  '/:id',
  authenticate,
  [
    body('title').optional().isLength({ max: 200 }),
    body('price').optional().isInt({ min: 100 }),
    body('description').optional().isLength({ max: 2000 }),
    body('size').optional().isLength({ max: 20 }),
    body('condition').optional().isIn(['new', 'like_new', 'good', 'fair']),
  ],
  validate,
  controller.updateArticle
);

// DELETE /api/articles/:id
router.delete('/:id', authenticate, controller.deleteArticle);

// POST /api/articles/:id/photos
router.post('/:id/photos', authenticate, upload.array('photos', 5), controller.addPhotos);

module.exports = router;
