import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';
import { User, Role } from '../models/User';
import { BorrowerProfile, EmploymentStatus } from '../models/BorrowerProfile';
import { LoanApplication, LoanStatus } from '../models/LoanApplication';

dotenv.config();

const seedStaff = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/loan-management');
    console.log('Connected to DB for seeding');

    const rolesToSeed = [Role.ADMIN, Role.SALES, Role.SANCTION, Role.DISBURSEMENT, Role.COLLECTION];
    
    for (const role of rolesToSeed) {
      const email = `${role.toLowerCase()}@bank.com`;
      const existing = await User.findOne({ email });

      if (!existing) {
        const passwordHash = await bcrypt.hash('password123', 10);
        await User.create({ email, passwordHash, role });
        console.log(`Created user: ${email} with role: ${role}`);
      } else {
        console.log(`User ${email} already exists.`);
      }
    }

    // Generate Demo Borrower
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
    
    // Generate DISBURSED Loan
    await LoanApplication.create({ 
      borrowerId: profile._id, 
      amount: 150000, 
      tenureDays: 180, 
      interestRate: 12, 
      totalPayable: 158876.71, 
      status: LoanStatus.DISBURSED 
    });

    console.log('Seeding completed');
    process.exit(0);
  } catch (error) {
    console.error('Error during seeding:', error);
    process.exit(1);
  }
};

seedStaff();
