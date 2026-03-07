const db = require('../../config/database');
const { paginate, paginationMeta } = require('../../utils/pagination');

async function getConversations(req, res) {
  try {
    const conversations = await db('conversations')
      .where('buyer_id', req.user.id)
      .orWhere('seller_id', req.user.id)
      .orderBy('last_message_at', 'desc');

    for (const conv of conversations) {
      // Get the other user's info
      const otherUserId = conv.buyer_id === req.user.id ? conv.seller_id : conv.buyer_id;
      conv.other_user = await db('users')
        .select('id', 'name', 'photo_url')
        .where({ id: otherUserId })
        .first();

      // Get article info
      if (conv.article_id) {
        const article = await db('articles').select('id', 'title', 'price').where({ id: conv.article_id }).first();
        const photo = await db('article_photos').where({ article_id: conv.article_id }).orderBy('sort_order').first();
        conv.article = article ? { ...article, photo: photo ? photo.url : null } : null;
      }

      // Get last message
      conv.last_message = await db('messages')
        .where({ conversation_id: conv.id })
        .orderBy('created_at', 'desc')
        .first();

      // Unread count
      const { count } = await db('messages')
        .where({ conversation_id: conv.id, is_read: false })
        .whereNot({ sender_id: req.user.id })
        .count('* as count')
        .first();
      conv.unread_count = parseInt(count, 10);
    }

    res.json({ conversations });
  } catch (error) {
    console.error('getConversations error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
}

async function startConversation(req, res) {
  try {
    const { article_id, message } = req.body;

    const article = await db('articles').where({ id: article_id, status: 'active' }).first();
    if (!article) return res.status(404).json({ error: 'Article non trouvé' });
    if (article.seller_id === req.user.id) {
      return res.status(400).json({ error: 'Vous ne pouvez pas vous envoyer un message' });
    }

    // Check if conversation already exists
    let conversation = await db('conversations')
      .where({ article_id, buyer_id: req.user.id, seller_id: article.seller_id })
      .first();

    if (!conversation) {
      [conversation] = await db('conversations')
        .insert({ article_id, buyer_id: req.user.id, seller_id: article.seller_id })
        .returning('*');
    }

    // Send message
    const [msg] = await db('messages')
      .insert({ conversation_id: conversation.id, sender_id: req.user.id, content: message })
      .returning('*');

    await db('conversations').where({ id: conversation.id }).update({ last_message_at: new Date() });

    res.status(201).json({ conversation, message: msg });
  } catch (error) {
    console.error('startConversation error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
}

async function getMessages(req, res) {
  try {
    const { page, limit } = req.query;
    const conversationId = req.params.id;

    // Verify user is part of conversation
    const conversation = await db('conversations')
      .where({ id: conversationId })
      .where(function () {
        this.where('buyer_id', req.user.id).orWhere('seller_id', req.user.id);
      })
      .first();

    if (!conversation) return res.status(404).json({ error: 'Conversation non trouvée' });

    // Mark messages as read
    await db('messages')
      .where({ conversation_id: conversationId, is_read: false })
      .whereNot({ sender_id: req.user.id })
      .update({ is_read: true });

    const { count } = await db('messages')
      .where({ conversation_id: conversationId })
      .count('* as count')
      .first();

    const messages = await paginate(
      db('messages').where({ conversation_id: conversationId }).orderBy('created_at', 'desc'),
      { page, limit }
    );

    res.json({
      messages: messages.reverse(),
      pagination: paginationMeta(parseInt(count, 10), { page, limit }),
    });
  } catch (error) {
    console.error('getMessages error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
}

async function sendMessage(req, res) {
  try {
    const conversationId = req.params.id;
    const { content } = req.body;

    const conversation = await db('conversations')
      .where({ id: conversationId })
      .where(function () {
        this.where('buyer_id', req.user.id).orWhere('seller_id', req.user.id);
      })
      .first();

    if (!conversation) return res.status(404).json({ error: 'Conversation non trouvée' });

    const [message] = await db('messages')
      .insert({ conversation_id: conversationId, sender_id: req.user.id, content })
      .returning('*');

    await db('conversations').where({ id: conversationId }).update({ last_message_at: new Date() });

    res.status(201).json({ message });
  } catch (error) {
    console.error('sendMessage error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
}

module.exports = { getConversations, startConversation, getMessages, sendMessage };
