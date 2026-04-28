import { Request, Response } from 'express';
import { LoanApplication, LoanStatus } from '../models/LoanApplication';
import { BorrowerProfile } from '../models/BorrowerProfile';
import { Role } from '../models/User';
import { transitionLoanStatus } from '../services/status';

export const getLoans = async (req: Request, res: Response): Promise<void> => {
  try {
    const userRole = req.user!.role;
    let filter = {};

    // Filter visibility based on role
    if (userRole === Role.SANCTION) {
      filter = { status: LoanStatus.APPLIED };
    } else if (userRole === Role.DISBURSEMENT) {
      filter = { status: LoanStatus.SANCTIONED };
    } else if (userRole === Role.COLLECTION) {
      filter = { status: LoanStatus.DISBURSED };
    } else if (userRole === Role.SALES) {
      // Sales might be allowed to view everything or just APPLIED. We'll set APPLIED.
      filter = { status: LoanStatus.APPLIED };
    }
    // ADMIN sees all, so empty filter

    const loans = await LoanApplication.find(filter)
      .populate('borrowerId', 'fullName dob monthlySalary panNumber employmentStatus salarySlipUrl')
      .sort({ createdAt: -1 });

    res.status(200).json({ loans });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: (error as Error).message });
  }
};

export const updateLoanStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    const loanId = req.params.id as string;
    const { status, reason } = req.body;
    const userId = req.user!.id;
    const userRole = req.user!.role;

    const loan = await transitionLoanStatus(loanId, status, userId, userRole, reason);
    res.status(200).json({ message: 'Loan status updated successfully', loan });
  } catch (error) {
    res.status(400).json({ message: (error as Error).message });
  }
};
