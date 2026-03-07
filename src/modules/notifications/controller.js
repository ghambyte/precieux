const db = require('../../config/database');

// Get notifications for current user
exports.getNotifications = async (req, res) => {
  try {
    const { page = 1, limit = 30 } = req.query;
    const offset = (page - 1) * limit;

    const notifications = await db('notifications')
      .where({ user_id: req.user.id })
      .orderBy('created_at', 'desc')
      .limit(limit)
      .offset(offset);

    res.json({ notifications });
  } catch (err) {
    console.error('getNotifications error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
};

// Get unread count
exports.getUnreadCount = async (req, res) => {
  try {
    const result = await db('notifications')
      .where({ user_id: req.user.id, is_read: false })
      .count('id as count')
      .first();

    res.json({ count: parseInt(result.count, 10) });
  } catch (err) {
    console.error('getUnreadCount error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
};

// Mark single notification as read
exports.markAsRead = async (req, res) => {
  try {
    const { id } = req.params;

    await db('notifications')
      .where({ id, user_id: req.user.id })
      .update({ is_read: true });

    res.json({ success: true });
  } catch (err) {
    console.error('markAsRead error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
};

// Mark all notifications as read
exports.markAllAsRead = async (req, res) => {
  try {
    await db('notifications')
      .where({ user_id: req.user.id, is_read: false })
      .update({ is_read: true });

    res.json({ success: true });
  } catch (err) {
    console.error('markAllAsRead error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
};

// Utility: create a notification (used by other modules)
exports.createNotification = async ({ userId, type, title, message, referenceId, referenceType }) => {
  try {
    const [notification] = await db('notifications')
      .insert({
        user_id: userId,
        type,
        title,
        message,
        reference_id: referenceId,
        reference_type: referenceType,
      })
      .returning('*');

    return notification;
  } catch (err) {
    console.error('createNotification error:', err);
    return null;
  }
};
