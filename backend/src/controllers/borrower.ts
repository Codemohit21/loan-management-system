import { Request, Response } from 'express';
import { BorrowerProfile } from '../models/BorrowerProfile';
import { LoanApplication, LoanStatus } from '../models/LoanApplication';
import { runBREChecks } from '../services/bre';
import { calculateTotalPayable } from '../utils/interest';

export const updateProfile = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { fullName, dob, monthlySalary, panNumber, employmentStatus } = req.body;

    // Run BRE Context checks FIRST (Step 1)
    const breResult = runBREChecks({
      dob: new Date(dob),
      monthlySalary,
      panNumber,
      employmentStatus,
    });

    if (!breResult.passed) {
      res.status(400).json({
        message: 'Profile rejected by Business Rule Engine. You are not eligible.',
        reasons: breResult.reasons,
      });
      return;
    }

    let profile = await BorrowerProfile.findOne({ userId });
    
    if (profile) {
      profile.fullName = fullName;
      profile.dob = new Date(dob);
      profile.monthlySalary = monthlySalary;
      profile.panNumber = panNumber;
      profile.employmentStatus = employmentStatus;
      await profile.save();
    } else {
      profile = new BorrowerProfile({
        userId,
        fullName,
        dob: new Date(dob),
        monthlySalary,
        panNumber,
        employmentStatus,
      });
      await profile.save();
    }

    res.status(200).json({ message: 'Profile updated successfully', profile });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: (error as Error).message });
  }
};

export const uploadSalarySlip = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    if (!req.file) {
      res.status(400).json({ message: 'No file uploaded' });
      return;
    }

    const profile = await BorrowerProfile.findOne({ userId });
    if (!profile) {
      res.status(404).json({ message: 'Profile not found. Complete profile first.' });
      return;
    }

    profile.salarySlipUrl = `/uploads/${req.file.filename}`;
    await profile.save();

    res.status(200).json({ message: 'File uploaded successfully', url: profile.salarySlipUrl });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: (error as Error).message });
  }
};

export const applyForLoan = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { amount, tenureDays } = req.body;

    const profile = await BorrowerProfile.findOne({ userId });
    if (!profile) {
      res.status(400).json({ message: 'Incomplete profile. Please complete your profile first.' });
      return;
    }

    if (!profile.salarySlipUrl) {
      res.status(400).json({ message: 'Salary slip is required before applying' });
      return;
    }

    const activeLoan = await LoanApplication.findOne({
      borrowerId: profile._id,
      status: { $in: [LoanStatus.APPLIED, LoanStatus.SANCTIONED, LoanStatus.DISBURSED] }
    });

    if (activeLoan) {
      res.status(400).json({ message: 'You already have an active loan. You cannot apply for a new one until the current one is closed or rejected.' });
      return;
    }

    // Calc Interest
    const interestRate = 12;
    const totalPayable = calculateTotalPayable(amount, interestRate, tenureDays);

    const loan = new LoanApplication({
      borrowerId: profile._id,
      amount,
      tenureDays,
      interestRate,
      totalPayable,
      status: LoanStatus.APPLIED,
      statusHistory: [{
        status: LoanStatus.APPLIED,
        changedBy: userId,
        timestamp: new Date(),
        reason: 'Initial Application',
      }],
    });

    await loan.save();

    res.status(201).json({ message: 'Loan applied successfully', loan });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: (error as Error).message });
  }
};

export const getProfile = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const profile = await BorrowerProfile.findOne({ userId });
    res.status(200).json({ profile });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

export const getMyLoans = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const profile = await BorrowerProfile.findOne({ userId });
    if (!profile) {
      res.status(404).json({ message: 'Profile not found' });
      return;
    }
    const loans = await LoanApplication.find({ borrowerId: profile._id }).sort({ createdAt: -1 });
    res.status(200).json({ loans });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
