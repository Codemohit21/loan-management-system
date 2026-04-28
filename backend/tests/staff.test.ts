import { transitionLoanStatus } from '../src/services/status';
import { LoanApplication, LoanStatus } from '../src/models/LoanApplication';
import { Role } from '../src/models/User';
import mongoose from 'mongoose';

describe('Phase 3 Staff State Machine', () => {
  it('allows SANCTION to move APPLIED -> SANCTIONED', async () => {
    const loan = new LoanApplication({
      borrowerId: new mongoose.Types.ObjectId(),
      amount: 100000, tenureDays: 90, interestRate: 12, totalPayable: 103000,
      status: LoanStatus.APPLIED,
    });
    // Stub save and findById
    LoanApplication.findById = jest.fn().mockResolvedValue(loan);
    loan.save = jest.fn().mockResolvedValue(loan);

    const result = await transitionLoanStatus(
      'mock_id', LoanStatus.SANCTIONED, new mongoose.Types.ObjectId().toHexString(), Role.SANCTION
    );
    expect(result.status).toBe(LoanStatus.SANCTIONED);
    expect(result.statusHistory).toHaveLength(1);
    expect(result.statusHistory[0].status).toBe(LoanStatus.SANCTIONED);
  });

  it('rejects DISBURSEMENT trying to move APPLIED -> SANCTIONED', async () => {
    const loan = new LoanApplication({
      borrowerId: new mongoose.Types.ObjectId(),
      amount: 100000, tenureDays: 90, interestRate: 12, totalPayable: 103000,
      status: LoanStatus.APPLIED,
    });
    LoanApplication.findById = jest.fn().mockResolvedValue(loan);

    await expect(transitionLoanStatus(
      'mock_id', LoanStatus.SANCTIONED, new mongoose.Types.ObjectId().toHexString(), Role.DISBURSEMENT
    )).rejects.toThrow(/not permitted/);
  });

  it('rejects invalid jump APPLIED -> DISBURSED (Admin)', async () => {
    const loan = new LoanApplication({
      borrowerId: new mongoose.Types.ObjectId(),
      amount: 100000, tenureDays: 90, interestRate: 12, totalPayable: 103000,
      status: LoanStatus.APPLIED,
    });
    LoanApplication.findById = jest.fn().mockResolvedValue(loan);

    await expect(transitionLoanStatus(
      'mock_id', LoanStatus.DISBURSED, new mongoose.Types.ObjectId().toHexString(), Role.ADMIN
    )).rejects.toThrow(/Invalid state transition/);
  });

  it('rejects manual closed transition', async () => {
    const loan = new LoanApplication({
      borrowerId: new mongoose.Types.ObjectId(),
      amount: 100000, tenureDays: 90, interestRate: 12, totalPayable: 103000,
      status: LoanStatus.DISBURSED,
    });
    LoanApplication.findById = jest.fn().mockResolvedValue(loan);

    await expect(transitionLoanStatus(
      'mock_id', LoanStatus.CLOSED, new mongoose.Types.ObjectId().toHexString(), Role.ADMIN
    )).rejects.toThrow(/automatically via repayment/);
  });
});
