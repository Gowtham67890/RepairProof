const Notification = require('../models/Notification');
const User = require('../models/User');

const createNotification = async ({
  recipient = null,
  recipientEmail = '',
  type,
  title,
  message,
  relatedJob = null,
  relatedQuotation = null,
  trackingCode = '',
}) => {
  let resolvedRecipient = recipient;
  const normalizedEmail = recipientEmail ? recipientEmail.toLowerCase().trim() : '';

  if (!resolvedRecipient && normalizedEmail) {
    const matchedUser = await User.findOne({ email: normalizedEmail }).select('_id');
    if (matchedUser) {
      resolvedRecipient = matchedUser._id;
    }
  }

  return Notification.create({
    recipient: resolvedRecipient,
    recipientEmail: normalizedEmail,
    type,
    title,
    message,
    relatedJob,
    relatedQuotation,
    trackingCode,
  });
};

module.exports = { createNotification };
