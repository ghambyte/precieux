const pool = require('../config/database');
const { generateReference } = require('../utils/helpers');

async function verifyShopOwner(shopId, userId) {
  const [shops] = await pool.query(
    'SELECT id FROM shops WHERE id = ? AND user_id = ? AND is_active = TRUE',
    [shopId, userId]
  );
  return shops.length > 0;
}

exports.getAll = async (req, res) => {
  try {
    const { shop_id, status, sale_type, client_id } = req.query;
    if (!shop_id) return res.status(400).json({ error: 'shop_id requis' });
    if (!(await verifyShopOwner(shop_id, req.user.id))) {
      return res.status(403).json({ error: 'Accès non autorisé' });
    }

    let query = `
      SELECT s.*, c.name as client_name
      FROM sales s
      LEFT JOIN clients c ON s.client_id = c.id
      WHERE s.shop_id = ?
    `;
    const params = [shop_id];

    if (status) {
      query += ' AND s.status = ?';
      params.push(status);
    }
    if (sale_type) {
      query += ' AND s.sale_type = ?';
      params.push(sale_type);
    }
    if (client_id) {
      query += ' AND s.client_id = ?';
      params.push(client_id);
    }

    query += ' ORDER BY s.created_at DESC';

    const [sales] = await pool.query(query, params);
    res.json({ sales });
  } catch (err) {
    console.error('Get sales error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
};

exports.getById = async (req, res) => {
  try {
    const [sales] = await pool.query(
      `SELECT s.*, c.name as client_name, c.phone as client_phone
       FROM sales s
       LEFT JOIN clients c ON s.client_id = c.id
       WHERE s.id = ?`,
      [req.params.id]
    );
    if (sales.length === 0) return res.status(404).json({ error: 'Vente non trouvée' });
    if (!(await verifyShopOwner(sales[0].shop_id, req.user.id))) {
      return res.status(403).json({ error: 'Accès non autorisé' });
    }

    const [items] = await pool.query(
      `SELECT si.*, p.name as product_name
       FROM sale_items si
       JOIN products p ON si.product_id = p.id
       WHERE si.sale_id = ?`,
      [req.params.id]
    );

    const [payments] = await pool.query(
      'SELECT * FROM payments WHERE sale_id = ? ORDER BY created_at DESC',
      [req.params.id]
    );

    let installments = [];
    if (sales[0].sale_type === 'installment') {
      [installments] = await pool.query(
        `SELECT i.* FROM installments i
         JOIN installment_plans ip ON i.plan_id = ip.id
         WHERE ip.sale_id = ?
         ORDER BY i.due_date ASC`,
        [req.params.id]
      );
    }

    res.json({
      sale: sales[0],
      items,
      payments,
      installments,
    });
  } catch (err) {
    console.error('Get sale error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
};

exports.createCashSale = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const { shop_id, client_id, items } = req.body;
    if (!(await verifyShopOwner(shop_id, req.user.id))) {
      await conn.rollback();
      conn.release();
      return res.status(403).json({ error: 'Accès non autorisé' });
    }

    let totalAmount = 0;
    for (const item of items) {
      const [product] = await conn.query('SELECT * FROM products WHERE id = ? AND shop_id = ?', [item.product_id, shop_id]);
      if (product.length === 0) {
        await conn.rollback();
        conn.release();
        return res.status(400).json({ error: `Produit #${item.product_id} non trouvé` });
      }
      if (product[0].quantity < item.quantity) {
        await conn.rollback();
        conn.release();
        return res.status(400).json({ error: `Stock insuffisant pour ${product[0].name}` });
      }
      totalAmount += product[0].selling_price * item.quantity;
    }

    const [saleResult] = await conn.query(
      `INSERT INTO sales (shop_id, client_id, sale_type, total_amount, paid_amount, remaining_amount, status)
       VALUES (?, ?, 'cash', ?, ?, 0, 'completed')`,
      [shop_id, client_id || null, totalAmount, totalAmount]
    );

    for (const item of items) {
      const [product] = await conn.query('SELECT selling_price FROM products WHERE id = ?', [item.product_id]);
      const unitPrice = product[0].selling_price;
      const totalPrice = unitPrice * item.quantity;

      await conn.query(
        'INSERT INTO sale_items (sale_id, product_id, quantity, unit_price, total_price) VALUES (?, ?, ?, ?, ?)',
        [saleResult.insertId, item.product_id, item.quantity, unitPrice, totalPrice]
      );

      await conn.query('UPDATE products SET quantity = quantity - ? WHERE id = ?', [item.quantity, item.product_id]);

      await conn.query(
        'INSERT INTO stock_movements (product_id, shop_id, type, quantity, reason) VALUES (?, ?, ?, ?, ?)',
        [item.product_id, shop_id, 'exit', item.quantity, `Vente #${saleResult.insertId}`]
      );
    }

    await conn.query(
      'INSERT INTO payments (sale_id, amount, payment_method, reference) VALUES (?, ?, ?, ?)',
      [saleResult.insertId, totalAmount, 'cash', generateReference()]
    );

    await conn.commit();
    conn.release();

    res.status(201).json({
      message: 'Vente enregistrée avec succès',
      sale: { id: saleResult.insertId, total_amount: totalAmount, status: 'completed' },
    });
  } catch (err) {
    await conn.rollback();
    conn.release();
    console.error('Create cash sale error:', err);
    res.status(500).json({ error: 'Erreur lors de la création de la vente' });
  }
};

exports.createInstallmentSale = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const { shop_id, client_id, items, down_payment, num_installments, first_due_date } = req.body;

    if (!client_id) {
      await conn.rollback();
      conn.release();
      return res.status(400).json({ error: 'Client requis pour une vente à crédit' });
    }
    if (!(await verifyShopOwner(shop_id, req.user.id))) {
      await conn.rollback();
      conn.release();
      return res.status(403).json({ error: 'Accès non autorisé' });
    }

    let totalAmount = 0;
    for (const item of items) {
      const [product] = await conn.query('SELECT * FROM products WHERE id = ? AND shop_id = ?', [item.product_id, shop_id]);
      if (product.length === 0) {
        await conn.rollback();
        conn.release();
        return res.status(400).json({ error: `Produit #${item.product_id} non trouvé` });
      }
      if (product[0].quantity < item.quantity) {
        await conn.rollback();
        conn.release();
        return res.status(400).json({ error: `Stock insuffisant pour ${product[0].name}` });
      }
      totalAmount += product[0].selling_price * item.quantity;
    }

    const downPaymentAmount = down_payment || 0;
    const remainingAmount = totalAmount - downPaymentAmount;
    const saleStatus = remainingAmount <= 0 ? 'completed' : 'partial';

    const [saleResult] = await conn.query(
      `INSERT INTO sales (shop_id, client_id, sale_type, total_amount, paid_amount, remaining_amount, status)
       VALUES (?, ?, 'installment', ?, ?, ?, ?)`,
      [shop_id, client_id, totalAmount, downPaymentAmount, remainingAmount, saleStatus]
    );

    for (const item of items) {
      const [product] = await conn.query('SELECT selling_price FROM products WHERE id = ?', [item.product_id]);
      const unitPrice = product[0].selling_price;
      const totalPrice = unitPrice * item.quantity;

      await conn.query(
        'INSERT INTO sale_items (sale_id, product_id, quantity, unit_price, total_price) VALUES (?, ?, ?, ?, ?)',
        [saleResult.insertId, item.product_id, item.quantity, unitPrice, totalPrice]
      );

      await conn.query('UPDATE products SET quantity = quantity - ? WHERE id = ?', [item.quantity, item.product_id]);

      await conn.query(
        'INSERT INTO stock_movements (product_id, shop_id, type, quantity, reason) VALUES (?, ?, ?, ?, ?)',
        [item.product_id, shop_id, 'exit', item.quantity, `Vente #${saleResult.insertId}`]
      );
    }

    // Create installment plan
    const [planResult] = await conn.query(
      'INSERT INTO installment_plans (sale_id, total_amount, down_payment, num_installments) VALUES (?, ?, ?, ?)',
      [saleResult.insertId, totalAmount, downPaymentAmount, num_installments]
    );

    // Generate installment schedule
    const installmentAmount = Math.ceil(remainingAmount / num_installments);
    const startDate = first_due_date ? new Date(first_due_date) : new Date();
    if (!first_due_date) startDate.setMonth(startDate.getMonth() + 1);

    for (let i = 0; i < num_installments; i++) {
      const dueDate = new Date(startDate);
      dueDate.setMonth(dueDate.getMonth() + i);
      const amount = i === num_installments - 1
        ? remainingAmount - installmentAmount * (num_installments - 1)
        : installmentAmount;

      await conn.query(
        'INSERT INTO installments (plan_id, sale_id, amount, due_date) VALUES (?, ?, ?, ?)',
        [planResult.insertId, saleResult.insertId, amount, dueDate.toISOString().split('T')[0]]
      );
    }

    // Record down payment
    if (downPaymentAmount > 0) {
      await conn.query(
        'INSERT INTO payments (sale_id, amount, payment_method, reference) VALUES (?, ?, ?, ?)',
        [saleResult.insertId, downPaymentAmount, 'cash', generateReference()]
      );
    }

    await conn.commit();
    conn.release();

    res.status(201).json({
      message: 'Vente à crédit enregistrée',
      sale: {
        id: saleResult.insertId,
        total_amount: totalAmount,
        down_payment: downPaymentAmount,
        remaining: remainingAmount,
        num_installments,
      },
    });
  } catch (err) {
    await conn.rollback();
    conn.release();
    console.error('Create installment sale error:', err);
    res.status(500).json({ error: 'Erreur lors de la création de la vente' });
  }
};
