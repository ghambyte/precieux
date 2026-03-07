const db = require('../../config/database');
const { paginate, paginationMeta } = require('../../utils/pagination');

async function getStats(req, res) {
  try {
    const [users, articles, sales, activeArticles] = await Promise.all([
      db('users').count('* as count').first(),
      db('articles').count('* as count').first(),
      db('articles').where({ status: 'sold' }).count('* as count').first(),
      db('articles').where({ status: 'active' }).count('* as count').first(),
    ]);

    // Recent activity (last 7 days)
    const weekAgo = new Date(Date.now() - 7 * 24 * 3600000);
    const [newUsers, newArticles, newSales] = await Promise.all([
      db('users').where('created_at', '>=', weekAgo).count('* as count').first(),
      db('articles').where('created_at', '>=', weekAgo).count('* as count').first(),
      db('reservations').where('status', 'completed').where('updated_at', '>=', weekAgo).count('* as count').first(),
    ]);

    const pendingReports = await db('reports').where({ status: 'pending' }).count('* as count').first();

    res.json({
      stats: {
        total_users: parseInt(users.count, 10),
        total_articles: parseInt(articles.count, 10),
        total_sales: parseInt(sales.count, 10),
        active_articles: parseInt(activeArticles.count, 10),
        pending_reports: parseInt(pendingReports.count, 10),
        weekly: {
          new_users: parseInt(newUsers.count, 10),
          new_articles: parseInt(newArticles.count, 10),
          new_sales: parseInt(newSales.count, 10),
        },
      },
    });
  } catch (error) {
    console.error('getStats error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
}

async function getUsers(req, res) {
  try {
    const { page, limit, search } = req.query;

    let query = db('users').orderBy('created_at', 'desc');
    let countQuery = db('users');

    if (search) {
      const term = `%${search}%`;
      query = query.where(function () {
        this.whereRaw('LOWER(name) LIKE LOWER(?)', [term]).orWhere('phone', 'like', term);
      });
      countQuery = countQuery.where(function () {
        this.whereRaw('LOWER(name) LIKE LOWER(?)', [term]).orWhere('phone', 'like', term);
      });
    }

    const { count } = await countQuery.count('* as count').first();
    const users = await paginate(query, { page, limit });

    res.json({ users, pagination: paginationMeta(parseInt(count, 10), { page, limit }) });
  } catch (error) {
    console.error('getUsers error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
}

async function banUser(req, res) {
  try {
    const [user] = await db('users')
      .where({ id: req.params.id })
      .update({ is_banned: true, updated_at: new Date() })
      .returning('id', 'name', 'phone', 'is_banned');

    if (!user) return res.status(404).json({ error: 'Utilisateur non trouvé' });
    res.json({ message: 'Utilisateur banni', user });
  } catch (error) {
    console.error('banUser error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
}

async function unbanUser(req, res) {
  try {
    const [user] = await db('users')
      .where({ id: req.params.id })
      .update({ is_banned: false, updated_at: new Date() })
      .returning('id', 'name', 'phone', 'is_banned');

    if (!user) return res.status(404).json({ error: 'Utilisateur non trouvé' });
    res.json({ message: 'Utilisateur débanni', user });
  } catch (error) {
    console.error('unbanUser error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
}

async function getArticles(req, res) {
  try {
    const { page, limit, status } = req.query;

    let query = db('articles')
      .join('users', 'articles.seller_id', 'users.id')
      .select('articles.*', 'users.name as seller_name', 'users.phone as seller_phone')
      .orderBy('articles.created_at', 'desc');

    let countQuery = db('articles');

    if (status) {
      query = query.where('articles.status', status);
      countQuery = countQuery.where('articles.status', status);
    }

    const { count } = await countQuery.count('* as count').first();
    const articles = await paginate(query, { page, limit });

    res.json({ articles, pagination: paginationMeta(parseInt(count, 10), { page, limit }) });
  } catch (error) {
    console.error('getArticles error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
}

async function removeArticle(req, res) {
  try {
    const [article] = await db('articles')
      .where({ id: req.params.id })
      .update({ status: 'deleted', updated_at: new Date() })
      .returning('*');

    if (!article) return res.status(404).json({ error: 'Article non trouvé' });
    res.json({ message: 'Article supprimé par admin' });
  } catch (error) {
    console.error('removeArticle error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
}

async function getReports(req, res) {
  try {
    const { page, limit, status } = req.query;

    let query = db('reports')
      .join('users as reporter', 'reports.reporter_id', 'reporter.id')
      .select('reports.*', 'reporter.name as reporter_name')
      .orderBy('reports.created_at', 'desc');

    let countQuery = db('reports');

    if (status) {
      query = query.where('reports.status', status);
      countQuery = countQuery.where('reports.status', status);
    }

    const { count } = await countQuery.count('* as count').first();
    const reports = await paginate(query, { page, limit });

    res.json({ reports, pagination: paginationMeta(parseInt(count, 10), { page, limit }) });
  } catch (error) {
    console.error('getReports error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
}

async function updateReport(req, res) {
  try {
    const { status } = req.body;
    if (!['reviewed', 'resolved', 'dismissed'].includes(status)) {
      return res.status(400).json({ error: 'Statut invalide' });
    }

    const updates = { status, resolved_at: status === 'resolved' ? new Date() : null };
    const [report] = await db('reports').where({ id: req.params.id }).update(updates).returning('*');

    if (!report) return res.status(404).json({ error: 'Signalement non trouvé' });
    res.json({ report });
  } catch (error) {
    console.error('updateReport error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
}

module.exports = { getStats, getUsers, banUser, unbanUser, getArticles, removeArticle, getReports, updateReport };
