const request = require('supertest');
const app = require('../src/app');
const { setupTestDB } = require('./setup');

setupTestDB();

const setupSentQuotation = async () => {
  const pRes = await request(app).post('/api/auth/register').send({
    name: 'Track Provider',
    email: 'trackp@repairproof.test',
    password: 'Password123!',
    role: 'provider',
    businessName: 'Verified Fix Center',
  });

  const cRes = await request(app).post('/api/auth/register').send({
    name: 'Track Customer',
    email: 'trackc@repairproof.test',
    password: 'Password123!',
    role: 'customer',
  });

  const jobRes = await request(app)
    .post('/api/jobs')
    .set('Authorization', `Bearer ${pRes.body.token}`)
    .send({
      customerInfo: {
        name: 'Track Customer',
        email: 'trackc@repairproof.test',
        phone: '555-2468',
      },
      equipment: {
        type: 'Camera',
        brand: 'Sony',
        model: 'Alpha A7 IV',
      },
      reportedProblem: 'Shutter mechanism jammed after drop.',
    });

  const quoteRes = await request(app)
    .post('/api/quotations')
    .set('Authorization', `Bearer ${pRes.body.token}`)
    .send({
      repairJobId: jobRes.body.job._id,
      repairDescription: 'Replace shutter curtain unit and recalibrate sensor.',
      serviceItems: [{ description: 'Calibration labor', cost: 120 }],
      spareParts: [{ name: 'Sony Shutter Unit', quantity: 1, unitCost: 230 }],
      sendImmediately: true,
    });

  return {
    provider: pRes.body,
    customer: cRes.body,
    job: jobRes.body.job,
    quotation: quoteRes.body.quotation,
  };
};

describe('Tracking Code Portal & Secure Quotation Approval', () => {
  it('returns sanitized public tracking data without exposing raw customer contact info', async () => {
    const { job } = await setupSentQuotation();

    const trackRes = await request(app).get(`/api/tracking/${job.trackingCode}`);
    expect(trackRes.statusCode).toBe(200);
    expect(trackRes.body.job.trackingCode).toBe(job.trackingCode);
    expect(trackRes.body.job.customerInfo).toBeUndefined();
    expect(trackRes.body.job.customerSummary.maskedEmail).toContain('***');
    expect(trackRes.body.quotations).toHaveLength(1);
    expect(trackRes.body.activities.length).toBeGreaterThanOrEqual(2);
  });

  it('rejects malformed or unknown tracking codes', async () => {
    const badFormat = await request(app).get('/api/tracking/INVALID123');
    expect(badFormat.statusCode).toBe(400);

    const missing = await request(app).get('/api/tracking/RP-AAAA-BBBB');
    expect(missing.statusCode).toBe(404);
  });

  it('prevents providers and unauthorized emails from approving quotations', async () => {
    const { provider, job, quotation } = await setupSentQuotation();

    // Provider cannot approve their own quotation
    const providerAttempt = await request(app)
      .post(`/api/tracking/${job.trackingCode}/decision`)
      .set('Authorization', `Bearer ${provider.token}`)
      .send({ quotationId: quotation._id, decision: 'approved' });
    expect(providerAttempt.statusCode).toBe(403);

    // Wrong email cannot approve publicly
    const wrongEmailAttempt = await request(app)
      .post(`/api/tracking/${job.trackingCode}/decision`)
      .send({
        quotationId: quotation._id,
        decision: 'approved',
        customerEmail: 'attacker@evil.test',
      });
    expect(wrongEmailAttempt.statusCode).toBe(403);
  });

  it('approves quotation via tracking code, records timestamp, prevents duplicate approvals & post-approval edits', async () => {
    const { provider, job, quotation } = await setupSentQuotation();

    // Public approval with valid tracking code + matching customer email
    const approveRes = await request(app)
      .post(`/api/tracking/${job.trackingCode}/decision`)
      .send({
        quotationId: quotation._id,
        decision: 'approved',
        customerEmail: 'trackc@repairproof.test',
        customerComment: 'Proceed with OEM shutter replacement.',
      });

    expect(approveRes.statusCode).toBe(200);
    expect(approveRes.body.quotation.status).toBe('approved');
    expect(approveRes.body.quotation.customerDecision.decidedAt).toBeTruthy();
    expect(approveRes.body.jobStatus).toBe('approved');

    // Duplicate approval/rejection is blocked
    const dupRes = await request(app)
      .post(`/api/tracking/${job.trackingCode}/decision`)
      .send({
        quotationId: quotation._id,
        decision: 'rejected',
        customerEmail: 'trackc@repairproof.test',
      });
    expect(dupRes.statusCode).toBe(409);

    // Provider cannot edit an approved quotation
    const editApproved = await request(app)
      .patch(`/api/quotations/${quotation._id}`)
      .set('Authorization', `Bearer ${provider.token}`)
      .send({ repairDescription: 'Trying to inflate price after approval' });
    expect(editApproved.statusCode).toBe(409);
  });

  it('supports quotation rejection by authenticated customer', async () => {
    const { customer, job, quotation } = await setupSentQuotation();

    const rejectRes = await request(app)
      .post(`/api/tracking/${job.trackingCode}/decision`)
      .set('Authorization', `Bearer ${customer.token}`)
      .send({
        quotationId: quotation._id,
        decision: 'rejected',
        customerComment: 'Too expensive right now.',
      });

    expect(rejectRes.statusCode).toBe(200);
    expect(rejectRes.body.quotation.status).toBe('rejected');
    expect(rejectRes.body.jobStatus).toBe('diagnosing');
  });
});
