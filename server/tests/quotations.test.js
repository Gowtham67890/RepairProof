const request = require('supertest');
const app = require('../src/app');
const { setupTestDB } = require('./setup');

setupTestDB();

const createActorsAndJob = async () => {
  const pRes = await request(app).post('/api/auth/register').send({
    name: 'Quote Provider',
    email: 'qprovider@repairproof.test',
    password: 'Password123!',
    role: 'provider',
    businessName: 'Precision Repairs',
  });

  const cRes = await request(app).post('/api/auth/register').send({
    name: 'Quote Customer',
    email: 'qcustomer@repairproof.test',
    password: 'Password123!',
    role: 'customer',
  });

  const jobRes = await request(app)
    .post('/api/jobs')
    .set('Authorization', `Bearer ${pRes.body.token}`)
    .send({
      customerInfo: {
        name: 'Quote Customer',
        email: 'qcustomer@repairproof.test',
        phone: '555-7777',
      },
      equipment: {
        type: 'Desktop PC',
        brand: 'Custom',
        model: 'Workstation X9',
      },
      reportedProblem: 'No POST and PSU clicking noise.',
    });

  return {
    provider: pRes.body,
    customer: cRes.body,
    job: jobRes.body.job,
  };
};

describe('Quotation Calculations, Updates & Lifecycle', () => {
  it('automatically calculates service costs, spare parts, tax, and total amount', async () => {
    const { provider, customer, job } = await createActorsAndJob();

    const quoteRes = await request(app)
      .post('/api/quotations')
      .set('Authorization', `Bearer ${provider.token}`)
      .send({
        repairJobId: job._id,
        repairDescription: 'Replace failed 850W PSU and run 24h burn-in diagnostics.',
        serviceItems: [
          { description: 'Diagnostics & bench testing', cost: 45 },
          { description: 'PSU swap & cable routing', cost: 55 },
        ],
        spareParts: [
          { name: '850W Gold Modular PSU', partNumber: 'PSU-850G', quantity: 1, unitCost: 140 },
          { name: 'Thermal Pad Kit', partNumber: 'TP-02', quantity: 2, unitCost: 15 },
        ],
        taxRate: 10,
        sendImmediately: false,
      });

    expect(quoteRes.statusCode).toBe(201);
    const q = quoteRes.body.quotation;
    expect(q.status).toBe('draft');
    expect(q.subtotalServices).toBe(100);
    expect(q.subtotalParts).toBe(170);
    expect(q.taxAmount).toBe(27);
    expect(q.totalAmount).toBe(297);

    // Draft quotations must remain hidden from customers
    const custQuotes = await request(app)
      .get('/api/quotations')
      .set('Authorization', `Bearer ${customer.token}`);
    expect(custQuotes.statusCode).toBe(200);
    expect(custQuotes.body.quotations).toHaveLength(0);

    // Update draft before sending
    const updateRes = await request(app)
      .patch(`/api/quotations/${q._id}`)
      .set('Authorization', `Bearer ${provider.token}`)
      .send({
        serviceItems: [{ description: 'Bench diagnostics & PSU replacement', cost: 80 }],
        taxRate: 10,
      });
    expect(updateRes.statusCode).toBe(200);
    // 80 + 170 = 250; + 10% = 275
    expect(updateRes.body.quotation.totalAmount).toBe(275);

    // Send quotation to customer
    const sendRes = await request(app)
      .post(`/api/quotations/${q._id}/send`)
      .set('Authorization', `Bearer ${provider.token}`);
    expect(sendRes.statusCode).toBe(200);
    expect(sendRes.body.quotation.status).toBe('sent');
    expect(sendRes.body.quotation.sentAt).toBeTruthy();

    // Now customer sees it
    const custQuotesAfter = await request(app)
      .get('/api/quotations')
      .set('Authorization', `Bearer ${customer.token}`);
    expect(custQuotesAfter.body.quotations).toHaveLength(1);
  });
});
