const RepairJob = require('../models/RepairJob');
const Quotation = require('../models/Quotation');
const ActivityLog = require('../models/ActivityLog');
const { ApiError } = require('../middleware/errorHandler');
const { normalizeTrackingCode, isValidTrackingCode } = require('../utils/trackingCode');
const { sanitizePublicJob } = require('../utils/maskSensitive');
const { processQuotationDecision } = require('./quotationController');

const trackJobByCode = async (req, res, next) => {
  try {
    const code = normalizeTrackingCode(req.params.trackingCode);

    if (!isValidTrackingCode(code)) {
      throw new ApiError(
        400,
        'Invalid tracking code format. Expected format: RP-XXXX-XXXX.'
      );
    }

    const job = await RepairJob.findOne({ trackingCode: code }).populate(
      'provider',
      'name businessName'
    );

    if (!job) {
      throw new ApiError(404, `No repair job found with tracking code ${code}.`);
    }

    const [quotations, activities] = await Promise.all([
      Quotation.find({
        repairJob: job._id,
        status: { $ne: 'draft' },
      })
        .select('-providerNotes')
        .sort({ createdAt: -1 }),
      ActivityLog.find({ repairJob: job._id })
        .select('action actorRole actorName description metadata createdAt')
        .sort({ createdAt: -1 }),
    ]);

    res.status(200).json({
      success: true,
      job: sanitizePublicJob(job),
      quotations,
      activities,
    });
  } catch (err) {
    next(err);
  }
};

const decideQuotationByTracking = async (req, res, next) => {
  try {
    const { quotationId, decision, customerEmail, customerComment } = req.body;
    const { quotation, job } = await processQuotationDecision({
      trackingCode: req.params.trackingCode,
      quotationId,
      decision,
      customerEmail,
      customerComment,
      user: req.user,
    });

    res.status(200).json({
      success: true,
      message: `Quotation ${decision} successfully.`,
      quotation,
      jobStatus: job.status,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  trackJobByCode,
  decideQuotationByTracking,
};
