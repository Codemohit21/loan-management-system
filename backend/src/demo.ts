import { MongoMemoryReplSet } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import app from './app';
import { User, Role } from './models/User';
import { BorrowerProfile, EmploymentStatus } from './models/BorrowerProfile';
import { LoanApplication, LoanStatus } from './models/LoanApplication';
import dotenv from 'dotenv';

dotenv.config();

let replSet: MongoMemoryReplSet;

const startDemoServer = async () => {
  try {
    console.log('Starting In-Memory MongoDB ReplSet for zero-configuration demo...');
    replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
    const uri = replSet.getUri();
    
    await mongoose.connect(uri);
    console.log(`Connected to memory DB at: ${uri}`);

    // Seed Data
    const rolesToSeed = [Role.ADMIN, Role.SALES, Role.SANCTION, Role.DISBURSEMENT, Role.COLLECTION];
    
    for (const role of rolesToSeed) {
      const email = `${role.toLowerCase()}@bank.com`;
      const passwordHash = await bcrypt.hash('password123', 10);
      await User.create({ email, passwordHash, role });
      console.log(`Seeded Staff: ${email}`);
    }

    const borrowerHash = await bcrypt.hash('password123', 10);
    const borrower = await User.create({ email: 'borrower@example.com', passwordHash: borrowerHash, role: Role.BORROWER });
    const profile = await BorrowerProfile.create({ 
      userId: borrower._id, 
      fullName: 'Demo User', 
      dob: new Date('1990-01-01'), 
      monthlySalary: 55000, 
      panNumber: 'ABCDE1234F', 
      employmentStatus: EmploymentStatus.EMPLOYED, 
      salarySlipUrl: '/demo.pdf' 
    });
    
    await LoanApplication.create({ 
      borrowerId: profile._id, 
      amount: 150000, 
      tenureDays: 180, 
      interestRate: 12, 
      totalPayable: 158876.71, 
      status: LoanStatus.DISBURSED 
    });
    console.log('Seeded Borrower: borrower@example.com');

    // Start Server
    const PORT = process.env.PORT || 5000;
    app.listen(PORT, () => {
      console.log(`===============================================`);
      console.log(`🚀 DEMO SERVER RUNNING ON PORT ${PORT}`);
      console.log(`Login with 'admin@bank.com' or 'borrower@example.com'`);
      console.log(`Password: password123`);
      console.log(`===============================================`);
    });

  } catch (error) {
    console.error('Failed to start demo server:', error);
  }
};

startDemoServer();
