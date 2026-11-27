import mongoose from 'mongoose';
import { GATE_CATEGORIES } from '../models/GateLog.js';
import { PASS_TYPES } from '../models/Pass.js';

function isBlank(value) {
  return typeof value !== 'string' || value.trim().length === 0;
}

export function validateLogin(req, res, next) {
  const { username, password } = req.body || {};
  if (isBlank(username) || isBlank(password)) {
    return res.status(400).json({ message: 'Username and password are required.' });
  }
  next();
}

export function validateRegister(req, res, next) {
  const { name, username, password } = req.body || {};
  const errors = [];

  if (isBlank(name)) errors.push('Full name is required.');
  if (isBlank(username) || username.trim().length < 3) {
    errors.push('Username must be at least 3 characters.');
  }
  if (typeof password !== 'string' || password.length < 6) {
    errors.push('Password must be at least 6 characters.');
  }

  if (errors.length > 0) {
    return res.status(400).json({ message: errors[0], errors });
  }
  next();
}

export function validateCreateLog(req, res, next) {
  const { visitorName, phone, purpose, category, hostDepartment } = req.body || {};
  const errors = [];

  if (isBlank(visitorName)) errors.push('Visitor or driver name is required.');
  if (isBlank(phone) || phone.trim().length < 6) errors.push('A valid phone number is required.');
  if (isBlank(purpose)) errors.push('Purpose of visit is required.');
  if (!GATE_CATEGORIES.includes(category)) {
    errors.push(`Category must be one of: ${GATE_CATEGORIES.join(', ')}.`);
  }
  if (isBlank(hostDepartment)) errors.push('Host or department is required.');

  if (errors.length > 0) {
    return res.status(400).json({ message: errors[0], errors });
  }
  next();
}

export function validateCreatePass(req, res, next) {
  const { visitorName, phone, category, purpose, hostDepartment, passType, validUntil } =
    req.body || {};
  const errors = [];

  if (isBlank(visitorName)) errors.push('Visitor name is required.');
  if (isBlank(phone) || phone.trim().length < 6) errors.push('A valid phone number is required.');
  if (category && !GATE_CATEGORIES.includes(category)) {
    errors.push(`Category must be one of: ${GATE_CATEGORIES.join(', ')}.`);
  }
  if (isBlank(purpose)) errors.push('Purpose is required.');
  if (isBlank(hostDepartment)) errors.push('Host or department is required.');
  if (passType && !PASS_TYPES.includes(passType)) {
    errors.push(`Pass type must be one of: ${PASS_TYPES.join(', ')}.`);
  }
  if (!validUntil || Number.isNaN(Date.parse(validUntil))) {
    errors.push('A valid expiration date/time is required.');
  }

  if (errors.length > 0) {
    return res.status(400).json({ message: errors[0], errors });
  }
  next();
}

export function validateObjectId(paramName = 'id') {
  return (req, res, next) => {
    if (!mongoose.Types.ObjectId.isValid(req.params[paramName])) {
      return res.status(400).json({ message: `Invalid ${paramName} parameter.` });
    }
    next();
  };
}
