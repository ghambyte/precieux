const db = require('../../config/database');
const { getBucket } = require('../../config/firebase');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

async function uploadPhoto(file) {
  const bucket = getBucket();

  if (bucket) {
    // Upload to Firebase Storage
    const fileName = `articles/${crypto.randomUUID()}${path.extname(file.originalname)}`;
    await bucket.upload(file.path, { destination: fileName, metadata: { contentType: file.mimetype } });
    const [url] = await bucket.file(fileName).getSignedUrl({ action: 'read', expires: '01-01-2030' });
    fs.unlinkSync(file.path);
    return url;
  }

  // Local fallback for development
  return `/uploads/${file.filename}`;
}

async function createArticle(req, res) {
  try {
    const { title, price, category_id, description, size, condition, city, quartier, latitude, longitude } = req.body;

    const [article] = await db('articles')
      .insert({
        seller_id: req.user.id,
        title,
        price: parseInt(price, 10),
        category_id: category_id || null,
        description,
        size,
        condition: condition || 'good',
        city: city || req.user.city,
        quartier: quartier || req.user.quartier,
        latitude: latitude || req.user.latitude,
        longitude: longitude || req.user.longitude,
      })
      .returning('*');

    // Upload photos
    if (req.files && req.files.length > 0) {
      const photoInserts = [];
      for (let i = 0; i < req.files.length; i++) {
        const url = await uploadPhoto(req.files[i]);
        photoInserts.push({ article_id: article.id, url, sort_order: i });
      }
      await db('article_photos').insert(photoInserts);
    }

    // Award points for publishing
    await db('points_history').insert({
      user_id: req.user.id,
      points: 5,
      action: 'publish',
      reference_id: article.id,
    });
    await db('users').where({ id: req.user.id }).increment('points', 5);

    const photos = await db('article_photos').where({ article_id: article.id }).orderBy('sort_order');
    article.photos = photos;

    res.status(201).json({ article });
  } catch (error) {
    console.error('createArticle error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
}

async function getArticle(req, res) {
  try {
    const article = await db('articles').where({ id: req.params.id }).whereNot({ status: 'deleted' }).first();
    if (!article) return res.status(404).json({ error: 'Article non trouvé' });

    // Increment views
    await db('articles').where({ id: article.id }).increment('views_count', 1);

    article.photos = await db('article_photos').where({ article_id: article.id }).orderBy('sort_order');
    article.seller = await db('users')
      .select('id', 'name', 'photo_url', 'city', 'quartier', 'rating', 'rating_count', 'sales_count')
      .where({ id: article.seller_id })
      .first();

    res.json({ article });
  } catch (error) {
    console.error('getArticle error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
}

async function updateArticle(req, res) {
  try {
    const article = await db('articles').where({ id: req.params.id, seller_id: req.user.id }).first();
    if (!article) return res.status(404).json({ error: 'Article non trouvé' });

    const allowed = ['title', 'price', 'description', 'size', 'condition', 'category_id', 'city', 'quartier'];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }
    updates.updated_at = new Date();

    const [updated] = await db('articles').where({ id: article.id }).update(updates).returning('*');
    updated.photos = await db('article_photos').where({ article_id: updated.id }).orderBy('sort_order');

    res.json({ article: updated });
  } catch (error) {
    console.error('updateArticle error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
}

async function deleteArticle(req, res) {
  try {
    const article = await db('articles').where({ id: req.params.id, seller_id: req.user.id }).first();
    if (!article) return res.status(404).json({ error: 'Article non trouvé' });

    await db('articles').where({ id: article.id }).update({ status: 'deleted', updated_at: new Date() });
    res.json({ message: 'Article supprimé' });
  } catch (error) {
    console.error('deleteArticle error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
}

async function addPhotos(req, res) {
  try {
    const article = await db('articles').where({ id: req.params.id, seller_id: req.user.id }).first();
    if (!article) return res.status(404).json({ error: 'Article non trouvé' });

    const existingCount = await db('article_photos').where({ article_id: article.id }).count('id as count').first();
    if (parseInt(existingCount.count, 10) + req.files.length > 5) {
      return res.status(400).json({ error: 'Maximum 5 photos par article' });
    }

    const startOrder = parseInt(existingCount.count, 10);
    const photoInserts = [];
    for (let i = 0; i < req.files.length; i++) {
      const url = await uploadPhoto(req.files[i]);
      photoInserts.push({ article_id: article.id, url, sort_order: startOrder + i });
    }
    await db('article_photos').insert(photoInserts);

    const photos = await db('article_photos').where({ article_id: article.id }).orderBy('sort_order');
    res.json({ photos });
  } catch (error) {
    console.error('addPhotos error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
}

module.exports = { createArticle, getArticle, updateArticle, deleteArticle, addPhotos };
