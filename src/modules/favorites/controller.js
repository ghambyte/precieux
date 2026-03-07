const db = require('../../config/database');

async function getFavorites(req, res) {
  try {
    const favorites = await db('favorites')
      .join('articles', 'favorites.article_id', 'articles.id')
      .where('favorites.user_id', req.user.id)
      .whereNot('articles.status', 'deleted')
      .select('articles.*', 'favorites.created_at as favorited_at')
      .orderBy('favorites.created_at', 'desc');

    for (const article of favorites) {
      const photo = await db('article_photos')
        .where({ article_id: article.id })
        .orderBy('sort_order')
        .first();
      article.photo = photo ? photo.url : null;
    }

    res.json({ favorites });
  } catch (error) {
    console.error('getFavorites error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
}

async function addFavorite(req, res) {
  try {
    const articleId = req.params.articleId;
    const article = await db('articles').where({ id: articleId }).whereNot({ status: 'deleted' }).first();
    if (!article) return res.status(404).json({ error: 'Article non trouvé' });

    const existing = await db('favorites').where({ user_id: req.user.id, article_id: articleId }).first();
    if (existing) return res.json({ message: 'Déjà en favoris' });

    await db('favorites').insert({ user_id: req.user.id, article_id: articleId });
    await db('articles').where({ id: articleId }).increment('favorites_count', 1);

    res.status(201).json({ message: 'Ajouté aux favoris' });
  } catch (error) {
    console.error('addFavorite error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
}

async function removeFavorite(req, res) {
  try {
    const articleId = req.params.articleId;
    const deleted = await db('favorites').where({ user_id: req.user.id, article_id: articleId }).del();

    if (deleted) {
      await db('articles').where({ id: articleId }).decrement('favorites_count', 1);
    }

    res.json({ message: 'Retiré des favoris' });
  } catch (error) {
    console.error('removeFavorite error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
}

module.exports = { getFavorites, addFavorite, removeFavorite };
