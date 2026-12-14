const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const { setupTestDB } = require('./setup');

setupTestDB();

describe('Authentication & User Security API', () => {
  it('registers a service provider and hashes password without exposing it', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Sam Technician',
      email: 'provider@repairproof.test',
      password: 'Password123!',
      role: 'provider',
      businessName: 'Apex Electronics Lab',
      phone: '555-0100',
    });

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.email).toBe('provider@repairproof.test');
    expect(res.body.user.role).toBe('provider');
    expect(res.body.user.password).toBeUndefined();

    const dbUser = await User.findById(res.body.user._id).select('+password');
    expect(dbUser.password).not.toBe('Password123!');
    expect(dbUser.password.startsWith('$2')).toBe(true);
  });

  it('prevents duplicate email registration', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'First User',
      email: 'dup@repairproof.test',
      password: 'Password123!',
      role: 'customer',
    });

    const dupRes = await request(app).post('/api/auth/register').send({
      name: 'Second User',
      email: 'dup@repairproof.test',
      password: 'Password123!',
      role: 'provider',
    });

    expect(dupRes.statusCode).toBe(409);
    expect(dupRes.body.success).toBe(false);
  });

  it('rejects invalid input on registration', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: '123',
      role: 'admin',
    });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('logs in valid user and rejects wrong password', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Casey Customer',
      email: 'casey@repairproof.test',
      password: 'SecretPass99',
      role: 'customer',
    });

    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'casey@repairproof.test',
      password: 'WrongPassword',
    });
    expect(badLogin.statusCode).toBe(401);

    const goodLogin = await request(app).post('/api/auth/login').send({
      email: 'casey@repairproof.test',
      password: 'SecretPass99',
    });
    expect(goodLogin.statusCode).toBe(200);
    expect(goodLogin.body.token).toBeTruthy();

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${goodLogin.body.token}`);
    expect(meRes.statusCode).toBe(200);
    expect(meRes.body.user.email).toBe('casey@repairproof.test');
  });

  it('protects /api/auth/me against missing or invalid tokens', async () => {
    const noToken = await request(app).get('/api/auth/me');
    expect(noToken.statusCode).toBe(401);

    const badToken = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid.jwt.token');
    expect(badToken.statusCode).toBe(401);
  });

  it('updates profile and changes password securely', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Taylor Customer',
      email: 'taylor@repairproof.test',
      password: 'OldPassword123',
      role: 'customer',
    });
    const token = reg.body.token;

    const profRes = await request(app)
      .patch('/api/users/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Taylor Updated', phone: '555-9999', role: 'provider' });

    expect(profRes.statusCode).toBe(200);
    expect(profRes.body.user.name).toBe('Taylor Updated');
    // Role escalation must be ignored
    expect(profRes.body.user.role).toBe('customer');

    const pwRes = await request(app)
      .patch('/api/users/password')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: 'OldPassword123', newPassword: 'NewPassword456' });
    expect(pwRes.statusCode).toBe(200);

    const loginNew = await request(app).post('/api/auth/login').send({
      email: 'taylor@repairproof.test',
      password: 'NewPassword456',
    });
    expect(loginNew.statusCode).toBe(200);
  });
});
