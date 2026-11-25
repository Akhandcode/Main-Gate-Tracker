import mongoose from 'mongoose';

export const GATE_CATEGORIES = [
  'Visitor',
  'Delivery',
  'Contractor',
  'Student/Staff',
  'Vehicle',
];

export const GATE_STATUSES = ['Inside', 'Exited'];

const gateLogSchema = new mongoose.Schema(
  {
    visitorName: {
      type: String,
      required: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    purpose: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      enum: GATE_CATEGORIES,
      required: true,
    },
    hostDepartment: {
      type: String,
      required: true,
      trim: true,
    },
    vehicleNumber: {
      type: String,
      trim: true,
      uppercase: true,
      default: '',
    },
    idNote: {
      type: String,
      trim: true,
      default: '',
    },
    passCode: {
      type: String,
      trim: true,
      uppercase: true,
      default: '',
    },
    status: {
      type: String,
      enum: GATE_STATUSES,
      default: 'Inside',
    },
    entryTime: {
      type: Date,
      default: Date.now,
      required: true,
    },
    exitTime: {
      type: Date,
      default: null,
    },
    loggedInBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    loggedOutBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

gateLogSchema.index({ status: 1, entryTime: -1 });
gateLogSchema.index({ entryTime: -1 });
gateLogSchema.index({ phone: 1 });
gateLogSchema.index({ vehicleNumber: 1 });
gateLogSchema.index({ passCode: 1, status: 1 });

export const GateLog = mongoose.model('GateLog', gateLogSchema);
