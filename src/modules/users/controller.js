const db = require('../../config/database');

async function getProfile(req, res) {
  try {
    const user = await db('users').where({ id: req.user.id }).first();
    res.json({ user });
  } catch (error) {
    console.error('getProfile error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
}

async function updateProfile(req, res) {
  try {
    const allowed = ['name', 'city', 'quartier', 'bio', 'photo_url', 'latitude', 'longitude'];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }
    updates.updated_at = new Date();

    const [user] = await db('users').where({ id: req.user.id }).update(updates).returning('*');
    res.json({ user });
  } catch (error) {
    console.error('updateProfile error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
}

async function getPublicProfile(req, res) {
  try {
    const user = await db('users')
      .select('id', 'name', 'photo_url', 'city', 'quartier', 'bio', 'rating', 'rating_count', 'sales_count', 'is_verified', 'points', 'created_at')
      .where({ id: req.params.id, is_banned: false })
      .first();

    if (!user) return res.status(404).json({ error: 'Utilisateur non trouvé' });

    // Followers count
    const followersResult = await db('follows')
      .where({ following_id: req.params.id })
      .count('id as count')
      .first();
    const followers_count = parseInt(followersResult?.count || 0, 10);

    // Check if current user follows this user
    let is_following = false;
    if (req.user) {
      const follow = await db('follows')
        .where({ follower_id: req.user.id, following_id: req.params.id })
        .first();
      is_following = !!follow;
    }

    res.json({ user, followers_count, is_following });
  } catch (error) {
    console.error('getPublicProfile error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
}

async function getUserArticles(req, res) {
  try {
    const articles = await db('articles')
      .where({ seller_id: req.params.id, status: 'active' })
      .orderBy('created_at', 'desc');

    // Attach photos
    for (const article of articles) {
      article.photos = await db('article_photos')
        .where({ article_id: article.id })
        .orderBy('sort_order');
    }

    res.json({ articles });
  } catch (error) {
    console.error('getUserArticles error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
}

async function rateUser(req, res) {
  try {
    const { score, reservation_id, comment } = req.body;
    const ratedUserId = req.params.id;

    if (ratedUserId === req.user.id) {
      return res.status(400).json({ error: 'Vous ne pouvez pas vous noter vous-même' });
    }

    const ratedUser = await db('users').where({ id: ratedUserId }).first();
    if (!ratedUser) return res.status(404).json({ error: 'Utilisateur non trouvé' });

    // Check for duplicate rating
    if (reservation_id) {
      const existing = await db('ratings')
        .where({ rater_id: req.user.id, reservation_id })
        .first();
      if (existing) return res.status(400).json({ error: 'Vous avez déjà noté cette transaction' });
    }

    await db('ratings').insert({
      rater_id: req.user.id,
      rated_user_id: ratedUserId,
      reservation_id,
      score,
      comment,
    });

    // Update user rating average
    const newCount = ratedUser.rating_count + 1;
    const newRating = ((ratedUser.rating * ratedUser.rating_count) + score) / newCount;
    await db('users').where({ id: ratedUserId }).update({
      rating: Math.round(newRating * 10) / 10,
      rating_count: newCount,
    });

    res.json({ message: 'Note enregistrée' });
  } catch (error) {
    console.error('rateUser error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
}

module.exports = { getProfile, updateProfile, getPublicProfile, getUserArticles, rateUser };
