const mongoose = require('mongoose');

const JOB_STATUSES = [
  'received',
  'diagnosing',
  'awaiting_approval',
  'approved',
  'in_repair',
  'testing',
  'completed',
  'cancelled',
];

const JOB_PRIORITIES = ['low', 'medium', 'high', 'urgent'];

const repairJobSchema = new mongoose.Schema(
  {
    trackingCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      match: [/^RP-[A-Z0-9]{4}-[A-Z0-9]{4}$/, 'Invalid tracking code format'],
    },
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    customerInfo: {
      name: {
        type: String,
        required: [true, 'Customer name is required'],
        trim: true,
        maxlength: [80, 'Customer name cannot exceed 80 characters'],
      },
      email: {
        type: String,
        required: [true, 'Customer email is required'],
        lowercase: true,
        trim: true,
        match: [/^\S+@\S+\.\S+$/, 'Please provide a valid customer email'],
      },
      phone: {
        type: String,
        required: [true, 'Customer phone is required'],
        trim: true,
        maxlength: [30, 'Phone number cannot exceed 30 characters'],
      },
    },
    equipment: {
      type: {
        type: String,
        required: [true, 'Equipment type is required'],
        trim: true,
        maxlength: [80, 'Equipment type cannot exceed 80 characters'],
      },
      brand: {
        type: String,
        required: [true, 'Brand is required'],
        trim: true,
        maxlength: [80, 'Brand cannot exceed 80 characters'],
      },
      model: {
        type: String,
        required: [true, 'Model is required'],
        trim: true,
        maxlength: [100, 'Model cannot exceed 100 characters'],
      },
      serialNumber: {
        type: String,
        trim: true,
        maxlength: [100, 'Serial number cannot exceed 100 characters'],
        default: '',
      },
      accessoriesIncluded: {
        type: String,
        trim: true,
        maxlength: [250, 'Accessories description cannot exceed 250 characters'],
        default: '',
      },
    },
    reportedProblem: {
      type: String,
      required: [true, 'Reported problem description is required'],
      trim: true,
      minlength: [5, 'Problem description must be at least 5 characters'],
      maxlength: [2000, 'Problem description cannot exceed 2000 characters'],
    },
    diagnosticNotes: {
      type: String,
      trim: true,
      maxlength: [2000, 'Diagnostic notes cannot exceed 2000 characters'],
      default: '',
    },
    priority: {
      type: String,
      enum: JOB_PRIORITIES,
      default: 'medium',
    },
    status: {
      type: String,
      enum: JOB_STATUSES,
      default: 'received',
    },
    estimatedCompletionDate: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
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

repairJobSchema.index({ provider: 1, createdAt: -1 });
repairJobSchema.index({ customer: 1, createdAt: -1 });
repairJobSchema.index({ 'customerInfo.email': 1, createdAt: -1 });
repairJobSchema.index({ status: 1 });

module.exports = mongoose.model('RepairJob', repairJobSchema);
module.exports.JOB_STATUSES = JOB_STATUSES;
module.exports.JOB_PRIORITIES = JOB_PRIORITIES;
