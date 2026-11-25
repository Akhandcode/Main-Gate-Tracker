import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from './src/config/db.js';
import { User } from './src/models/User.js';
import { GateLog } from './src/models/GateLog.js';
import { Pass } from './src/models/Pass.js';

async function seed() {
  await connectDB();
  console.log('Connected to MongoDB for seeding...');

  const adminPasswordHash = await bcrypt.hash('admin123', 10);
  const guardPasswordHash = await bcrypt.hash('guard123', 10);

  const adminUser = await User.findOneAndUpdate(
    { username: 'admin' },
    {
      name: 'Chief Security Officer',
      username: 'admin',
      passwordHash: adminPasswordHash,
      role: 'admin',
      badgeNumber: 'ADM-01',
      active: true,
    },
    { upsert: true, new: true }
  );

  const guardUser = await User.findOneAndUpdate(
    { username: 'guard1' },
    {
      name: 'Ramesh Verma',
      username: 'guard1',
      passwordHash: guardPasswordHash,
      role: 'guard',
      badgeNumber: 'GRD-104',
      active: true,
    },
    { upsert: true, new: true }
  );

  const existingPasses = await Pass.countDocuments();
  if (existingPasses === 0) {
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const nextMonth = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    await Pass.insertMany([
      {
        passCode: 'PASS-1001',
        qrToken: 'GATEPASS:PASS-1001',
        visitorName: 'Ananya Sharma',
        phone: '9876543210',
        category: 'Visitor',
        purpose: 'Admissions Interview',
        hostDepartment: 'Academic Block A',
        vehicleNumber: '',
        idNote: 'Aadhaar verified',
        passType: 'One-Time',
        validFrom: new Date(Date.now() - 60 * 60 * 1000),
        validUntil: tomorrow,
        isActive: true,
        createdBy: adminUser._id,
      },
      {
        passCode: 'PASS-2040',
        qrToken: 'GATEPASS:PASS-2040',
        visitorName: 'Vikram Logistics',
        phone: '9811223344',
        category: 'Delivery',
        purpose: 'Daily Stationery & Lab Supplies',
        hostDepartment: 'Central Store',
        vehicleNumber: 'DL-04-AB-4412',
        idNote: 'Vendor Gate Permit',
        passType: 'Recurring',
        validFrom: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        validUntil: nextMonth,
        isActive: true,
        createdBy: adminUser._id,
      },
    ]);
  }

  const existingLogs = await GateLog.countDocuments();
  if (existingLogs === 0) {
    const now = Date.now();
    await GateLog.insertMany([
      {
        visitorName: 'Suresh Kumar',
        phone: '9822334455',
        purpose: 'Electrical Maintenance',
        category: 'Contractor',
        hostDepartment: 'Facilities & Maintenance',
        vehicleNumber: 'MH-12-XY-9081',
        idNote: 'Contractor ID #C-42',
        status: 'Inside',
        entryTime: new Date(now - 75 * 60 * 1000),
        loggedInBy: guardUser._id,
      },
      {
        visitorName: 'BlueDart Courier',
        phone: '9900112233',
        purpose: 'Parcel Delivery',
        category: 'Delivery',
        hostDepartment: 'Admin Reception',
        vehicleNumber: 'UP-16-CD-2210',
        idNote: 'Company Badge',
        status: 'Inside',
        entryTime: new Date(now - 22 * 60 * 1000),
        loggedInBy: guardUser._id,
      },
      {
        visitorName: 'Meera Nair',
        phone: '9765432109',
        purpose: 'Parent Meeting',
        category: 'Visitor',
        hostDepartment: 'Dean Office',
        vehicleNumber: '',
        idNote: 'Driving License',
        status: 'Exited',
        entryTime: new Date(now - 3 * 60 * 60 * 1000),
        exitTime: new Date(now - 95 * 60 * 1000),
        loggedInBy: guardUser._id,
        loggedOutBy: guardUser._id,
      },
    ]);
  }

  console.log('Seed complete.');
  console.log('Demo Admin -> username: admin | password: admin123');
  console.log('Demo Guard -> username: guard1 | password: guard123');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
