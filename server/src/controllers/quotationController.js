const Quotation = require('../models/Quotation');
const RepairJob = require('../models/RepairJob');
const { ApiError } = require('../middleware/errorHandler');
const {
  generateUniqueQuoteNumber,
  normalizeTrackingCode,
  isValidTrackingCode,
} = require('../utils/trackingCode');
const { logActivity } = require('../utils/activityLogger');
const { createNotification } = require('../utils/notificationService');
const { canAccessJob } = require('./jobController');

const createQuotation = async (req, res, next) => {
  try {
    const {
      repairJobId,
      repairDescription,
      serviceItems = [],
      spareParts = [],
      taxRate = 0,
      currency = 'USD',
      validUntil = null,
      providerNotes = '',
      sendImmediately = false,
    } = req.body;

    const job = await RepairJob.findById(repairJobId);
    if (!job) {
      throw new ApiError(404, 'Associated repair job not found.');
    }

    if (String(job.provider) !== String(req.user._id)) {
      throw new ApiError(403, 'You can only create quotations for your own repair jobs.');
    }

    if (serviceItems.length === 0 && spareParts.length === 0) {
      throw new ApiError(
        400,
        'Quotation must include at least one service cost or spare part item.'
      );
    }

    const existingCount = await Quotation.countDocuments({ repairJob: job._id });
    const quoteNumber = await generateUniqueQuoteNumber(Quotation);

    if (sendImmediately) {
      await Quotation.updateMany(
        { repairJob: job._id, status: 'sent' },
        { $set: { status: 'superseded' } }
      );
    }

    const quotation = await Quotation.create({
      repairJob: job._id,
      provider: req.user._id,
      quoteNumber,
      repairDescription: repairDescription.trim(),
      serviceItems,
      spareParts,
      taxRate: Number(taxRate) || 0,
      currency,
      validUntil: validUntil || null,
      providerNotes: providerNotes?.trim() || '',
      status: sendImmediately ? 'sent' : 'draft',
      sentAt: sendImmediately ? new Date() : null,
      version: existingCount + 1,
    });

    if (sendImmediately) {
      if (job.status !== 'completed' && job.status !== 'cancelled') {
        job.status = 'awaiting_approval';
        await job.save();
      }

      await logActivity({
        repairJob: job._id,
        actor: req.user._id,
        actorRole: 'provider',
        actorName: req.user.businessName || req.user.name,
        action: 'quotation_sent',
        description: `Quotation ${quotation.quoteNumber} ($${quotation.totalAmount.toFixed(2)}) created and sent for customer approval.`,
        metadata: {
          quoteNumber: quotation.quoteNumber,
          totalAmount: quotation.totalAmount,
        },
      });

      await createNotification({
        recipient: job.customer,
        recipientEmail: job.customerInfo.email,
        type: 'quotation_sent',
        title: `New Repair Quotation (${quotation.quoteNumber})`,
        message: `A repair quotation of $${quotation.totalAmount.toFixed(2)} is ready for review on job ${job.trackingCode}.`,
        relatedJob: job._id,
        relatedQuotation: quotation._id,
        trackingCode: job.trackingCode,
      });
    } else {
      await logActivity({
        repairJob: job._id,
        actor: req.user._id,
        actorRole: 'provider',
        actorName: req.user.businessName || req.user.name,
        action: 'quotation_created',
        description: `Draft quotation ${quotation.quoteNumber} ($${quotation.totalAmount.toFixed(2)}) created.`,
        metadata: {
          quoteNumber: quotation.quoteNumber,
          totalAmount: quotation.totalAmount,
        },
      });
    }

    res.status(201).json({
      success: true,
      message: sendImmediately
        ? 'Quotation created and sent to customer.'
        : 'Quotation draft created successfully.',
      quotation,
    });
  } catch (err) {
    next(err);
  }
};

const getQuotations = async (req, res, next) => {
  try {
    const { status, repairJobId } = req.query;
    const filter = {};

    if (req.user.role === 'provider') {
      filter.provider = req.user._id;
    } else {
      const customerJobs = await RepairJob.find({
        $or: [
          { customer: req.user._id },
          { 'customerInfo.email': req.user.email.toLowerCase() },
        ],
      }).select('_id');
      filter.repairJob = { $in: customerJobs.map((j) => j._id) };
      filter.status = { $ne: 'draft' };
    }

    if (repairJobId) {
      filter.repairJob = repairJobId;
    }
    if (status && status !== 'all') {
      if (req.user.role === 'customer' && status === 'draft') {
        return res.status(200).json({ success: true, quotations: [] });
      }
      filter.status = status;
    }

    const quotations = await Quotation.find(filter)
      .populate('repairJob', 'trackingCode customerInfo equipment status')
      .populate('provider', 'name businessName')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      quotations,
    });
  } catch (err) {
    next(err);
  }
};

const getQuotationById = async (req, res, next) => {
  try {
    const quotation = await Quotation.findById(req.params.id)
      .populate('repairJob')
      .populate('provider', 'name businessName email phone');

    if (!quotation) {
      throw new ApiError(404, 'Quotation not found.');
    }

    if (!canAccessJob(quotation.repairJob, req.user)) {
      throw new ApiError(403, 'You do not have permission to view this quotation.');
    }

    if (req.user.role === 'customer' && quotation.status === 'draft') {
      throw new ApiError(403, 'This quotation has not been sent to the customer yet.');
    }

    res.status(200).json({
      success: true,
      quotation,
    });
  } catch (err) {
    next(err);
  }
};

const updateQuotation = async (req, res, next) => {
  try {
    const quotation = await Quotation.findById(req.params.id);
    if (!quotation) {
      throw new ApiError(404, 'Quotation not found.');
    }

    if (String(quotation.provider) !== String(req.user._id)) {
      throw new ApiError(403, 'You do not have permission to update this quotation.');
    }

    if (['approved', 'rejected', 'superseded'].includes(quotation.status)) {
      throw new ApiError(
        409,
        `Cannot modify a quotation that is already ${quotation.status}. Create a new quotation instead.`
      );
    }

    const {
      repairDescription,
      serviceItems,
      spareParts,
      taxRate,
      currency,
      validUntil,
      providerNotes,
    } = req.body;

    if (repairDescription !== undefined) {
      quotation.repairDescription = repairDescription.trim();
    }
    if (serviceItems !== undefined) {
      quotation.serviceItems = serviceItems;
    }
    if (spareParts !== undefined) {
      quotation.spareParts = spareParts;
    }
    if (quotation.serviceItems.length === 0 && quotation.spareParts.length === 0) {
      throw new ApiError(
        400,
        'Quotation must include at least one service cost or spare part item.'
      );
    }
    if (taxRate !== undefined) quotation.taxRate = Number(taxRate) || 0;
    if (currency !== undefined) quotation.currency = currency;
    if (validUntil !== undefined) quotation.validUntil = validUntil || null;
    if (providerNotes !== undefined) quotation.providerNotes = providerNotes.trim();

    if (quotation.status === 'sent') {
      quotation.version += 1;
    }

    await quotation.save();

    const job = await RepairJob.findById(quotation.repairJob);
    if (job) {
      await logActivity({
        repairJob: job._id,
        actor: req.user._id,
        actorRole: 'provider',
        actorName: req.user.businessName || req.user.name,
        action: 'quotation_updated',
        description: `Quotation ${quotation.quoteNumber} updated (v${quotation.version}, new total $${quotation.totalAmount.toFixed(2)}).`,
        metadata: {
          quoteNumber: quotation.quoteNumber,
          version: quotation.version,
          totalAmount: quotation.totalAmount,
        },
      });

      if (quotation.status === 'sent') {
        await createNotification({
          recipient: job.customer,
          recipientEmail: job.customerInfo.email,
          type: 'quotation_updated',
          title: `Quotation Updated (${quotation.quoteNumber})`,
          message: `Quotation ${quotation.quoteNumber} for ${job.trackingCode} was updated to $${quotation.totalAmount.toFixed(2)}.`,
          relatedJob: job._id,
          relatedQuotation: quotation._id,
          trackingCode: job.trackingCode,
        });
      }
    }

    res.status(200).json({
      success: true,
      message: 'Quotation updated successfully.',
      quotation,
    });
  } catch (err) {
    next(err);
  }
};

const sendQuotation = async (req, res, next) => {
  try {
    const quotation = await Quotation.findById(req.params.id);
    if (!quotation) {
      throw new ApiError(404, 'Quotation not found.');
    }

    if (String(quotation.provider) !== String(req.user._id)) {
      throw new ApiError(403, 'You do not have permission to send this quotation.');
    }

    if (['approved', 'rejected', 'superseded'].includes(quotation.status)) {
      throw new ApiError(409, `Cannot send a quotation with status "${quotation.status}".`);
    }

    if (quotation.status === 'sent') {
      throw new ApiError(409, 'Quotation has already been sent for customer approval.');
    }

    await Quotation.updateMany(
      { repairJob: quotation.repairJob, status: 'sent', _id: { $ne: quotation._id } },
      { $set: { status: 'superseded' } }
    );

    quotation.status = 'sent';
    quotation.sentAt = new Date();
    await quotation.save();

    const job = await RepairJob.findById(quotation.repairJob);
    if (job) {
      if (job.status !== 'completed' && job.status !== 'cancelled') {
        job.status = 'awaiting_approval';
        await job.save();
      }

      await logActivity({
        repairJob: job._id,
        actor: req.user._id,
        actorRole: 'provider',
        actorName: req.user.businessName || req.user.name,
        action: 'quotation_sent',
        description: `Quotation ${quotation.quoteNumber} ($${quotation.totalAmount.toFixed(2)}) sent to customer for approval.`,
        metadata: {
          quoteNumber: quotation.quoteNumber,
          totalAmount: quotation.totalAmount,
        },
      });

      await createNotification({
        recipient: job.customer,
        recipientEmail: job.customerInfo.email,
        type: 'quotation_sent',
        title: `Quotation Ready for Approval (${quotation.quoteNumber})`,
        message: `Please review and approve or reject quotation ${quotation.quoteNumber} ($${quotation.totalAmount.toFixed(2)}) using tracking code ${job.trackingCode}.`,
        relatedJob: job._id,
        relatedQuotation: quotation._id,
        trackingCode: job.trackingCode,
      });
    }

    res.status(200).json({
      success: true,
      message: 'Quotation sent for customer approval.',
      quotation,
    });
  } catch (err) {
    next(err);
  }
};

const processQuotationDecision = async ({
  trackingCode,
  quotationId,
  decision,
  customerEmail,
  customerComment = '',
  user = null,
}) => {
  if (user && user.role === 'provider') {
    throw new ApiError(
      403,
      'Service providers cannot approve or reject quotations.'
    );
  }

  const normalizedCode = normalizeTrackingCode(trackingCode);
  if (!isValidTrackingCode(normalizedCode)) {
    throw new ApiError(400, 'Invalid tracking code format. Expected RP-XXXX-XXXX.');
  }

  if (!['approved', 'rejected'].includes(decision)) {
    throw new ApiError(400, 'Decision must be either "approved" or "rejected".');
  }

  const job = await RepairJob.findOne({ trackingCode: normalizedCode });
  if (!job) {
    throw new ApiError(404, 'No repair job found for this tracking code.');
  }

  // Authorize customer via authenticated account OR matching customer email + tracking code
  let isAuthorizedCustomer = false;
  if (user && user.role === 'customer') {
    const matchesId = job.customer && String(job.customer) === String(user._id);
    const matchesEmail =
      job.customerInfo?.email?.toLowerCase() === user.email.toLowerCase();
    isAuthorizedCustomer = Boolean(matchesId || matchesEmail);
  } else if (customerEmail) {
    isAuthorizedCustomer =
      job.customerInfo?.email?.toLowerCase() === customerEmail.toLowerCase().trim();
  }

  if (!isAuthorizedCustomer) {
    throw new ApiError(
      403,
      'Authorization failed. Provide the matching customer email or sign in with the customer account.'
    );
  }

  let quotation;
  if (quotationId) {
    quotation = await Quotation.findById(quotationId);
    if (!quotation || String(quotation.repairJob) !== String(job._id)) {
      throw new ApiError(404, 'Quotation does not match the specified tracking code.');
    }
  } else {
    quotation = await Quotation.findOne({ repairJob: job._id, status: 'sent' }).sort({
      createdAt: -1,
    });
    if (!quotation) {
      const latestAny = await Quotation.findOne({
        repairJob: job._id,
        status: { $in: ['approved', 'rejected'] },
      }).sort({ createdAt: -1 });
      if (latestAny) {
        throw new ApiError(
          409,
          `This quotation has already been ${latestAny.status} and cannot be modified.`
        );
      }
      throw new ApiError(404, 'No pending quotation found for this tracking code.');
    }
  }

  if (quotation.status === 'approved' || quotation.status === 'rejected') {
    throw new ApiError(
      409,
      `Duplicate decision prevented: quotation ${quotation.quoteNumber} was already ${quotation.status}.`
    );
  }

  if (quotation.status !== 'sent') {
    throw new ApiError(
      400,
      `Quotation ${quotation.quoteNumber} is currently "${quotation.status}" and cannot be approved or rejected.`
    );
  }

  const decidedAt = new Date();
  quotation.status = decision;
  quotation.customerDecision = {
    decision,
    decidedAt,
    decidedBy: user ? user._id : null,
    decidedViaTrackingCode: true,
    customerComment: customerComment ? customerComment.trim() : '',
  };
  await quotation.save();

  if (job.status !== 'completed' && job.status !== 'cancelled') {
    job.status = decision === 'approved' ? 'approved' : 'diagnosing';
    await job.save();
  }

  const actorName = user?.name || job.customerInfo.name;
  await logActivity({
    repairJob: job._id,
    actor: user ? user._id : null,
    actorRole: 'customer',
    actorName,
    action: decision === 'approved' ? 'quotation_approved' : 'quotation_rejected',
    description:
      decision === 'approved'
        ? `Customer approved quotation ${quotation.quoteNumber} ($${quotation.totalAmount.toFixed(2)}) via tracking code.`
        : `Customer rejected quotation ${quotation.quoteNumber} ($${quotation.totalAmount.toFixed(2)}) via tracking code.${customerComment ? ` Reason: ${customerComment.trim()}` : ''}`,
    metadata: {
      quoteNumber: quotation.quoteNumber,
      decision,
      decidedAt,
    },
  });

  await createNotification({
    recipient: job.provider,
    type: decision === 'approved' ? 'quotation_approved' : 'quotation_rejected',
    title: `Quotation ${decision === 'approved' ? 'Approved' : 'Rejected'} (${quotation.quoteNumber})`,
    message: `${job.customerInfo.name} ${decision} quotation ${quotation.quoteNumber} ($${quotation.totalAmount.toFixed(2)}) for job ${job.trackingCode}.`,
    relatedJob: job._id,
    relatedQuotation: quotation._id,
    trackingCode: job.trackingCode,
  });

  return { quotation, job };
};

const decideQuotation = async (req, res, next) => {
  try {
    const { trackingCode, decision, customerEmail, customerComment } = req.body;
    const { quotation, job } = await processQuotationDecision({
      trackingCode,
      quotationId: req.params.id,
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
  createQuotation,
  getQuotations,
  getQuotationById,
  updateQuotation,
  sendQuotation,
  decideQuotation,
  processQuotationDecision,
};
