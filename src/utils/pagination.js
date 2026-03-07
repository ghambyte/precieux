function paginate(query, { page = 1, limit = 20 } = {}) {
  const p = Math.max(1, parseInt(page, 10) || 1);
  const l = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));
  return query.limit(l).offset((p - 1) * l);
}

function paginationMeta(total, { page = 1, limit = 20 } = {}) {
  const p = Math.max(1, parseInt(page, 10) || 1);
  const l = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));
  return {
    page: p,
    limit: l,
    total,
    totalPages: Math.ceil(total / l),
  };
}

module.exports = { paginate, paginationMeta };
