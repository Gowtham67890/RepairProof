const ActivityLog = require('../models/ActivityLog');

const logActivity = async ({
  repairJob,
  actor = null,
  actorRole,
  actorName,
  action,
  description,
  metadata = {},
}) => {
  return ActivityLog.create({
    repairJob,
    actor,
    actorRole,
    actorName,
    action,
    description,
    metadata,
  });
};

module.exports = { logActivity };
