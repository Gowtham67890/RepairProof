const Notification = require('../models/Notification');
const { ApiError } = require('../middleware/errorHandler');

const getNotifications = async (req, res, next) => {
  try {
    const filter = {
      $or: [
        { recipient: req.user._id },
        { recipientEmail: req.user.email.toLowerCase() },
      ],
    };

    const [notifications, unreadCount] = await Promise.all([
      Notification.find(filter).sort({ createdAt: -1 }).limit(50),
      Notification.countDocuments({ ...filter, isRead: false }),
    ]);

    res.status(200).json({
      success: true,
      notifications,
      unreadCount,
    });
  } catch (err) {
    next(err);
  }
};

const markAsRead = async (req, res, next) => {
  try {
    const notification = await Notification.findById(req.params.id);
    if (!notification) {
      throw new ApiError(404, 'Notification not found.');
    }

    const ownsById =
      notification.recipient && String(notification.recipient) === String(req.user._id);
    const ownsByEmail =
      notification.recipientEmail &&
      notification.recipientEmail.toLowerCase() === req.user.email.toLowerCase();

    if (!ownsById && !ownsByEmail) {
      throw new ApiError(403, 'You do not have permission to update this notification.');
    }

    notification.isRead = true;
    notification.readAt = new Date();
    await notification.save();

    res.status(200).json({
      success: true,
      notification,
    });
  } catch (err) {
    next(err);
  }
};

const markAllAsRead = async (req, res, next) => {
  try {
    await Notification.updateMany(
      {
        $or: [
          { recipient: req.user._id },
          { recipientEmail: req.user.email.toLowerCase() },
        ],
        isRead: false,
      },
      { $set: { isRead: true, readAt: new Date() } }
    );

    res.status(200).json({
      success: true,
      message: 'All notifications marked as read.',
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getNotifications,
  markAsRead,
  markAllAsRead,
};
