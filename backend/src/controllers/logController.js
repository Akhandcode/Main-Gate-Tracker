import { GateLog, GATE_CATEGORIES } from '../models/GateLog.js';
import { Pass } from '../models/Pass.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function getTodayBounds() {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date();
  end.setHours(23, 59, 59, 999);
  return { start, end };
}

export async function listLogs(req, res, next) {
  try {
    const { status, category, from, to, q, limit = '150' } = req.query;
    const filter = {};

    if (status && status !== 'All') {
      if (!['Inside', 'Exited'].includes(status)) {
        return res.status(400).json({ message: 'Invalid status filter.' });
      }
      filter.status = status;
    }

    if (category && category !== 'All') {
      if (!GATE_CATEGORIES.includes(category)) {
        return res.status(400).json({ message: 'Invalid category filter.' });
      }
      filter.category = category;
    }

    if (from || to) {
      filter.entryTime = {};
      if (from) {
        const fromDate = new Date(from);
        if (Number.isNaN(fromDate.getTime())) {
          return res.status(400).json({ message: 'Invalid "from" date.' });
        }
        filter.entryTime.$gte = fromDate;
      }
      if (to) {
        const toDate = new Date(to);
        if (Number.isNaN(toDate.getTime())) {
          return res.status(400).json({ message: 'Invalid "to" date.' });
        }
        // Include the entire end day when a YYYY-MM-DD date string is passed
        if (/^\d{4}-\d{2}-\d{2}$/.test(String(to))) {
          toDate.setHours(23, 59, 59, 999);
        }
        filter.entryTime.$lte = toDate;
      }
    }

    if (q && String(q).trim()) {
      const regex = new RegExp(escapeRegex(String(q).trim()), 'i');
      filter.$or = [
        { visitorName: regex },
        { phone: regex },
        { vehicleNumber: regex },
        { hostDepartment: regex },
        { passCode: regex },
      ];
    }

    const parsedLimit = Math.min(Math.max(parseInt(limit, 10) || 150, 1), 500);

    const logs = await GateLog.find(filter)
      .sort({ entryTime: -1 })
      .limit(parsedLimit)
      .populate('loggedInBy', 'name username badgeNumber')
      .populate('loggedOutBy', 'name username badgeNumber')
      .lean();

    res.json({ logs });
  } catch (err) {
    next(err);
  }
}

export async function getStats(req, res, next) {
  try {
    const { start, end } = getTodayBounds();

    const [totalEntriesToday, currentlyInside, exitedToday] = await Promise.all([
      GateLog.countDocuments({ entryTime: { $gte: start, $lte: end } }),
      GateLog.countDocuments({ status: 'Inside' }),
      GateLog.countDocuments({ status: 'Exited', exitTime: { $gte: start, $lte: end } }),
    ]);

    res.json({
      stats: {
        totalEntriesToday,
        currentlyInside,
        exitedToday,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function createLog(req, res, next) {
  try {
    const {
      visitorName,
      phone,
      purpose,
      category,
      hostDepartment,
      vehicleNumber = '',
      idNote = '',
      passCode = '',
    } = req.body;

    const normalizedPassCode = String(passCode).trim().toUpperCase();
    let linkedPass = null;

    if (normalizedPassCode) {
      linkedPass = await Pass.findOne({ passCode: normalizedPassCode });
      if (!linkedPass) {
        return res.status(404).json({ message: `Pass ${normalizedPassCode} was not found.` });
      }
      if (!linkedPass.isActive) {
        return res.status(400).json({ message: `Pass ${normalizedPassCode} is inactive or revoked.` });
      }
      const now = new Date();
      if (now < linkedPass.validFrom || now > linkedPass.validUntil) {
        return res.status(400).json({ message: `Pass ${normalizedPassCode} is outside its validity window.` });
      }
      if (linkedPass.passType === 'One-Time' && linkedPass.usedCount >= 1) {
        return res.status(400).json({ message: `One-time pass ${normalizedPassCode} has already been used.` });
      }

      const alreadyInside = await GateLog.findOne({
        passCode: normalizedPassCode,
        status: 'Inside',
      }).lean();

      if (alreadyInside) {
        return res.status(409).json({
          message: `Pass ${normalizedPassCode} is currently checked in inside the premises.`,
        });
      }
    }

    const log = await GateLog.create({
      visitorName: visitorName.trim(),
      phone: phone.trim(),
      purpose: purpose.trim(),
      category,
      hostDepartment: hostDepartment.trim(),
      vehicleNumber: String(vehicleNumber).trim().toUpperCase(),
      idNote: String(idNote).trim(),
      passCode: normalizedPassCode,
      status: 'Inside',
      entryTime: new Date(),
      loggedInBy: req.user._id,
    });

    if (linkedPass) {
      linkedPass.usedCount += 1;
      linkedPass.lastUsedAt = new Date();
      await linkedPass.save();
    }

    const populatedLog = await GateLog.findById(log._id)
      .populate('loggedInBy', 'name username badgeNumber')
      .populate('loggedOutBy', 'name username badgeNumber')
      .lean();

    res.status(201).json({ log: populatedLog });
  } catch (err) {
    next(err);
  }
}

export async function markExit(req, res, next) {
  try {
    const log = await GateLog.findById(req.params.id);
    if (!log) {
      return res.status(404).json({ message: 'Gate log entry not found.' });
    }

    if (log.status === 'Exited') {
      return res.status(409).json({ message: 'This visitor has already been marked as exited.' });
    }

    log.status = 'Exited';
    log.exitTime = new Date();
    log.loggedOutBy = req.user._id;
    await log.save();

    const populatedLog = await GateLog.findById(log._id)
      .populate('loggedInBy', 'name username badgeNumber')
      .populate('loggedOutBy', 'name username badgeNumber')
      .lean();

    res.json({ log: populatedLog });
  } catch (err) {
    next(err);
  }
}
