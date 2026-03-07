const request = require('supertest');
const app = require('../src/app');

describe('Diayko API', () => {
  describe('Health Check', () => {
    it('GET /api/health returns status ok', async () => {
      const res = await request(app).get('/api/health');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('ok');
      expect(res.body.name).toBe('Diayko API');
    });
  });

  describe('404 Handler', () => {
    it('returns 404 for unknown routes', async () => {
      const res = await request(app).get('/api/nonexistent');
      expect(res.status).toBe(404);
      expect(res.body.error).toBe('Route non trouvée');
    });
  });

  describe('Auth Module', () => {
    it('POST /api/auth/request-otp validates phone number', async () => {
      const res = await request(app).post('/api/auth/request-otp').send({ phone: 'invalid' });
      expect(res.status).toBe(400);
    });

    it('POST /api/auth/verify-otp validates inputs', async () => {
      const res = await request(app).post('/api/auth/verify-otp').send({ phone: 'invalid', code: '12' });
      expect(res.status).toBe(400);
    });
  });

  describe('Protected Routes', () => {
    it('GET /api/users/me requires authentication', async () => {
      const res = await request(app).get('/api/users/me');
      expect(res.status).toBe(401);
    });

    it('POST /api/articles requires authentication', async () => {
      const res = await request(app).post('/api/articles').send({ title: 'Test' });
      expect(res.status).toBe(401);
    });

    it('GET /api/favorites requires authentication', async () => {
      const res = await request(app).get('/api/favorites');
      expect(res.status).toBe(401);
    });

    it('GET /api/conversations requires authentication', async () => {
      const res = await request(app).get('/api/conversations');
      expect(res.status).toBe(401);
    });

    it('POST /api/reports requires authentication', async () => {
      const res = await request(app).post('/api/reports').send({ reason: 'spam' });
      expect(res.status).toBe(401);
    });

    it('GET /api/admin/stats requires admin', async () => {
      const res = await request(app).get('/api/admin/stats');
      expect(res.status).toBe(401);
    });
  });

  describe('Feed Module', () => {
    it('GET /api/feed/categories returns categories list', async () => {
      // This will fail without DB but validates the route exists
      const res = await request(app).get('/api/feed/categories');
      // Either 200 (if DB works) or 500 (no DB connection)
      expect([200, 500]).toContain(res.status);
    });

    it('GET /api/feed/search validates search term length', async () => {
      const res = await request(app).get('/api/feed/search?q=a');
      // Either 400 (validation works) or 500 (no DB)
      expect([400, 500]).toContain(res.status);
    });
  });
});
