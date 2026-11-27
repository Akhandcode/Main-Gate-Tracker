import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from '../src/config/db.js';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';
import { GateLog } from '../src/models/GateLog.js';
import { Pass } from '../src/models/Pass.js';

const TEST_MONGO_URI =
  process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/main_gate_tracker_test';

let server;
let baseUrl;
let guardCookie;
let adminCookie;

async function request(path, { method = 'GET', body, cookie } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (cookie) headers.Cookie = cookie;

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json();
  return { status: res.status, headers: res.headers, data };
}

describe('Main Gate Tracker API', () => {
  before(async () => {
    await connectDB(TEST_MONGO_URI);
    await mongoose.connection.dropDatabase();

    const adminHash = await bcrypt.hash('admin123', 10);
    const guardHash = await bcrypt.hash('guard123', 10);

    await User.create([
      {
        name: 'Test Admin',
        username: 'admin',
        passwordHash: adminHash,
        role: 'admin',
        badgeNumber: 'ADM-01',
      },
      {
        name: 'Test Guard',
        username: 'guard1',
        passwordHash: guardHash,
        role: 'guard',
        badgeNumber: 'GRD-01',
      },
    ]);

    const app = createApp();
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;
  });

  after(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('rejects unauthenticated requests to protected routes', async () => {
    const res = await request('/api/logs');
    assert.equal(res.status, 401);
  });

  it('logs in guard and admin with httpOnly cookie and checks /api/auth/me', async () => {
    const guardLogin = await request('/api/auth/login', {
      method: 'POST',
      body: { username: 'guard1', password: 'guard123' },
    });
    assert.equal(guardLogin.status, 200);
    assert.equal(guardLogin.data.user.role, 'guard');
    guardCookie = guardLogin.headers.get('set-cookie').split(';')[0];

    const adminLogin = await request('/api/auth/login', {
      method: 'POST',
      body: { username: 'admin', password: 'admin123' },
    });
    assert.equal(adminLogin.status, 200);
    assert.equal(adminLogin.data.user.role, 'admin');
    adminCookie = adminLogin.headers.get('set-cookie').split(';')[0];

    const meRes = await request('/api/auth/me', { cookie: guardCookie });
    assert.equal(meRes.status, 200);
    assert.equal(meRes.data.user.username, 'guard1');
  });

  it('registers a new guard account via /api/auth/register and rejects duplicates', async () => {
    const regRes = await request('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'New Guard',
        username: 'guard2',
        password: 'password123',
        badgeNumber: 'GRD-202',
        role: 'admin',
      },
    });
    assert.equal(regRes.status, 201);
    assert.equal(regRes.data.user.role, 'guard');
    assert.equal(regRes.data.user.username, 'guard2');

    const dupRes = await request('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Duplicate Guard',
        username: 'guard2',
        password: 'password123',
      },
    });
    assert.equal(dupRes.status, 409);
  });

  it('prevents guard from creating passes while allowing admin to create and guard to lookup', async () => {
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    const forbiddenRes = await request('/api/passes', {
      method: 'POST',
      cookie: guardCookie,
      body: {
        visitorName: 'Unauthorized Attempt',
        phone: '9999999999',
        category: 'Visitor',
        purpose: 'Test',
        hostDepartment: 'Admin',
        validUntil: tomorrow,
      },
    });
    assert.equal(forbiddenRes.status, 403);

    const createPassRes = await request('/api/passes', {
      method: 'POST',
      cookie: adminCookie,
      body: {
        passCode: 'PASS-9001',
        visitorName: 'Kiran Patel',
        phone: '9876501234',
        category: 'Visitor',
        purpose: 'Vendor Demo',
        hostDepartment: 'IT Dept',
        vehicleNumber: 'KA-01-MM-7777',
        passType: 'One-Time',
        validUntil: tomorrow,
      },
    });
    assert.equal(createPassRes.status, 201);
    assert.equal(createPassRes.data.pass.qrToken, 'GATEPASS:PASS-9001');

    const lookupRes = await request('/api/passes/GATEPASS%3APASS-9001', {
      cookie: guardCookie,
    });
    assert.equal(lookupRes.status, 200);
    assert.equal(lookupRes.data.isValidNow, true);
    assert.equal(lookupRes.data.pass.visitorName, 'Kiran Patel');
  });

  it('logs gate entry, lists inside logs, updates stats, and marks exit', async () => {
    const entryRes = await request('/api/logs', {
      method: 'POST',
      cookie: guardCookie,
      body: {
        visitorName: 'Kiran Patel',
        phone: '9876501234',
        category: 'Visitor',
        purpose: 'Vendor Demo',
        hostDepartment: 'IT Dept',
        vehicleNumber: 'ka-01-mm-7777',
        passCode: 'PASS-9001',
      },
    });
    assert.equal(entryRes.status, 201);
    assert.equal(entryRes.data.log.status, 'Inside');
    assert.equal(entryRes.data.log.vehicleNumber, 'KA-01-MM-7777');
    const logId = entryRes.data.log._id;

    // Lookup pass while visitor is inside should include activeLog
    const activePassLookup = await request('/api/passes/PASS-9001', { cookie: guardCookie });
    assert.equal(activePassLookup.status, 200);
    assert.equal(activePassLookup.data.activeLog._id, logId);

    // Search by vehicle number
    const searchRes = await request('/api/logs?status=Inside&q=KA-01-MM', {
      cookie: guardCookie,
    });
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.data.logs.length, 1);

    // Stats check
    const statsBefore = await request('/api/logs/stats', { cookie: guardCookie });
    assert.equal(statsBefore.data.stats.currentlyInside, 1);
    assert.equal(statsBefore.data.stats.totalEntriesToday, 1);
    assert.equal(statsBefore.data.stats.exitedToday, 0);

    // Mark exit
    const exitRes = await request(`/api/logs/${logId}/exit`, {
      method: 'PATCH',
      cookie: guardCookie,
    });
    assert.equal(exitRes.status, 200);
    assert.equal(exitRes.data.log.status, 'Exited');
    assert.ok(exitRes.data.log.exitTime);

    // Stats after exit
    const statsAfter = await request('/api/logs/stats', { cookie: guardCookie });
    assert.equal(statsAfter.data.stats.currentlyInside, 0);
    assert.equal(statsAfter.data.stats.exitedToday, 1);

    // One-time pass should no longer be valid
    const usedPassLookup = await request('/api/passes/PASS-9001', { cookie: guardCookie });
    assert.equal(usedPassLookup.data.isValidNow, false);
  });
});
