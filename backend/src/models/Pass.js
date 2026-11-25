import mongoose from 'mongoose';
import { GATE_CATEGORIES } from './GateLog.js';

export const PASS_TYPES = ['One-Time', 'Recurring'];

const passSchema = new mongoose.Schema(
  {
    passCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    qrToken: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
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
    category: {
      type: String,
      enum: GATE_CATEGORIES,
      default: 'Visitor',
    },
    purpose: {
      type: String,
      required: true,
      trim: true,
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
    passType: {
      type: String,
      enum: PASS_TYPES,
      default: 'One-Time',
    },
    validFrom: {
      type: Date,
      default: Date.now,
    },
    validUntil: {
      type: Date,
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    usedCount: {
      type: Number,
      default: 0,
    },
    lastUsedAt: {
      type: Date,
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

passSchema.index({ phone: 1 });
passSchema.index({ isActive: 1, validUntil: 1 });

export const Pass = mongoose.model('Pass', passSchema);
