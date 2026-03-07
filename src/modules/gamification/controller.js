const db = require('../../config/database');

const BOOST_COST = 20; // Points required to boost
const BOOST_DURATION_HOURS = 24;

async function getPoints(req, res) {
  try {
    const user = await db('users').select('points').where({ id: req.user.id }).first();
    res.json({ points: user.points });
  } catch (error) {
    console.error('getPoints error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
}

async function getPointsHistory(req, res) {
  try {
    const history = await db('points_history')
      .where({ user_id: req.user.id })
      .orderBy('created_at', 'desc')
      .limit(50);

    res.json({ history });
  } catch (error) {
    console.error('getPointsHistory error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
}

async function boostArticle(req, res) {
  try {
    const articleId = req.params.articleId;

    const article = await db('articles').where({ id: articleId, seller_id: req.user.id, status: 'active' }).first();
    if (!article) return res.status(404).json({ error: 'Article non trouvé' });

    const user = await db('users').where({ id: req.user.id }).first();
    if (user.points < BOOST_COST) {
      return res.status(400).json({ error: `Points insuffisants. ${BOOST_COST} points requis.` });
    }

    const boostedUntil = new Date(Date.now() + BOOST_DURATION_HOURS * 3600000);

    await db('articles').where({ id: articleId }).update({ is_boosted: true, boosted_until: boostedUntil });

    await db('users').where({ id: req.user.id }).decrement('points', BOOST_COST);

    await db('points_history').insert({
      user_id: req.user.id,
      points: -BOOST_COST,
      action: 'boost_spend',
      reference_id: articleId,
    });

    res.json({ message: 'Article boosté pour 24h', boosted_until: boostedUntil });
  } catch (error) {
    console.error('boostArticle error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
}

module.exports = { getPoints, getPointsHistory, boostArticle };
