import crypto from 'crypto';
import { Pass } from '../models/Pass.js';
import { GateLog } from '../models/GateLog.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function generateUniquePassCode() {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const suffix = crypto.randomInt(1000, 9999);
    const code = `PASS-${suffix}`;
    const exists = await Pass.exists({ passCode: code });
    if (!exists) return code;
  }
  return `PASS-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

function evaluatePassValidity(pass) {
  const now = new Date();
  if (!pass.isActive) {
    return { isValidNow: false, validationReason: 'Pass has been deactivated.' };
  }
  if (now < new Date(pass.validFrom)) {
    return { isValidNow: false, validationReason: 'Pass is not valid yet.' };
  }
  if (now > new Date(pass.validUntil)) {
    return { isValidNow: false, validationReason: 'Pass has expired.' };
  }
  if (pass.passType === 'One-Time' && pass.usedCount >= 1) {
    return { isValidNow: false, validationReason: 'One-time pass has already been used.' };
  }
  return { isValidNow: true, validationReason: 'Valid for gate entry.' };
}

export async function listPasses(req, res, next) {
  try {
    const { q, activeOnly } = req.query;
    const filter = {};

    if (activeOnly === 'true') {
      filter.isActive = true;
      filter.validUntil = { $gte: new Date() };
    }

    if (q && String(q).trim()) {
      const regex = new RegExp(escapeRegex(String(q).trim()), 'i');
      filter.$or = [
        { passCode: regex },
        { visitorName: regex },
        { phone: regex },
        { vehicleNumber: regex },
        { hostDepartment: regex },
      ];
    }

    const passes = await Pass.find(filter)
      .sort({ createdAt: -1 })
      .limit(100)
      .populate('createdBy', 'name username')
      .lean();

    res.json({ passes });
  } catch (err) {
    next(err);
  }
}

export async function lookupPass(req, res, next) {
  try {
    const rawCode = decodeURIComponent(req.params.code || '').trim();
    if (!rawCode) {
      return res.status(400).json({ message: 'Pass code is required.' });
    }

    const normalizedCode = rawCode.startsWith('GATEPASS:')
      ? rawCode.slice('GATEPASS:'.length).trim().toUpperCase()
      : rawCode.toUpperCase();

    const pass = await Pass.findOne({
      $or: [{ passCode: normalizedCode }, { qrToken: rawCode }],
    })
      .populate('createdBy', 'name username')
      .lean();

    if (!pass) {
      return res.status(404).json({ message: `No pass found for code "${normalizedCode}".` });
    }

    const activeLog = await GateLog.findOne({
      passCode: pass.passCode,
      status: 'Inside',
    })
      .populate('loggedInBy', 'name username badgeNumber')
      .lean();

    const { isValidNow, validationReason } = evaluatePassValidity(pass);

    res.json({
      pass,
      isValidNow,
      validationReason,
      activeLog,
    });
  } catch (err) {
    next(err);
  }
}

export async function createPass(req, res, next) {
  try {
    const {
      passCode,
      visitorName,
      phone,
      category = 'Visitor',
      purpose,
      hostDepartment,
      vehicleNumber = '',
      idNote = '',
      passType = 'One-Time',
      validFrom,
      validUntil,
    } = req.body;

    const fromDate = validFrom ? new Date(validFrom) : new Date();
    const untilDate = new Date(validUntil);

    if (untilDate <= fromDate) {
      return res.status(400).json({ message: 'Expiration time must be after start time.' });
    }

    const finalCode = passCode?.trim()
      ? passCode.trim().toUpperCase()
      : await generateUniquePassCode();

    const pass = await Pass.create({
      passCode: finalCode,
      qrToken: `GATEPASS:${finalCode}`,
      visitorName: visitorName.trim(),
      phone: phone.trim(),
      category,
      purpose: purpose.trim(),
      hostDepartment: hostDepartment.trim(),
      vehicleNumber: String(vehicleNumber).trim().toUpperCase(),
      idNote: String(idNote).trim(),
      passType,
      validFrom: fromDate,
      validUntil: untilDate,
      createdBy: req.user._id,
    });

    const populatedPass = await Pass.findById(pass._id)
      .populate('createdBy', 'name username')
      .lean();

    res.status(201).json({ pass: populatedPass });
  } catch (err) {
    next(err);
  }
}

export async function togglePassStatus(req, res, next) {
  try {
    const pass = await Pass.findById(req.params.id);
    if (!pass) {
      return res.status(404).json({ message: 'Pass not found.' });
    }

    pass.isActive = !pass.isActive;
    await pass.save();

    const populatedPass = await Pass.findById(pass._id)
      .populate('createdBy', 'name username')
      .lean();

    res.json({ pass: populatedPass });
  } catch (err) {
    next(err);
  }
}
