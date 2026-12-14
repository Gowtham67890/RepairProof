const request = require('supertest');
const app = require('../src/app');
const { setupTestDB } = require('./setup');

setupTestDB();

const registerUser = async (payload) => {
  const res = await request(app).post('/api/auth/register').send(payload);
  return res.body;
};

describe('Repair Job Management & RBAC', () => {
  it('allows provider to create a repair job with unique tracking code and history', async () => {
    const provider = await registerUser({
      name: 'Pro Shop',
      email: 'shop@repairproof.test',
      password: 'Password123!',
      role: 'provider',
      businessName: 'Pro Tech Lab',
    });

    const customer = await registerUser({
      name: 'Alex Client',
      email: 'alex@repairproof.test',
      password: 'Password123!',
      role: 'customer',
    });

    const res = await request(app)
      .post('/api/jobs')
      .set('Authorization', `Bearer ${provider.token}`)
      .send({
        customerInfo: {
          name: 'Alex Client',
          email: 'alex@repairproof.test',
          phone: '555-1234',
        },
        equipment: {
          type: 'Laptop',
          brand: 'Apple',
          model: 'MacBook Pro 14',
          serialNumber: 'SN123456',
        },
        reportedProblem: 'Screen flickers when lid opens past 90 degrees.',
        priority: 'high',
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.job.trackingCode).toMatch(/^RP-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
    expect(String(res.body.job.customer._id)).toBe(String(customer.user._id));

    const detailsRes = await request(app)
      .get(`/api/jobs/${res.body.job._id}`)
      .set('Authorization', `Bearer ${provider.token}`);

    expect(detailsRes.statusCode).toBe(200);
    expect(detailsRes.body.activities).toHaveLength(1);
    expect(detailsRes.body.activities[0].action).toBe('job_created');
  });

  it('blocks customers and unrelated providers from creating or modifying jobs', async () => {
    const provider1 = await registerUser({
      name: 'Provider One',
      email: 'p1@repairproof.test',
      password: 'Password123!',
      role: 'provider',
    });
    const provider2 = await registerUser({
      name: 'Provider Two',
      email: 'p2@repairproof.test',
      password: 'Password123!',
      role: 'provider',
    });
    const customer = await registerUser({
      name: 'Customer One',
      email: 'c1@repairproof.test',
      password: 'Password123!',
      role: 'customer',
    });

    const custCreate = await request(app)
      .post('/api/jobs')
      .set('Authorization', `Bearer ${customer.token}`)
      .send({
        customerInfo: { name: 'C', email: 'c1@repairproof.test', phone: '123' },
        equipment: { type: 'Phone', brand: 'Apple', model: 'iPhone 15' },
        reportedProblem: 'Battery drains rapidly.',
      });
    expect(custCreate.statusCode).toBe(403);

    const jobRes = await request(app)
      .post('/api/jobs')
      .set('Authorization', `Bearer ${provider1.token}`)
      .send({
        customerInfo: {
          name: 'Customer One',
          email: 'c1@repairproof.test',
          phone: '555-3333',
        },
        equipment: { type: 'Phone', brand: 'Apple', model: 'iPhone 15' },
        reportedProblem: 'Cracked OLED display.',
      });

    const jobId = jobRes.body.job._id;

    const p2Access = await request(app)
      .get(`/api/jobs/${jobId}`)
      .set('Authorization', `Bearer ${provider2.token}`);
    expect(p2Access.statusCode).toBe(403);

    const custStatusUpdate = await request(app)
      .patch(`/api/jobs/${jobId}/status`)
      .set('Authorization', `Bearer ${customer.token}`)
      .send({ status: 'completed' });
    expect(custStatusUpdate.statusCode).toBe(403);

    const p1StatusUpdate = await request(app)
      .patch(`/api/jobs/${jobId}/status`)
      .set('Authorization', `Bearer ${provider1.token}`)
      .send({ status: 'diagnosing', note: 'Running power rail test' });
    expect(p1StatusUpdate.statusCode).toBe(200);
    expect(p1StatusUpdate.body.job.status).toBe('diagnosing');
  });
});
