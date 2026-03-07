const db = require('../../config/database');

async function createReservation(req, res) {
  try {
    const { article_id } = req.body;

    const article = await db('articles').where({ id: article_id, status: 'active' }).first();
    if (!article) return res.status(404).json({ error: 'Article non trouvé ou non disponible' });
    if (article.seller_id === req.user.id) {
      return res.status(400).json({ error: 'Vous ne pouvez pas réserver votre propre article' });
    }

    // Check existing reservation
    const existing = await db('reservations')
      .where({ article_id, buyer_id: req.user.id })
      .whereIn('status', ['pending', 'confirmed'])
      .first();
    if (existing) return res.status(400).json({ error: 'Réservation déjà existante' });

    const [reservation] = await db('reservations')
      .insert({ article_id, buyer_id: req.user.id })
      .returning('*');

    // Mark article as reserved
    await db('articles').where({ id: article_id }).update({ status: 'reserved', updated_at: new Date() });

    res.status(201).json({ reservation });
  } catch (error) {
    console.error('createReservation error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
}

async function confirmReservation(req, res) {
  try {
    const reservation = await db('reservations').where({ id: req.params.id, status: 'pending' }).first();
    if (!reservation) return res.status(404).json({ error: 'Réservation non trouvée' });

    // Only seller can confirm
    const article = await db('articles').where({ id: reservation.article_id }).first();
    if (article.seller_id !== req.user.id) {
      return res.status(403).json({ error: 'Seul le vendeur peut confirmer' });
    }

    const [updated] = await db('reservations')
      .where({ id: reservation.id })
      .update({ status: 'confirmed', updated_at: new Date() })
      .returning('*');

    res.json({ reservation: updated });
  } catch (error) {
    console.error('confirmReservation error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
}

async function cancelReservation(req, res) {
  try {
    const reservation = await db('reservations')
      .where({ id: req.params.id })
      .whereIn('status', ['pending', 'confirmed'])
      .first();
    if (!reservation) return res.status(404).json({ error: 'Réservation non trouvée' });

    // Both buyer and seller can cancel
    const article = await db('articles').where({ id: reservation.article_id }).first();
    if (reservation.buyer_id !== req.user.id && article.seller_id !== req.user.id) {
      return res.status(403).json({ error: 'Non autorisé' });
    }

    await db('reservations')
      .where({ id: reservation.id })
      .update({ status: 'cancelled', updated_at: new Date() });

    // Reactivate article
    await db('articles').where({ id: reservation.article_id }).update({ status: 'active', updated_at: new Date() });

    res.json({ message: 'Réservation annulée' });
  } catch (error) {
    console.error('cancelReservation error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
}

async function completeReservation(req, res) {
  try {
    const reservation = await db('reservations')
      .where({ id: req.params.id })
      .whereIn('status', ['pending', 'confirmed'])
      .first();
    if (!reservation) return res.status(404).json({ error: 'Réservation non trouvée' });

    const article = await db('articles').where({ id: reservation.article_id }).first();
    if (article.seller_id !== req.user.id) {
      return res.status(403).json({ error: 'Seul le vendeur peut finaliser la vente' });
    }

    await db('reservations')
      .where({ id: reservation.id })
      .update({ status: 'completed', updated_at: new Date() });

    await db('articles')
      .where({ id: reservation.article_id })
      .update({ status: 'sold', updated_at: new Date() });

    // Award points for sale
    await db('points_history').insert({
      user_id: article.seller_id,
      points: 10,
      action: 'sell',
      reference_id: article.id,
    });
    await db('users').where({ id: article.seller_id }).increment('points', 10);
    await db('users').where({ id: article.seller_id }).increment('sales_count', 1);

    res.json({ message: 'Vente finalisée' });
  } catch (error) {
    console.error('completeReservation error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
}

async function getReservations(req, res) {
  try {
    const { role } = req.query; // 'buyer' or 'seller'

    let query = db('reservations')
      .join('articles', 'reservations.article_id', 'articles.id');

    if (role === 'seller') {
      query = query.where('articles.seller_id', req.user.id);
    } else {
      query = query.where('reservations.buyer_id', req.user.id);
    }

    const reservations = await query
      .select('reservations.*', 'articles.title', 'articles.price')
      .orderBy('reservations.created_at', 'desc');

    for (const r of reservations) {
      const photo = await db('article_photos')
        .where({ article_id: r.article_id })
        .orderBy('sort_order')
        .first();
      r.photo = photo ? photo.url : null;
    }

    res.json({ reservations });
  } catch (error) {
    console.error('getReservations error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
}

module.exports = { createReservation, confirmReservation, cancelReservation, completeReservation, getReservations };
