const pool = require('../config/database');

exports.create = async (req, res) => {
  try {
    const { name, address, phone, currency } = req.body;
    const [result] = await pool.query(
      'INSERT INTO shops (user_id, name, address, phone, currency) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, name, address || null, phone || null, currency || 'FCFA']
    );

    res.status(201).json({
      message: 'Boutique créée avec succès',
      shop: { id: result.insertId, name, address, phone, currency: currency || 'FCFA' },
    });
  } catch (err) {
    console.error('Create shop error:', err);
    res.status(500).json({ error: 'Erreur lors de la création de la boutique' });
  }
};

exports.getAll = async (req, res) => {
  try {
    const [shops] = await pool.query(
      'SELECT * FROM shops WHERE user_id = ? AND is_active = TRUE ORDER BY created_at DESC',
      [req.user.id]
    );
    res.json({ shops });
  } catch (err) {
    console.error('Get shops error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
};

exports.getById = async (req, res) => {
  try {
    const [shops] = await pool.query(
      'SELECT * FROM shops WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );
    if (shops.length === 0) {
      return res.status(404).json({ error: 'Boutique non trouvée' });
    }
    res.json({ shop: shops[0] });
  } catch (err) {
    console.error('Get shop error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
};

exports.update = async (req, res) => {
  try {
    const { name, address, phone, currency } = req.body;
    const [result] = await pool.query(
      'UPDATE shops SET name = ?, address = ?, phone = ?, currency = ? WHERE id = ? AND user_id = ?',
      [name, address, phone, currency, req.params.id, req.user.id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Boutique non trouvée' });
    }
    res.json({ message: 'Boutique mise à jour' });
  } catch (err) {
    console.error('Update shop error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
};

exports.delete = async (req, res) => {
  try {
    const [result] = await pool.query(
      'UPDATE shops SET is_active = FALSE WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Boutique non trouvée' });
    }
    res.json({ message: 'Boutique supprimée' });
  } catch (err) {
    console.error('Delete shop error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
};

exports.getStats = async (req, res) => {
  try {
    const shopId = req.params.id;

    // Verify ownership
    const [shops] = await pool.query(
      'SELECT * FROM shops WHERE id = ? AND user_id = ?',
      [shopId, req.user.id]
    );
    if (shops.length === 0) {
      return res.status(404).json({ error: 'Boutique non trouvée' });
    }

    const [productCount] = await pool.query(
      'SELECT COUNT(*) as count FROM products WHERE shop_id = ?',
      [shopId]
    );
    const [clientCount] = await pool.query(
      'SELECT COUNT(*) as count FROM clients WHERE shop_id = ?',
      [shopId]
    );
    const [salesStats] = await pool.query(
      'SELECT COUNT(*) as count, COALESCE(SUM(total_amount), 0) as total FROM sales WHERE shop_id = ?',
      [shopId]
    );
    const [pendingAmount] = await pool.query(
      'SELECT COALESCE(SUM(remaining_amount), 0) as total FROM sales WHERE shop_id = ? AND remaining_amount > 0',
      [shopId]
    );
    const [stockValue] = await pool.query(
      'SELECT COALESCE(SUM(purchase_price * quantity), 0) as value FROM products WHERE shop_id = ?',
      [shopId]
    );
    const [lowStock] = await pool.query(
      'SELECT COUNT(*) as count FROM products WHERE shop_id = ? AND quantity <= alert_threshold',
      [shopId]
    );

    res.json({
      stats: {
        products: productCount[0].count,
        clients: clientCount[0].count,
        total_sales: salesStats[0].count,
        revenue: salesStats[0].total,
        pending_recovery: pendingAmount[0].total,
        stock_value: stockValue[0].value,
        low_stock_count: lowStock[0].count,
      },
    });
  } catch (err) {
    console.error('Shop stats error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
};
