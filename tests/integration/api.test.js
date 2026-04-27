// tests/integration/api.test.js
const request = require('supertest');
const mongoose = require('mongoose');
const { app } = require('../../backend/server');

let authToken;
let createdNeedId;

beforeAll(async () => {
  await mongoose.connect(process.env.MONGO_TEST_URI || 'mongodb://localhost:27017/smartvcs_test');
  // Register + login test coordinator
  await request(app).post('/api/auth/register').send({
    name: 'Test Coordinator',
    email: 'test@smartvcs.org',
    password: 'password123',
    role: 'coordinator',
    location: { area: 'Test Area', city: 'Test City' }
  });
  const res = await request(app).post('/api/auth/login').send({ email: 'test@smartvcs.org', password: 'password123' });
  authToken = res.body.token;
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

describe('Health Check', () => {
  it('GET /health returns 200', async () => {
    const res = await request(app).get('/health');
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('OK');
  });
});

describe('Auth Routes', () => {
  it('POST /api/auth/login with bad creds returns 401', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'x@x.com', password: 'wrong' });
    expect(res.statusCode).toBe(401);
  });

  it('GET /api/auth/me requires auth token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.statusCode).toBe(401);
  });

  it('GET /api/auth/me returns user with valid token', async () => {
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${authToken}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.data).toHaveProperty('email', 'test@smartvcs.org');
  });
});

describe('Needs Routes', () => {
  it('GET /api/needs requires auth', async () => {
    const res = await request(app).get('/api/needs');
    expect(res.statusCode).toBe(401);
  });

  it('POST /api/needs creates a need', async () => {
    const res = await request(app)
      .post('/api/needs')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        title: 'Test Need',
        description: 'Test description for integration test',
        category: 'food_water',
        urgency: 'high',
        location: { area: 'Test Area', city: 'Test City' },
        affectedCount: 10,
        volunteersRequired: 2
      });
    expect(res.statusCode).toBe(201);
    expect(res.body.data).toHaveProperty('title', 'Test Need');
    createdNeedId = res.body.data._id;
  });

  it('GET /api/needs returns list', async () => {
    const res = await request(app).get('/api/needs').set('Authorization', `Bearer ${authToken}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.data).toBeInstanceOf(Array);
  });

  it('GET /api/needs/:id returns single need', async () => {
    if (!createdNeedId) return;
    const res = await request(app).get(`/api/needs/${createdNeedId}`).set('Authorization', `Bearer ${authToken}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.data._id).toBe(createdNeedId);
  });
});

describe('Analytics Routes', () => {
  it('GET /api/analytics/dashboard returns stats', async () => {
    const res = await request(app).get('/api/analytics/dashboard').set('Authorization', `Bearer ${authToken}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.data).toHaveProperty('stats');
  });
});
