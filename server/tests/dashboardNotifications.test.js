const request = require('supertest');
const app = require('../src/app');
const { setupTestDB } = require('./setup');

setupTestDB();

describe('Dashboard Metrics & In-App Notifications', () => {
  it('computes accurate dashboard metrics and manages read/unread notifications', async () => {
    const pRes = await request(app).post('/api/auth/register').send({
      name: 'Dash Provider',
      email: 'dashp@repairproof.test',
      password: 'Password123!',
      role: 'provider',
    });
    const cRes = await request(app).post('/api/auth/register').send({
      name: 'Dash Customer',
      email: 'dashc@repairproof.test',
      password: 'Password123!',
      role: 'customer',
    });

    const job1 = await request(app)
      .post('/api/jobs')
      .set('Authorization', `Bearer ${pRes.body.token}`)
      .send({
        customerInfo: {
          name: 'Dash Customer',
          email: 'dashc@repairproof.test',
          phone: '555-0001',
        },
        equipment: { type: 'Laptop', brand: 'Dell', model: 'XPS 15' },
        reportedProblem: 'USB-C port loose.',
      });

    const quote1 = await request(app)
      .post('/api/quotations')
      .set('Authorization', `Bearer ${pRes.body.token}`)
      .send({
        repairJobId: job1.body.job._id,
        repairDescription: 'Replace USB-C daughterboard.',
        serviceItems: [{ description: 'Labor', cost: 60 }],
        spareParts: [{ name: 'Daughterboard', quantity: 1, unitCost: 40 }],
        sendImmediately: true,
      });

    await request(app)
      .post(`/api/tracking/${job1.body.job.trackingCode}/decision`)
      .set('Authorization', `Bearer ${cRes.body.token}`)
      .send({
        quotationId: quote1.body.quotation._id,
        decision: 'approved',
      });

    await request(app)
      .patch(`/api/jobs/${job1.body.job._id}/status`)
      .set('Authorization', `Bearer ${pRes.body.token}`)
      .send({ status: 'completed' });

    const pDash = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${pRes.body.token}`);
    expect(pDash.statusCode).toBe(200);
    expect(pDash.body.stats.totalJobs).toBe(1);
    expect(pDash.body.stats.completedJobs).toBe(1);
    expect(pDash.body.stats.approvedQuotations).toBe(1);
    expect(pDash.body.stats.approvedValue).toBe(100);

    const cNotifs = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${cRes.body.token}`);
    expect(cNotifs.statusCode).toBe(200);
    expect(cNotifs.body.unreadCount).toBeGreaterThanOrEqual(2);

    const firstId = cNotifs.body.notifications[0]._id;
    const markOne = await request(app)
      .patch(`/api/notifications/${firstId}/read`)
      .set('Authorization', `Bearer ${cRes.body.token}`);
    expect(markOne.statusCode).toBe(200);
    expect(markOne.body.notification.isRead).toBe(true);

    const markAll = await request(app)
      .patch('/api/notifications/read-all')
      .set('Authorization', `Bearer ${cRes.body.token}`);
    expect(markAll.statusCode).toBe(200);

    const afterAll = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${cRes.body.token}`);
    expect(afterAll.body.unreadCount).toBe(0);
  });
});
