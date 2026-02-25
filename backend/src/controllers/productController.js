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
    const { shop_id, category_id, search, low_stock } = req.query;
    if (!shop_id) return res.status(400).json({ error: 'shop_id requis' });
    if (!(await verifyShopOwner(shop_id, req.user.id))) {
      return res.status(403).json({ error: 'Accès non autorisé' });
    }

    let query = `
      SELECT p.*, c.name as category_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.shop_id = ?
    `;
    const params = [shop_id];

    if (category_id) {
      query += ' AND p.category_id = ?';
      params.push(category_id);
    }
    if (search) {
      query += ' AND (p.name LIKE ? OR p.description LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }
    if (low_stock === 'true') {
      query += ' AND p.quantity <= p.alert_threshold';
    }

    query += ' ORDER BY p.created_at DESC';

    const [products] = await pool.query(query, params);
    res.json({ products });
  } catch (err) {
    console.error('Get products error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
};

exports.getById = async (req, res) => {
  try {
    const [products] = await pool.query(
      `SELECT p.*, c.name as category_name
       FROM products p
       LEFT JOIN categories c ON p.category_id = c.id
       WHERE p.id = ?`,
      [req.params.id]
    );
    if (products.length === 0) {
      return res.status(404).json({ error: 'Produit non trouvé' });
    }
    if (!(await verifyShopOwner(products[0].shop_id, req.user.id))) {
      return res.status(403).json({ error: 'Accès non autorisé' });
    }
    res.json({ product: products[0] });
  } catch (err) {
    console.error('Get product error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
};

exports.create = async (req, res) => {
  try {
    const { shop_id, category_id, name, description, purchase_price, selling_price, quantity, alert_threshold } = req.body;
    if (!(await verifyShopOwner(shop_id, req.user.id))) {
      return res.status(403).json({ error: 'Accès non autorisé' });
    }

    const [result] = await pool.query(
      `INSERT INTO products (shop_id, category_id, name, description, purchase_price, selling_price, quantity, alert_threshold)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [shop_id, category_id || null, name, description || null, purchase_price, selling_price, quantity || 0, alert_threshold || 5]
    );

    if (quantity > 0) {
      await pool.query(
        'INSERT INTO stock_movements (product_id, shop_id, type, quantity, reason) VALUES (?, ?, ?, ?, ?)',
        [result.insertId, shop_id, 'entry', quantity, 'Stock initial']
      );
    }

    res.status(201).json({
      message: 'Produit créé avec succès',
      product: { id: result.insertId, name, shop_id },
    });
  } catch (err) {
    console.error('Create product error:', err);
    res.status(500).json({ error: 'Erreur lors de la création du produit' });
  }
};

exports.update = async (req, res) => {
  try {
    const { name, description, category_id, purchase_price, selling_price, quantity, alert_threshold } = req.body;

    const [existing] = await pool.query('SELECT * FROM products WHERE id = ?', [req.params.id]);
    if (existing.length === 0) return res.status(404).json({ error: 'Produit non trouvé' });
    if (!(await verifyShopOwner(existing[0].shop_id, req.user.id))) {
      return res.status(403).json({ error: 'Accès non autorisé' });
    }

    const oldQty = existing[0].quantity;
    const newQty = quantity !== undefined ? quantity : oldQty;

    await pool.query(
      `UPDATE products SET name = ?, description = ?, category_id = ?, purchase_price = ?, selling_price = ?, quantity = ?, alert_threshold = ?
       WHERE id = ?`,
      [name, description, category_id || null, purchase_price, selling_price, newQty, alert_threshold || 5, req.params.id]
    );

    if (quantity !== undefined && quantity !== oldQty) {
      const diff = newQty - oldQty;
      await pool.query(
        'INSERT INTO stock_movements (product_id, shop_id, type, quantity, reason) VALUES (?, ?, ?, ?, ?)',
        [req.params.id, existing[0].shop_id, diff > 0 ? 'entry' : 'exit', Math.abs(diff), 'Ajustement manuel']
      );
    }

    res.json({ message: 'Produit mis à jour' });
  } catch (err) {
    console.error('Update product error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
};

exports.delete = async (req, res) => {
  try {
    const [existing] = await pool.query('SELECT shop_id FROM products WHERE id = ?', [req.params.id]);
    if (existing.length === 0) return res.status(404).json({ error: 'Produit non trouvé' });
    if (!(await verifyShopOwner(existing[0].shop_id, req.user.id))) {
      return res.status(403).json({ error: 'Accès non autorisé' });
    }

    await pool.query('DELETE FROM products WHERE id = ?', [req.params.id]);
    res.json({ message: 'Produit supprimé' });
  } catch (err) {
    console.error('Delete product error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
};

exports.getStockMovements = async (req, res) => {
  try {
    const [product] = await pool.query('SELECT shop_id FROM products WHERE id = ?', [req.params.id]);
    if (product.length === 0) return res.status(404).json({ error: 'Produit non trouvé' });
    if (!(await verifyShopOwner(product[0].shop_id, req.user.id))) {
      return res.status(403).json({ error: 'Accès non autorisé' });
    }

    const [movements] = await pool.query(
      'SELECT * FROM stock_movements WHERE product_id = ? ORDER BY created_at DESC',
      [req.params.id]
    );
    res.json({ movements });
  } catch (err) {
    console.error('Stock movements error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
};

exports.getCategories = async (req, res) => {
  try {
    const { shop_id } = req.query;
    if (!shop_id) return res.status(400).json({ error: 'shop_id requis' });
    if (!(await verifyShopOwner(shop_id, req.user.id))) {
      return res.status(403).json({ error: 'Accès non autorisé' });
    }

    const [categories] = await pool.query(
      'SELECT * FROM categories WHERE shop_id = ? ORDER BY name',
      [shop_id]
    );
    res.json({ categories });
  } catch (err) {
    console.error('Get categories error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
};

exports.createCategory = async (req, res) => {
  try {
    const { shop_id, name } = req.body;
    if (!(await verifyShopOwner(shop_id, req.user.id))) {
      return res.status(403).json({ error: 'Accès non autorisé' });
    }

    const [result] = await pool.query(
      'INSERT INTO categories (shop_id, name) VALUES (?, ?)',
      [shop_id, name]
    );

    res.status(201).json({
      message: 'Catégorie créée',
      category: { id: result.insertId, name, shop_id },
    });
  } catch (err) {
    console.error('Create category error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
};

exports.deleteCategory = async (req, res) => {
  try {
    const [cat] = await pool.query('SELECT shop_id FROM categories WHERE id = ?', [req.params.id]);
    if (cat.length === 0) return res.status(404).json({ error: 'Catégorie non trouvée' });
    if (!(await verifyShopOwner(cat[0].shop_id, req.user.id))) {
      return res.status(403).json({ error: 'Accès non autorisé' });
    }

    await pool.query('DELETE FROM categories WHERE id = ?', [req.params.id]);
    res.json({ message: 'Catégorie supprimée' });
  } catch (err) {
    console.error('Delete category error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
};

exports.getLowStock = async (req, res) => {
  try {
    const { shop_id } = req.query;
    if (!shop_id) return res.status(400).json({ error: 'shop_id requis' });
    if (!(await verifyShopOwner(shop_id, req.user.id))) {
      return res.status(403).json({ error: 'Accès non autorisé' });
    }

    const [products] = await pool.query(
      `SELECT p.*, c.name as category_name
       FROM products p
       LEFT JOIN categories c ON p.category_id = c.id
       WHERE p.shop_id = ? AND p.quantity <= p.alert_threshold
       ORDER BY p.quantity ASC`,
      [shop_id]
    );
    res.json({ products });
  } catch (err) {
    console.error('Low stock error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
};
