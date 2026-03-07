const db = require('../../config/database');

async function createReport(req, res) {
  try {
    const { reason, reported_user_id, reported_article_id, description } = req.body;

    if (!reported_user_id && !reported_article_id) {
      return res.status(400).json({ error: 'Utilisateur ou article à signaler requis' });
    }

    if (reported_user_id === req.user.id) {
      return res.status(400).json({ error: 'Vous ne pouvez pas vous signaler vous-même' });
    }

    const [report] = await db('reports')
      .insert({
        reporter_id: req.user.id,
        reported_user_id,
        reported_article_id,
        reason,
        description,
      })
      .returning('*');

    res.status(201).json({ message: 'Signalement enregistré', report });
  } catch (error) {
    console.error('createReport error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
}

module.exports = { createReport };
