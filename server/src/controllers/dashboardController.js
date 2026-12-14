const RepairJob = require('../models/RepairJob');
const Quotation = require('../models/Quotation');
const ActivityLog = require('../models/ActivityLog');
const Notification = require('../models/Notification');

const getDashboardStats = async (req, res, next) => {
  try {
    const isProvider = req.user.role === 'provider';

    const jobMatch = isProvider
      ? { provider: req.user._id }
      : {
          $or: [
            { customer: req.user._id },
            { 'customerInfo.email': req.user.email.toLowerCase() },
          ],
        };

    const userJobs = await RepairJob.find(jobMatch)
      .populate('provider', 'name businessName')
      .sort({ createdAt: -1 });

    const jobIds = userJobs.map((j) => j._id);

    const totalJobs = userJobs.length;
    const completedJobs = userJobs.filter((j) => j.status === 'completed').length;
    const pendingJobs = userJobs.filter(
      (j) => j.status !== 'completed' && j.status !== 'cancelled'
    ).length;

    const quotationFilter = isProvider
      ? { provider: req.user._id }
      : { repairJob: { $in: jobIds }, status: { $ne: 'draft' } };

    const quotations = await Quotation.find(quotationFilter)
      .populate('repairJob', 'trackingCode equipment customerInfo status')
      .sort({ createdAt: -1 });

    const pendingQuotations = quotations.filter((q) => q.status === 'sent').length;
    const draftQuotations = isProvider
      ? quotations.filter((q) => q.status === 'draft').length
      : 0;
    const approvedQuotations = quotations.filter((q) => q.status === 'approved').length;
    const rejectedQuotations = quotations.filter((q) => q.status === 'rejected').length;

    const approvedValue = quotations
      .filter((q) => q.status === 'approved')
      .reduce((sum, q) => sum + Number(q.totalAmount || 0), 0);

    const recentActivities = jobIds.length
      ? await ActivityLog.find({ repairJob: { $in: jobIds } })
          .populate('repairJob', 'trackingCode equipment')
          .sort({ createdAt: -1 })
          .limit(10)
      : [];

    const unreadNotifications = await Notification.countDocuments({
      $or: [
        { recipient: req.user._id },
        { recipientEmail: req.user.email.toLowerCase() },
      ],
      isRead: false,
    });

    res.status(200).json({
      success: true,
      stats: {
        totalJobs,
        pendingJobs,
        completedJobs,
        pendingQuotations,
        draftQuotations,
        approvedQuotations,
        rejectedQuotations,
        approvedValue: Math.round((approvedValue + Number.EPSILON) * 100) / 100,
        unreadNotifications,
      },
      recentJobs: userJobs.slice(0, 6),
      pendingActionQuotations: quotations.filter((q) => q.status === 'sent').slice(0, 5),
      recentActivities,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { getDashboardStats };
