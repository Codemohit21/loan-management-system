import request from 'supertest';
import app from '../src/app';

describe('Auth Endpoints', () => {
  it('should register a new borrower', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'test@borrower.com',
        password: 'password123',
      });
    expect(res.statusCode).toEqual(201);
    expect(res.body).toHaveProperty('token');
    expect(res.body.user.role).toEqual('BORROWER');
  });

  it('should fail registration with invalid email', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'invalid-email',
        password: 'password123',
      });
    expect(res.statusCode).toEqual(400);
  });

  it('should login an existing user', async () => {
    // Already created above due to no beforeEach teardown logic here, wait setup.ts has beforeEach
    await request(app)
      .post('/api/auth/register')
      .send({
        email: 'login@borrower.com',
        password: 'password123',
      });

    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'login@borrower.com',
        password: 'password123',
      });
    expect(res.statusCode).toEqual(200);
    expect(res.body).toHaveProperty('token');
  });
});
