const mongoose = require('mongoose');

const serviceItemSchema = new mongoose.Schema(
  {
    description: {
      type: String,
      required: [true, 'Service item description is required'],
      trim: true,
      maxlength: [200, 'Service description cannot exceed 200 characters'],
    },
    cost: {
      type: Number,
      required: [true, 'Service cost is required'],
      min: [0, 'Service cost cannot be negative'],
    },
  },
  { _id: false }
);

const sparePartSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Spare part name is required'],
      trim: true,
      maxlength: [150, 'Part name cannot exceed 150 characters'],
    },
    partNumber: {
      type: String,
      trim: true,
      maxlength: [80, 'Part number cannot exceed 80 characters'],
      default: '',
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [1, 'Quantity must be at least 1'],
    },
    unitCost: {
      type: Number,
      required: [true, 'Unit cost is required'],
      min: [0, 'Unit cost cannot be negative'],
    },
    totalCost: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { _id: false }
);

const quotationSchema = new mongoose.Schema(
  {
    repairJob: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RepairJob',
      required: true,
    },
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    quoteNumber: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    repairDescription: {
      type: String,
      required: [true, 'Repair description is required'],
      trim: true,
      minlength: [5, 'Repair description must be at least 5 characters'],
      maxlength: [2000, 'Repair description cannot exceed 2000 characters'],
    },
    serviceItems: {
      type: [serviceItemSchema],
      default: [],
    },
    spareParts: {
      type: [sparePartSchema],
      default: [],
    },
    subtotalServices: {
      type: Number,
      default: 0,
      min: 0,
    },
    subtotalParts: {
      type: Number,
      default: 0,
      min: 0,
    },
    taxRate: {
      type: Number,
      default: 0,
      min: [0, 'Tax rate cannot be negative'],
      max: [100, 'Tax rate cannot exceed 100%'],
    },
    taxAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    currency: {
      type: String,
      default: 'USD',
      uppercase: true,
      trim: true,
      maxlength: 10,
    },
    validUntil: {
      type: Date,
      default: null,
    },
    providerNotes: {
      type: String,
      trim: true,
      maxlength: [1000, 'Provider notes cannot exceed 1000 characters'],
      default: '',
    },
    status: {
      type: String,
      enum: ['draft', 'sent', 'approved', 'rejected', 'superseded'],
      default: 'draft',
    },
    sentAt: {
      type: Date,
      default: null,
    },
    customerDecision: {
      decision: {
        type: String,
        enum: ['approved', 'rejected'],
      },
      decidedAt: {
        type: Date,
      },
      decidedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null,
      },
      decidedViaTrackingCode: {
        type: Boolean,
        default: false,
      },
      customerComment: {
        type: String,
        trim: true,
        maxlength: [1000, 'Customer comment cannot exceed 1000 characters'],
        default: '',
      },
    },
    version: {
      type: Number,
      default: 1,
      min: 1,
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

quotationSchema.index({ repairJob: 1, createdAt: -1 });
quotationSchema.index({ provider: 1, status: 1, createdAt: -1 });

const roundCurrency = (num) => Math.round((Number(num) + Number.EPSILON) * 100) / 100;

// Automatically recalculate line totals, subtotals, tax, and grand total on validation/save
quotationSchema.pre('validate', function calculateTotals(next) {
  let servicesSum = 0;
  if (Array.isArray(this.serviceItems)) {
    servicesSum = this.serviceItems.reduce((sum, item) => sum + Number(item.cost || 0), 0);
  }

  let partsSum = 0;
  if (Array.isArray(this.spareParts)) {
    this.spareParts.forEach((part) => {
      const lineTotal = roundCurrency(Number(part.quantity || 0) * Number(part.unitCost || 0));
      part.totalCost = lineTotal;
      partsSum += lineTotal;
    });
  }

  this.subtotalServices = roundCurrency(servicesSum);
  this.subtotalParts = roundCurrency(partsSum);

  const preTax = roundCurrency(this.subtotalServices + this.subtotalParts);
  const rate = Number(this.taxRate || 0);
  this.taxAmount = roundCurrency((preTax * rate) / 100);
  this.totalAmount = roundCurrency(preTax + this.taxAmount);

  next();
});

module.exports = mongoose.model('Quotation', quotationSchema);
