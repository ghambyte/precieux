const pool = require('../config/database');
const { generateReference } = require('../utils/helpers');

async function verifyShopOwner(shopId, userId) {
  const [shops] = await pool.query(
    'SELECT id FROM shops WHERE id = ? AND user_id = ? AND is_active = TRUE',
    [shopId, userId]
  );
  return shops.length > 0;
}

exports.recordPayment = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const { sale_id, amount, payment_method, installment_id } = req.body;

    const [sales] = await conn.query('SELECT * FROM sales WHERE id = ?', [sale_id]);
    if (sales.length === 0) {
      await conn.rollback();
      conn.release();
      return res.status(404).json({ error: 'Vente non trouvée' });
    }

    const sale = sales[0];
    if (!(await verifyShopOwner(sale.shop_id, req.user.id))) {
      await conn.rollback();
      conn.release();
      return res.status(403).json({ error: 'Accès non autorisé' });
    }

    if (amount > sale.remaining_amount) {
      await conn.rollback();
      conn.release();
      return res.status(400).json({ error: 'Le montant dépasse le reste à payer' });
    }

    const reference = generateReference();
    await conn.query(
      'INSERT INTO payments (sale_id, installment_id, amount, payment_method, reference) VALUES (?, ?, ?, ?, ?)',
      [sale_id, installment_id || null, amount, payment_method || 'cash', reference]
    );

    const newPaid = parseFloat(sale.paid_amount) + amount;
    const newRemaining = parseFloat(sale.total_amount) - newPaid;
    const newStatus = newRemaining <= 0 ? 'completed' : 'partial';

    await conn.query(
      'UPDATE sales SET paid_amount = ?, remaining_amount = ?, status = ? WHERE id = ?',
      [newPaid, Math.max(0, newRemaining), newStatus, sale_id]
    );

    // Update installment if specified
    if (installment_id) {
      const [installment] = await conn.query('SELECT * FROM installments WHERE id = ?', [installment_id]);
      if (installment.length > 0) {
        const newInstPaid = parseFloat(installment[0].paid_amount) + amount;
        const instStatus = newInstPaid >= parseFloat(installment[0].amount) ? 'paid' : 'pending';
        await conn.query(
          'UPDATE installments SET paid_amount = ?, status = ?, paid_at = IF(? = "paid", NOW(), paid_at) WHERE id = ?',
          [newInstPaid, instStatus, instStatus, installment_id]
        );
      }
    }

    await conn.commit();
    conn.release();

    res.status(201).json({
      message: 'Paiement enregistré',
      payment: { reference, amount, new_remaining: Math.max(0, newRemaining) },
    });
  } catch (err) {
    await conn.rollback();
    conn.release();
    console.error('Record payment error:', err);
    res.status(500).json({ error: 'Erreur lors de l\'enregistrement du paiement' });
  }
};

exports.getPaymentsBySale = async (req, res) => {
  try {
    const [sales] = await pool.query('SELECT shop_id FROM sales WHERE id = ?', [req.params.saleId]);
    if (sales.length === 0) return res.status(404).json({ error: 'Vente non trouvée' });
    if (!(await verifyShopOwner(sales[0].shop_id, req.user.id))) {
      return res.status(403).json({ error: 'Accès non autorisé' });
    }

    const [payments] = await pool.query(
      'SELECT * FROM payments WHERE sale_id = ? ORDER BY created_at DESC',
      [req.params.saleId]
    );
    res.json({ payments });
  } catch (err) {
    console.error('Get payments error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
};

exports.getOverdueInstallments = async (req, res) => {
  try {
    const { shop_id } = req.query;
    if (!shop_id) return res.status(400).json({ error: 'shop_id requis' });
    if (!(await verifyShopOwner(shop_id, req.user.id))) {
      return res.status(403).json({ error: 'Accès non autorisé' });
    }

    const [installments] = await pool.query(
      `SELECT i.*, s.id as sale_id, c.name as client_name, c.phone as client_phone
       FROM installments i
       JOIN sales s ON i.sale_id = s.id
       LEFT JOIN clients c ON s.client_id = c.id
       WHERE s.shop_id = ? AND i.status != 'paid' AND i.due_date < CURDATE()
       ORDER BY i.due_date ASC`,
      [shop_id]
    );

    // Update overdue statuses
    for (const inst of installments) {
      if (inst.status === 'pending') {
        await pool.query('UPDATE installments SET status = ? WHERE id = ?', ['overdue', inst.id]);
        inst.status = 'overdue';
      }
    }

    res.json({ installments });
  } catch (err) {
    console.error('Get overdue installments error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
};

exports.getUpcomingInstallments = async (req, res) => {
  try {
    const { shop_id, days } = req.query;
    if (!shop_id) return res.status(400).json({ error: 'shop_id requis' });
    if (!(await verifyShopOwner(shop_id, req.user.id))) {
      return res.status(403).json({ error: 'Accès non autorisé' });
    }

    const daysAhead = days || 7;
    const [installments] = await pool.query(
      `SELECT i.*, s.id as sale_id, c.name as client_name, c.phone as client_phone
       FROM installments i
       JOIN sales s ON i.sale_id = s.id
       LEFT JOIN clients c ON s.client_id = c.id
       WHERE s.shop_id = ? AND i.status = 'pending'
         AND i.due_date >= CURDATE()
         AND i.due_date <= DATE_ADD(CURDATE(), INTERVAL ? DAY)
       ORDER BY i.due_date ASC`,
      [shop_id, daysAhead]
    );
    res.json({ installments });
  } catch (err) {
    console.error('Get upcoming installments error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
};

exports.getRecoverySummary = async (req, res) => {
  try {
    const { shop_id } = req.query;
    if (!shop_id) return res.status(400).json({ error: 'shop_id requis' });
    if (!(await verifyShopOwner(shop_id, req.user.id))) {
      return res.status(403).json({ error: 'Accès non autorisé' });
    }

    const [totalPending] = await pool.query(
      'SELECT COALESCE(SUM(remaining_amount), 0) as total FROM sales WHERE shop_id = ? AND remaining_amount > 0',
      [shop_id]
    );

    const [overdueCount] = await pool.query(
      `SELECT COUNT(*) as count FROM installments i
       JOIN sales s ON i.sale_id = s.id
       WHERE s.shop_id = ? AND i.status IN ('overdue') OR (i.status = 'pending' AND i.due_date < CURDATE())`,
      [shop_id]
    );

    const [clientsInDebt] = await pool.query(
      `SELECT c.id, c.name, c.phone, SUM(s.remaining_amount) as total_debt
       FROM clients c
       JOIN sales s ON s.client_id = c.id
       WHERE s.shop_id = ? AND s.remaining_amount > 0
       GROUP BY c.id
       ORDER BY total_debt DESC`,
      [shop_id]
    );

    res.json({
      total_pending: totalPending[0].total,
      overdue_installments: overdueCount[0].count,
      clients_in_debt: clientsInDebt,
    });
  } catch (err) {
    console.error('Recovery summary error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
};
