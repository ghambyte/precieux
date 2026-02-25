const pool = require('../config/database');

exports.getAllUsers = async (req, res) => {
  try {
    const [users] = await pool.query(
      'SELECT id, name, email, phone, role, is_active, created_at FROM users ORDER BY created_at DESC'
    );
    res.json({ users });
  } catch (err) {
    console.error('Admin get users error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
};

exports.getAllShops = async (req, res) => {
  try {
    const [shops] = await pool.query(
      `SELECT s.*, u.name as owner_name, u.email as owner_email
       FROM shops s
       JOIN users u ON s.user_id = u.id
       ORDER BY s.created_at DESC`
    );
    res.json({ shops });
  } catch (err) {
    console.error('Admin get shops error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
};

exports.toggleUserStatus = async (req, res) => {
  try {
    const [users] = await pool.query('SELECT is_active FROM users WHERE id = ?', [req.params.id]);
    if (users.length === 0) return res.status(404).json({ error: 'Utilisateur non trouvé' });

    const newStatus = !users[0].is_active;
    await pool.query('UPDATE users SET is_active = ? WHERE id = ?', [newStatus, req.params.id]);

    res.json({ message: newStatus ? 'Utilisateur activé' : 'Utilisateur suspendu', is_active: newStatus });
  } catch (err) {
    console.error('Toggle user status error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
};

exports.toggleShopStatus = async (req, res) => {
  try {
    const [shops] = await pool.query('SELECT is_active FROM shops WHERE id = ?', [req.params.id]);
    if (shops.length === 0) return res.status(404).json({ error: 'Boutique non trouvée' });

    const newStatus = !shops[0].is_active;
    await pool.query('UPDATE shops SET is_active = ? WHERE id = ?', [newStatus, req.params.id]);

    res.json({ message: newStatus ? 'Boutique validée' : 'Boutique suspendue', is_active: newStatus });
  } catch (err) {
    console.error('Toggle shop status error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
};

exports.getGlobalStats = async (req, res) => {
  try {
    const [userCount] = await pool.query('SELECT COUNT(*) as count FROM users WHERE role = "vendor"');
    const [shopCount] = await pool.query('SELECT COUNT(*) as count FROM shops');
    const [salesTotal] = await pool.query('SELECT COALESCE(SUM(total_amount), 0) as total FROM sales');
    const [pendingTotal] = await pool.query(
      'SELECT COALESCE(SUM(remaining_amount), 0) as total FROM sales WHERE remaining_amount > 0'
    );

    res.json({
      stats: {
        vendors: userCount[0].count,
        shops: shopCount[0].count,
        total_sales: salesTotal[0].total,
        total_pending: pendingTotal[0].total,
      },
    });
  } catch (err) {
    console.error('Global stats error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
};
