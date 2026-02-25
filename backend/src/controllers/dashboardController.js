const pool = require('../config/database');

async function verifyShopOwner(shopId, userId) {
  const [shops] = await pool.query(
    'SELECT id FROM shops WHERE id = ? AND user_id = ? AND is_active = TRUE',
    [shopId, userId]
  );
  return shops.length > 0;
}

exports.getOverview = async (req, res) => {
  try {
    const { shop_id } = req.query;
    if (!shop_id) return res.status(400).json({ error: 'shop_id requis' });
    if (!(await verifyShopOwner(shop_id, req.user.id))) {
      return res.status(403).json({ error: 'Accès non autorisé' });
    }

    // Revenue today
    const [todayRevenue] = await pool.query(
      `SELECT COALESCE(SUM(paid_amount), 0) as total
       FROM sales WHERE shop_id = ? AND DATE(created_at) = CURDATE()`,
      [shop_id]
    );

    // Revenue this week
    const [weekRevenue] = await pool.query(
      `SELECT COALESCE(SUM(paid_amount), 0) as total
       FROM sales WHERE shop_id = ? AND YEARWEEK(created_at) = YEARWEEK(CURDATE())`,
      [shop_id]
    );

    // Revenue this month
    const [monthRevenue] = await pool.query(
      `SELECT COALESCE(SUM(paid_amount), 0) as total
       FROM sales WHERE shop_id = ? AND MONTH(created_at) = MONTH(CURDATE()) AND YEAR(created_at) = YEAR(CURDATE())`,
      [shop_id]
    );

    // Total sales amount
    const [totalSales] = await pool.query(
      'SELECT COALESCE(SUM(total_amount), 0) as total, COUNT(*) as count FROM sales WHERE shop_id = ?',
      [shop_id]
    );

    // Pending recovery
    const [pendingRecovery] = await pool.query(
      'SELECT COALESCE(SUM(remaining_amount), 0) as total FROM sales WHERE shop_id = ? AND remaining_amount > 0',
      [shop_id]
    );

    // Stock value
    const [stockValue] = await pool.query(
      'SELECT COALESCE(SUM(purchase_price * quantity), 0) as purchase_value, COALESCE(SUM(selling_price * quantity), 0) as selling_value FROM products WHERE shop_id = ?',
      [shop_id]
    );

    // Active clients
    const [activeClients] = await pool.query(
      'SELECT COUNT(DISTINCT client_id) as count FROM sales WHERE shop_id = ? AND client_id IS NOT NULL',
      [shop_id]
    );

    // Low stock alerts
    const [lowStock] = await pool.query(
      'SELECT COUNT(*) as count FROM products WHERE shop_id = ? AND quantity <= alert_threshold',
      [shop_id]
    );

    // Top products
    const [topProducts] = await pool.query(
      `SELECT p.name, SUM(si.quantity) as total_sold, SUM(si.total_price) as total_revenue
       FROM sale_items si
       JOIN products p ON si.product_id = p.id
       JOIN sales s ON si.sale_id = s.id
       WHERE s.shop_id = ?
       GROUP BY p.id
       ORDER BY total_sold DESC
       LIMIT 5`,
      [shop_id]
    );

    // Recent sales
    const [recentSales] = await pool.query(
      `SELECT s.*, c.name as client_name
       FROM sales s
       LEFT JOIN clients c ON s.client_id = c.id
       WHERE s.shop_id = ?
       ORDER BY s.created_at DESC
       LIMIT 10`,
      [shop_id]
    );

    res.json({
      revenue: {
        today: todayRevenue[0].total,
        week: weekRevenue[0].total,
        month: monthRevenue[0].total,
      },
      total_sales: totalSales[0].total,
      sales_count: totalSales[0].count,
      pending_recovery: pendingRecovery[0].total,
      stock_value: stockValue[0].purchase_value,
      stock_selling_value: stockValue[0].selling_value,
      active_clients: activeClients[0].count,
      low_stock_count: lowStock[0].count,
      top_products: topProducts,
      recent_sales: recentSales,
    });
  } catch (err) {
    console.error('Dashboard error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
};

exports.getSalesChart = async (req, res) => {
  try {
    const { shop_id, period } = req.query;
    if (!shop_id) return res.status(400).json({ error: 'shop_id requis' });
    if (!(await verifyShopOwner(shop_id, req.user.id))) {
      return res.status(403).json({ error: 'Accès non autorisé' });
    }

    let query;
    if (period === 'daily') {
      query = `
        SELECT DATE(created_at) as date, COALESCE(SUM(total_amount), 0) as total, COUNT(*) as count
        FROM sales WHERE shop_id = ? AND created_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
        GROUP BY DATE(created_at) ORDER BY date`;
    } else if (period === 'weekly') {
      query = `
        SELECT YEARWEEK(created_at) as week, MIN(DATE(created_at)) as date,
          COALESCE(SUM(total_amount), 0) as total, COUNT(*) as count
        FROM sales WHERE shop_id = ? AND created_at >= DATE_SUB(CURDATE(), INTERVAL 12 WEEK)
        GROUP BY YEARWEEK(created_at) ORDER BY week`;
    } else {
      query = `
        SELECT DATE_FORMAT(created_at, '%Y-%m') as month, COALESCE(SUM(total_amount), 0) as total, COUNT(*) as count
        FROM sales WHERE shop_id = ? AND created_at >= DATE_SUB(CURDATE(), INTERVAL 12 MONTH)
        GROUP BY DATE_FORMAT(created_at, '%Y-%m') ORDER BY month`;
    }

    const [data] = await pool.query(query, [shop_id]);
    res.json({ data });
  } catch (err) {
    console.error('Sales chart error:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
};
