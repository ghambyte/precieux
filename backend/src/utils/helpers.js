function paginate(query, page = 1, limit = 20) {
  const offset = (page - 1) * limit;
  return `${query} LIMIT ${limit} OFFSET ${offset}`;
}

function formatCurrency(amount, currency = 'FCFA') {
  return `${Number(amount).toLocaleString('fr-FR')} ${currency}`;
}

function generateReference(prefix = 'PAY') {
  const date = new Date();
  const rand = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `${prefix}-${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}-${rand}`;
}

module.exports = { paginate, formatCurrency, generateReference };
