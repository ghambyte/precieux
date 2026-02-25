require('dotenv').config();
const bcrypt = require('bcryptjs');
const pool = require('../config/database');

async function runSeeds() {
  console.log('Seeding database...');

  const hashedPassword = await bcrypt.hash('admin123', 10);

  // Create super admin
  const [existingAdmin] = await pool.query(
    'SELECT id FROM users WHERE email = ?',
    ['admin@kalis.com']
  );

  if (existingAdmin.length === 0) {
    await pool.query(
      'INSERT INTO users (name, email, phone, password, role) VALUES (?, ?, ?, ?, ?)',
      ['Super Admin', 'admin@kalis.com', '+221770000000', hashedPassword, 'super_admin']
    );
    console.log('  ✓ Super admin created (admin@kalis.com / admin123)');
  } else {
    console.log('  - Super admin already exists');
  }

  // Create demo vendor
  const [existingVendor] = await pool.query(
    'SELECT id FROM users WHERE email = ?',
    ['demo@kalis.com']
  );

  if (existingVendor.length === 0) {
    const vendorPassword = await bcrypt.hash('demo123', 10);
    const [vendorResult] = await pool.query(
      'INSERT INTO users (name, email, phone, password, role) VALUES (?, ?, ?, ?, ?)',
      ['Vendeur Demo', 'demo@kalis.com', '+221771234567', vendorPassword, 'vendor']
    );
    const vendorId = vendorResult.insertId;

    // Create demo shop
    const [shopResult] = await pool.query(
      'INSERT INTO shops (user_id, name, address, phone, currency) VALUES (?, ?, ?, ?, ?)',
      [vendorId, 'Boutique Demo', 'Dakar, Sénégal', '+221771234567', 'FCFA']
    );
    const shopId = shopResult.insertId;

    // Create categories
    const categories = ['Électronique', 'Vêtements', 'Alimentation', 'Accessoires'];
    const categoryIds = [];
    for (const cat of categories) {
      const [catResult] = await pool.query(
        'INSERT INTO categories (shop_id, name) VALUES (?, ?)',
        [shopId, cat]
      );
      categoryIds.push(catResult.insertId);
    }

    // Create demo products
    const products = [
      { name: 'Samsung Galaxy A54', desc: 'Smartphone Samsung', catIdx: 0, pp: 150000, sp: 195000, qty: 25, threshold: 5 },
      { name: 'iPhone 14', desc: 'Apple iPhone 14 128GB', catIdx: 0, pp: 450000, sp: 550000, qty: 10, threshold: 3 },
      { name: 'T-shirt Homme', desc: 'T-shirt coton premium', catIdx: 1, pp: 3000, sp: 5000, qty: 100, threshold: 20 },
      { name: 'Jean Slim', desc: 'Jean slim fit homme', catIdx: 1, pp: 8000, sp: 15000, qty: 50, threshold: 10 },
      { name: 'Riz 25kg', desc: 'Sac de riz brisé 25kg', catIdx: 2, pp: 10000, sp: 12500, qty: 40, threshold: 10 },
      { name: 'Coque iPhone', desc: 'Coque de protection iPhone', catIdx: 3, pp: 1500, sp: 3500, qty: 80, threshold: 15 },
    ];

    for (const p of products) {
      await pool.query(
        'INSERT INTO products (shop_id, category_id, name, description, purchase_price, selling_price, quantity, alert_threshold) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [shopId, categoryIds[p.catIdx], p.name, p.desc, p.pp, p.sp, p.qty, p.threshold]
      );
    }

    console.log('  ✓ Demo vendor created (demo@kalis.com / demo123)');
    console.log('  ✓ Demo shop, categories, and products created');
  } else {
    console.log('  - Demo vendor already exists');
  }

  console.log('Seeding completed!');
  process.exit(0);
}

runSeeds().catch((err) => {
  console.error('Seeding failed:', err);
  process.exit(1);
});
