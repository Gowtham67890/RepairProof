const RepairJob = require('../models/RepairJob');
const Quotation = require('../models/Quotation');
const ActivityLog = require('../models/ActivityLog');
const User = require('../models/User');
const { ApiError } = require('../middleware/errorHandler');
const { generateUniqueTrackingCode } = require('../utils/trackingCode');
const { logActivity } = require('../utils/activityLogger');
const { createNotification } = require('../utils/notificationService');

const canAccessJob = (job, user) => {
  if (!user) return false;
  if (user.role === 'provider') {
    return String(job.provider?._id || job.provider) === String(user._id);
  }
  if (user.role === 'customer') {
    const matchesCustomerId =
      job.customer && String(job.customer?._id || job.customer) === String(user._id);
    const matchesEmail =
      job.customerInfo?.email?.toLowerCase() === user.email.toLowerCase();
    return Boolean(matchesCustomerId || matchesEmail);
  }
  return false;
};

const createJob = async (req, res, next) => {
  try {
    const {
      customerInfo,
      equipment,
      reportedProblem,
      diagnosticNotes,
      priority,
      estimatedCompletionDate,
    } = req.body;

    const customerEmail = customerInfo.email.toLowerCase().trim();
    const matchedCustomer = await User.findOne({
      email: customerEmail,
      role: 'customer',
    }).select('_id');

    const trackingCode = await generateUniqueTrackingCode(RepairJob);

    const job = await RepairJob.create({
      trackingCode,
      provider: req.user._id,
      customer: matchedCustomer ? matchedCustomer._id : null,
      customerInfo: {
        name: customerInfo.name.trim(),
        email: customerEmail,
        phone: customerInfo.phone.trim(),
      },
      equipment: {
        type: equipment.type.trim(),
        brand: equipment.brand.trim(),
        model: equipment.model.trim(),
        serialNumber: equipment.serialNumber?.trim() || '',
        accessoriesIncluded: equipment.accessoriesIncluded?.trim() || '',
      },
      reportedProblem: reportedProblem.trim(),
      diagnosticNotes: diagnosticNotes?.trim() || '',
      priority: priority || 'medium',
      status: 'received',
      estimatedCompletionDate: estimatedCompletionDate || null,
    });

    await logActivity({
      repairJob: job._id,
      actor: req.user._id,
      actorRole: 'provider',
      actorName: req.user.businessName || req.user.name,
      action: 'job_created',
      description: `Repair job ${job.trackingCode} created for ${job.equipment.brand} ${job.equipment.model}.`,
      metadata: {
        trackingCode: job.trackingCode,
        priority: job.priority,
        status: job.status,
      },
    });

    await createNotification({
      recipient: matchedCustomer ? matchedCustomer._id : null,
      recipientEmail: customerEmail,
      type: 'job_created',
      title: `New Repair Job Logged (${job.trackingCode})`,
      message: `${req.user.businessName || req.user.name} logged a repair job for your ${job.equipment.brand} ${job.equipment.model}. Use tracking code ${job.trackingCode} to follow progress.`,
      relatedJob: job._id,
      trackingCode: job.trackingCode,
    });

    const populated = await RepairJob.findById(job._id)
      .populate('provider', 'name businessName email phone')
      .populate('customer', 'name email phone');

    res.status(201).json({
      success: true,
      message: 'Repair job created successfully.',
      job: populated,
    });
  } catch (err) {
    next(err);
  }
};

const getJobs = async (req, res, next) => {
  try {
    const { status, priority, search, page = 1, limit = 20 } = req.query;
    const filter = {};

    if (req.user.role === 'provider') {
      filter.provider = req.user._id;
    } else {
      filter.$or = [
        { customer: req.user._id },
        { 'customerInfo.email': req.user.email.toLowerCase() },
      ];
    }

    if (status && status !== 'all') {
      filter.status = status;
    }
    if (priority && priority !== 'all') {
      filter.priority = priority;
    }
    if (search && search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      const searchCond = {
        $or: [
          { trackingCode: regex },
          { 'customerInfo.name': regex },
          { 'equipment.type': regex },
          { 'equipment.brand': regex },
          { 'equipment.model': regex },
          { reportedProblem: regex },
        ],
      };
      if (filter.$or) {
        filter.$and = [{ $or: filter.$or }, searchCond];
        delete filter.$or;
      } else {
        Object.assign(filter, searchCond);
      }
    }

    const pageNum = Math.max(Number(page) || 1, 1);
    const limitNum = Math.min(Math.max(Number(limit) || 20, 1), 100);
    const skip = (pageNum - 1) * limitNum;

    const [jobs, total] = await Promise.all([
      RepairJob.find(filter)
        .populate('provider', 'name businessName email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      RepairJob.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      jobs,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(total / limitNum) || 1,
      },
    });
  } catch (err) {
    next(err);
  }
};

const getJobById = async (req, res, next) => {
  try {
    const job = await RepairJob.findById(req.params.id)
      .populate('provider', 'name businessName email phone address')
      .populate('customer', 'name email phone');

    if (!job) {
      throw new ApiError(404, 'Repair job not found.');
    }

    if (!canAccessJob(job, req.user)) {
      throw new ApiError(403, 'You do not have permission to view this repair job.');
    }

    const quotationFilter = { repairJob: job._id };
    if (req.user.role === 'customer') {
      quotationFilter.status = { $ne: 'draft' };
    }

    const [quotations, activities] = await Promise.all([
      Quotation.find(quotationFilter).sort({ createdAt: -1 }),
      ActivityLog.find({ repairJob: job._id }).sort({ createdAt: -1 }),
    ]);

    res.status(200).json({
      success: true,
      job,
      quotations,
      activities,
    });
  } catch (err) {
    next(err);
  }
};

const updateJob = async (req, res, next) => {
  try {
    const job = await RepairJob.findById(req.params.id);
    if (!job) {
      throw new ApiError(404, 'Repair job not found.');
    }

    if (!canAccessJob(job, req.user)) {
      throw new ApiError(403, 'You do not have permission to modify this repair job.');
    }

    const {
      customerInfo,
      equipment,
      reportedProblem,
      diagnosticNotes,
      priority,
      estimatedCompletionDate,
    } = req.body;

    if (customerInfo) {
      if (customerInfo.name) job.customerInfo.name = customerInfo.name.trim();
      if (customerInfo.phone) job.customerInfo.phone = customerInfo.phone.trim();
      if (customerInfo.email) {
        const nextEmail = customerInfo.email.toLowerCase().trim();
        job.customerInfo.email = nextEmail;
        const matched = await User.findOne({ email: nextEmail, role: 'customer' }).select('_id');
        job.customer = matched ? matched._id : null;
      }
    }

    if (equipment) {
      if (equipment.type) job.equipment.type = equipment.type.trim();
      if (equipment.brand) job.equipment.brand = equipment.brand.trim();
      if (equipment.model) job.equipment.model = equipment.model.trim();
      if (equipment.serialNumber !== undefined) {
        job.equipment.serialNumber = equipment.serialNumber.trim();
      }
      if (equipment.accessoriesIncluded !== undefined) {
        job.equipment.accessoriesIncluded = equipment.accessoriesIncluded.trim();
      }
    }

    if (reportedProblem !== undefined) job.reportedProblem = reportedProblem.trim();
    if (diagnosticNotes !== undefined) job.diagnosticNotes = diagnosticNotes.trim();
    if (priority !== undefined) job.priority = priority;
    if (estimatedCompletionDate !== undefined) {
      job.estimatedCompletionDate = estimatedCompletionDate || null;
    }

    await job.save();

    await logActivity({
      repairJob: job._id,
      actor: req.user._id,
      actorRole: 'provider',
      actorName: req.user.businessName || req.user.name,
      action: 'job_updated',
      description: `Repair job details updated for ${job.trackingCode}.`,
      metadata: { priority: job.priority },
    });

    res.status(200).json({
      success: true,
      message: 'Repair job updated successfully.',
      job,
    });
  } catch (err) {
    next(err);
  }
};

const updateJobStatus = async (req, res, next) => {
  try {
    const { status, note } = req.body;
    const job = await RepairJob.findById(req.params.id);

    if (!job) {
      throw new ApiError(404, 'Repair job not found.');
    }

    if (!canAccessJob(job, req.user)) {
      throw new ApiError(403, 'You do not have permission to update this repair job.');
    }

    const previousStatus = job.status;
    job.status = status;
    if (status === 'completed' && !job.completedAt) {
      job.completedAt = new Date();
    } else if (status !== 'completed') {
      job.completedAt = null;
    }

    await job.save();

    const formattedStatus = status.replace(/_/g, ' ');
    await logActivity({
      repairJob: job._id,
      actor: req.user._id,
      actorRole: 'provider',
      actorName: req.user.businessName || req.user.name,
      action: 'status_updated',
      description: note
        ? `Status updated from "${previousStatus.replace(/_/g, ' ')}" to "${formattedStatus}": ${note}`
        : `Status updated from "${previousStatus.replace(/_/g, ' ')}" to "${formattedStatus}".`,
      metadata: {
        previousStatus,
        newStatus: status,
      },
    });

    await createNotification({
      recipient: job.customer,
      recipientEmail: job.customerInfo.email,
      type: 'status_updated',
      title: `Repair Status Updated (${job.trackingCode})`,
      message: `Your ${job.equipment.brand} ${job.equipment.model} repair status is now "${formattedStatus}".`,
      relatedJob: job._id,
      trackingCode: job.trackingCode,
    });

    res.status(200).json({
      success: true,
      message: 'Job status updated successfully.',
      job,
    });
  } catch (err) {
    next(err);
  }
};

const getJobHistory = async (req, res, next) => {
  try {
    const job = await RepairJob.findById(req.params.id);
    if (!job) {
      throw new ApiError(404, 'Repair job not found.');
    }

    if (!canAccessJob(job, req.user)) {
      throw new ApiError(403, 'You do not have permission to view this job history.');
    }

    const activities = await ActivityLog.find({ repairJob: job._id }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      activities,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createJob,
  getJobs,
  getJobById,
  updateJob,
  updateJobStatus,
  getJobHistory,
  canAccessJob,
};
