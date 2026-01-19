process.env.JWT_SECRET = 'test_secret';

const request = require('supertest');

const app = require('../src/app');
const { resetInMemoryStore } = require('./helpers');

beforeEach(() => {
  resetInMemoryStore();
});

describe('Auth', () => {
  test('POST /register creates a user (defaults role to attendee)', async () => {
    const res = await request(app).post('/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'secret123',
    });

    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({
      name: 'Alice',
      email: 'alice@example.com',
      role: 'attendee',
    });
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(res.body.user.id).toBeTruthy();
  });

  test('POST /register rejects duplicate emails', async () => {
    await request(app).post('/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'secret123',
    });

    const res2 = await request(app).post('/register').send({
      name: 'Alice2',
      email: 'alice@example.com',
      password: 'secret123',
    });

    expect(res2.status).toBe(409);
  });

  test('POST /login returns JWT token for valid credentials', async () => {
    await request(app).post('/register').send({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'secret123',
      role: 'organizer',
    });

    const res = await request(app).post('/login').send({
      email: 'bob@example.com',
      password: 'secret123',
    });

    expect(res.status).toBe(200);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user).toMatchObject({
      email: 'bob@example.com',
      role: 'organizer',
    });
  });

  test('POST /login rejects invalid credentials', async () => {
    await request(app).post('/register').send({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'secret123',
    });

    const res = await request(app).post('/login').send({
      email: 'bob@example.com',
      password: 'wrong',
    });

    expect(res.status).toBe(401);
  });

  test('GET /me requires authentication', async () => {
    const res = await request(app).get('/me');
    expect(res.status).toBe(401);
  });
});
