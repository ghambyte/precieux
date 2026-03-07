const db = require('../../config/database');
const { paginate, paginationMeta } = require('../../utils/pagination');

async function getFeed(req, res) {
  try {
    const { page, limit, category_id, city, quartier, min_price, max_price, condition, sort } = req.query;

    let query = db('articles')
      .select('articles.*')
      .where('articles.status', 'active');

    let countQuery = db('articles').where('articles.status', 'active');

    if (category_id) {
      query = query.where('articles.category_id', category_id);
      countQuery = countQuery.where('articles.category_id', category_id);
    }
    if (city) {
      query = query.whereRaw('LOWER(articles.city) = LOWER(?)', [city]);
      countQuery = countQuery.whereRaw('LOWER(articles.city) = LOWER(?)', [city]);
    }
    if (quartier) {
      query = query.whereRaw('LOWER(articles.quartier) = LOWER(?)', [quartier]);
      countQuery = countQuery.whereRaw('LOWER(articles.quartier) = LOWER(?)', [quartier]);
    }
    if (min_price) {
      query = query.where('articles.price', '>=', parseInt(min_price, 10));
      countQuery = countQuery.where('articles.price', '>=', parseInt(min_price, 10));
    }
    if (max_price) {
      query = query.where('articles.price', '<=', parseInt(max_price, 10));
      countQuery = countQuery.where('articles.price', '<=', parseInt(max_price, 10));
    }
    if (condition) {
      query = query.where('articles.condition', condition);
      countQuery = countQuery.where('articles.condition', condition);
    }

    // Boosted articles first, then sort
    query = query.orderByRaw('articles.is_boosted DESC NULLS LAST');

    switch (sort) {
      case 'price_asc':
        query = query.orderBy('articles.price', 'asc');
        break;
      case 'price_desc':
        query = query.orderBy('articles.price', 'desc');
        break;
      case 'popular':
        query = query.orderBy('articles.views_count', 'desc');
        break;
      default:
        query = query.orderBy('articles.created_at', 'desc');
    }

    const { count } = await countQuery.count('* as count').first();
    const articles = await paginate(query, { page, limit });

    // Attach first photo for each article
    for (const article of articles) {
      const photo = await db('article_photos')
        .where({ article_id: article.id })
        .orderBy('sort_order')
        .first();
      article.photo = photo ? photo.url : null;
    }

    res.json({
      articles,
      pagination: paginationMeta(parseInt(count, 10), { page, limit }),
    });
  } catch (error) {
    console.error('getFeed error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
}

async function search(req, res) {
  try {
    const { q, page, limit } = req.query;

    if (!q || q.length < 2) {
      return res.status(400).json({ error: 'Recherche minimum 2 caractères' });
    }

    const searchTerm = `%${q}%`;

    let query = db('articles')
      .where('articles.status', 'active')
      .where(function () {
        this.whereRaw('LOWER(articles.title) LIKE LOWER(?)', [searchTerm])
          .orWhereRaw('LOWER(articles.description) LIKE LOWER(?)', [searchTerm]);
      });

    const { count } = await query.clone().count('* as count').first();
    const articles = await paginate(query.orderBy('articles.created_at', 'desc'), { page, limit });

    for (const article of articles) {
      const photo = await db('article_photos')
        .where({ article_id: article.id })
        .orderBy('sort_order')
        .first();
      article.photo = photo ? photo.url : null;
    }

    res.json({
      articles,
      pagination: paginationMeta(parseInt(count, 10), { page, limit }),
    });
  } catch (error) {
    console.error('search error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
}

async function getCategories(req, res) {
  try {
    const categories = await db('categories').where({ is_active: true }).orderBy('sort_order');
    res.json({ categories });
  } catch (error) {
    console.error('getCategories error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
}

module.exports = { getFeed, search, getCategories };
