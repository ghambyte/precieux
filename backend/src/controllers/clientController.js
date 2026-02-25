const pool = require('../config/database');

async function verifyShopOwner(shopId, userId) {
  const [shops] = await pool.query(
    'SELECT id FROM shops WHERE id = ? AND user_id = ? AND is_active = TRUE',
    [shopId, userId]
  );
  return shops.length > 0;
}

exports.getAll = async (req, res) => {
  try {
    const { shop_id, search } = req.query;
    if (!shop_id) return res.status(400).json({ error: 'shop_id requis' });
    if (!(await verifyShopOwner(shop_id, req.user.id))) {
      return res.status(403).json({ error: 'Accès non autorisé' });
    }

    let query = `
      SELECT c.*,
        COALESCE(SUM(s.remaining_amount), 0) as outstanding_amount,
        CASE
          WHEN COALESCE(SUM(s.remaining_amount), 0) > 0 THEN 'en_retard'
          ELSE 'a_jour'
        END as status
      FROM clients c
      LEFT JOIN sales s ON s.client_id = c.id AND s.remaining_amount > 0
      WHERE c.shop_id = ?
    `;
    const params = [shop_id];

    if (search) {
      query += ' AND (c.name LIKE ? OR c.phone LIKE ? OR c.email LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    query += ' GROUP BY c.id ORDER BY c.name ASC';

    const [clients] = await pool.query(query, params);
    res.json({ clients });
  } catch (err) {
    console.error('Get clients error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
};

exports.getById = async (req, res) => {
  try {
    const [clients] = await pool.query('SELECT * FROM clients WHERE id = ?', [req.params.id]);
    if (clients.length === 0) return res.status(404).json({ error: 'Client non trouvé' });
    if (!(await verifyShopOwner(clients[0].shop_id, req.user.id))) {
      return res.status(403).json({ error: 'Accès non autorisé' });
    }

    const [purchases] = await pool.query(
      'SELECT * FROM sales WHERE client_id = ? ORDER BY created_at DESC',
      [req.params.id]
    );

    const [outstanding] = await pool.query(
      'SELECT COALESCE(SUM(remaining_amount), 0) as total FROM sales WHERE client_id = ? AND remaining_amount > 0',
      [req.params.id]
    );

    res.json({
      client: clients[0],
      purchases,
      outstanding_amount: outstanding[0].total,
    });
  } catch (err) {
    console.error('Get client error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
};

exports.create = async (req, res) => {
  try {
    const { shop_id, name, phone, email, address } = req.body;
    if (!(await verifyShopOwner(shop_id, req.user.id))) {
      return res.status(403).json({ error: 'Accès non autorisé' });
    }

    const [result] = await pool.query(
      'INSERT INTO clients (shop_id, name, phone, email, address) VALUES (?, ?, ?, ?, ?)',
      [shop_id, name, phone || null, email || null, address || null]
    );

    res.status(201).json({
      message: 'Client ajouté',
      client: { id: result.insertId, name, shop_id },
    });
  } catch (err) {
    console.error('Create client error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
};

exports.update = async (req, res) => {
  try {
    const { name, phone, email, address } = req.body;

    const [existing] = await pool.query('SELECT shop_id FROM clients WHERE id = ?', [req.params.id]);
    if (existing.length === 0) return res.status(404).json({ error: 'Client non trouvé' });
    if (!(await verifyShopOwner(existing[0].shop_id, req.user.id))) {
      return res.status(403).json({ error: 'Accès non autorisé' });
    }

    await pool.query(
      'UPDATE clients SET name = ?, phone = ?, email = ?, address = ? WHERE id = ?',
      [name, phone, email, address, req.params.id]
    );

    res.json({ message: 'Client mis à jour' });
  } catch (err) {
    console.error('Update client error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
};

exports.delete = async (req, res) => {
  try {
    const [existing] = await pool.query('SELECT shop_id FROM clients WHERE id = ?', [req.params.id]);
    if (existing.length === 0) return res.status(404).json({ error: 'Client non trouvé' });
    if (!(await verifyShopOwner(existing[0].shop_id, req.user.id))) {
      return res.status(403).json({ error: 'Accès non autorisé' });
    }

    await pool.query('DELETE FROM clients WHERE id = ?', [req.params.id]);
    res.json({ message: 'Client supprimé' });
  } catch (err) {
    console.error('Delete client error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
};
