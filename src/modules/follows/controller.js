const db = require('../../config/database');
const { createNotification } = require('../notifications/controller');

// Follow a user
exports.followUser = async (req, res) => {
  try {
    const followingId = req.params.id;
    const followerId = req.user.id;

    if (followerId === followingId) {
      return res.status(400).json({ error: 'Vous ne pouvez pas vous suivre vous-même' });
    }

    // Check user exists
    const user = await db('users').where({ id: followingId }).first();
    if (!user) {
      return res.status(404).json({ error: 'Utilisateur non trouvé' });
    }

    // Check not already following
    const existing = await db('follows')
      .where({ follower_id: followerId, following_id: followingId })
      .first();

    if (existing) {
      return res.status(409).json({ error: 'Vous suivez déjà cet utilisateur' });
    }

    await db('follows').insert({
      follower_id: followerId,
      following_id: followingId,
    });

    // Notify the followed user
    const follower = await db('users').where({ id: followerId }).first();
    await createNotification({
      userId: followingId,
      type: 'new_follower',
      title: 'Nouvel abonné',
      message: `${follower.name || follower.phone} vous suit maintenant`,
      referenceId: followerId,
      referenceType: 'user',
    });

    res.json({ success: true, message: 'Utilisateur suivi' });
  } catch (err) {
    console.error('followUser error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
};

// Unfollow a user
exports.unfollowUser = async (req, res) => {
  try {
    const followingId = req.params.id;
    const followerId = req.user.id;

    await db('follows')
      .where({ follower_id: followerId, following_id: followingId })
      .del();

    res.json({ success: true, message: 'Utilisateur ne plus suivi' });
  } catch (err) {
    console.error('unfollowUser error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
};

// Get followers of a user
exports.getFollowers = async (req, res) => {
  try {
    const userId = req.params.id;

    const followers = await db('follows')
      .join('users', 'users.id', 'follows.follower_id')
      .where({ following_id: userId })
      .select('users.id', 'users.name', 'users.phone', 'users.photo_url', 'users.city', 'users.is_verified', 'follows.created_at')
      .orderBy('follows.created_at', 'desc');

    res.json({ followers, count: followers.length });
  } catch (err) {
    console.error('getFollowers error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
};

// Get users followed by a user
exports.getFollowing = async (req, res) => {
  try {
    const userId = req.params.id;

    const following = await db('follows')
      .join('users', 'users.id', 'follows.following_id')
      .where({ follower_id: userId })
      .select('users.id', 'users.name', 'users.phone', 'users.photo_url', 'users.city', 'users.is_verified', 'follows.created_at')
      .orderBy('follows.created_at', 'desc');

    res.json({ following, count: following.length });
  } catch (err) {
    console.error('getFollowing error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
};

// Check if current user follows a user
exports.checkFollow = async (req, res) => {
  try {
    const existing = await db('follows')
      .where({ follower_id: req.user.id, following_id: req.params.id })
      .first();

    res.json({ is_following: !!existing });
  } catch (err) {
    console.error('checkFollow error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
};

// Get followers count
exports.getFollowersCount = async (req, res) => {
  try {
    const result = await db('follows')
      .where({ following_id: req.params.id })
      .count('id as count')
      .first();

    res.json({ count: parseInt(result.count, 10) });
  } catch (err) {
    console.error('getFollowersCount error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
};
