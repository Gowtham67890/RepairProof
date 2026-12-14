const mongoose = require('mongoose');

const ACTIVITY_ACTIONS = [
  'job_created',
  'job_updated',
  'status_updated',
  'quotation_created',
  'quotation_updated',
  'quotation_sent',
  'quotation_approved',
  'quotation_rejected',
];

const activityLogSchema = new mongoose.Schema(
  {
    repairJob: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RepairJob',
      required: true,
    },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    actorRole: {
      type: String,
      enum: ['provider', 'customer', 'system'],
      required: true,
    },
    actorName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    action: {
      type: String,
      enum: ACTIVITY_ACTIONS,
      required: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret.__v;
        return ret;
      },
    },
  }
);

activityLogSchema.index({ repairJob: 1, createdAt: -1 });
activityLogSchema.index({ actor: 1, createdAt: -1 });

module.exports = mongoose.model('ActivityLog', activityLogSchema);
module.exports.ACTIVITY_ACTIONS = ACTIVITY_ACTIONS;
