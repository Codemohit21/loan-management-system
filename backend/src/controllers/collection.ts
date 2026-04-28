import { Request, Response } from 'express';
import { Repayment } from '../models/Repayment';
import { LoanApplication, LoanStatus } from '../models/LoanApplication';
import mongoose from 'mongoose';

export const postRepayment = async (req: Request, res: Response): Promise<void> => {
  try {
    const loanId = req.params.id as string;
    const { amount, utrNumber } = req.body;
    const userId = req.user!.id;

    // Check Duplicate UTR globally
    const existingUtr = await Repayment.findOne({ utrNumber });
    if (existingUtr) {
      res.status(400).json({ message: 'Duplicate UTR number detected' });
      return;
    }

    const loan = await LoanApplication.findById(loanId);
    if (!loan) {
      res.status(404).json({ message: 'Loan not found' });
      return;
    }

    // Must be DISBURSED
    if (loan.status !== LoanStatus.DISBURSED) {
      res.status(400).json({ message: `Cannot post repayment. Loan status is ${loan.status}` });
      return;
    }

    // Compute outstanding balance
    const matchCriteria = { loanId: new mongoose.Types.ObjectId(loanId) };
    const repaymentData = await Repayment.aggregate([
      { $match: matchCriteria },
      { $group: { _id: null, totalPaid: { $sum: '$amountPaid' } } }
    ]);
    const totalPaidBefore = repaymentData.length > 0 ? repaymentData[0].totalPaid : 0;
    const outstanding = Math.round((loan.totalPayable - totalPaidBefore) * 100) / 100;

    if (amount > outstanding) {
      res.status(400).json({ 
        message: 'Overpayment detected. The payment exceeds the outstanding balance.',
        outstanding,
      });
      return;
    }

    // Create Payment
    const repayment = new Repayment({
      loanId,
      amountPaid: amount,
      utrNumber,
      paymentDate: new Date(),
      collectedBy: userId,
    });
    const currentOutstanding = Math.round((outstanding - amount) * 100) / 100;

    // Auto-Close Trigger (with float tolerance)
    if (currentOutstanding <= 0.01) {
      const session = await mongoose.startSession();
      session.startTransaction();
      try {
        await repayment.save({ session });
        
        loan.status = LoanStatus.CLOSED;
        loan.statusHistory.push({
          status: LoanStatus.CLOSED,
          changedBy: new mongoose.Types.ObjectId(userId),
          timestamp: new Date(),
          reason: 'Auto-closed due to full repayment',
        });
        await loan.save({ session });
        
        await session.commitTransaction();
      } catch (err) {
        await session.abortTransaction();
        throw err;
      } finally {
        session.endSession();
      }
      
      res.status(201).json({ 
        message: 'Repayment recorded successfully. Loan is now CLOSED.', 
        repayment, currentOutstanding: 0, loanClosed: true 
      });
      return;
    }

    await repayment.save();
    res.status(201).json({ 
      message: 'Repayment recorded successfully', 
      repayment, currentOutstanding, loanClosed: false 
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: (error as Error).message });
  }
};

export const getRepayments = async (req: Request, res: Response): Promise<void> => {
  try {
    const loanId = req.params.id as string;
    const repayments = await Repayment.find({ loanId }).sort({ paymentDate: -1 });
    
    // Also attach outstanding bal for convenience
    const loan = await LoanApplication.findById(loanId);
    if (!loan) {
      res.status(404).json({ message: 'Loan not found' });
      return;
    }
    
    const totalPaid = repayments.reduce((sum, r) => sum + r.amountPaid, 0);
    const outstanding = loan.totalPayable - totalPaid;

    res.status(200).json({ repayments, totalPayable: loan.totalPayable, totalPaid, outstanding });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: (error as Error).message });
  }
};
