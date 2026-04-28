import mongoose from 'mongoose';
import { LoanApplication, LoanStatus } from '../models/LoanApplication';
import { Role } from '../models/User';

export const transitionLoanStatus = async (
  loanId: string,
  newStatus: LoanStatus,
  userId: string,
  userRole: string,
  reason?: string
) => {
  const loan = await LoanApplication.findById(loanId);
  if (!loan) throw new Error('Loan not found');

  const currentStatus = loan.status;

  // 1. Verify valid status jumps
  let validJump = false;
  
  if (currentStatus === LoanStatus.APPLIED) {
    if (newStatus === LoanStatus.SANCTIONED) {
      if (!loan.salesVerified) {
        throw new Error('Loan must be verified by Sales before it can be sanctioned.');
      }
      validJump = true;
    } else if (newStatus === LoanStatus.REJECTED) {
      validJump = true;
    }
  } else if (currentStatus === LoanStatus.SANCTIONED) {
    if (newStatus === LoanStatus.DISBURSED || newStatus === LoanStatus.REJECTED) validJump = true;
  } else if (currentStatus === LoanStatus.DISBURSED) {
    // Only CLOSED is logically next, but the user explicitly requested:
    // "DISBURSED -> CLOSED (system-driven only, not manual staff action)"
    // So this manual transition service will block this jump explicitly.
    if (newStatus === LoanStatus.CLOSED) {
      throw new Error('Loans can only be closed automatically via repayment. Manual transition denied.');
    }
  }

  // Any transition from REJECTED or CLOSED is strictly invalid.
  if (currentStatus === LoanStatus.REJECTED || currentStatus === LoanStatus.CLOSED) {
    throw new Error(`Cannot transition from a terminal state (${currentStatus})`);
  }

  if (!validJump) {
    throw new Error(`Invalid state transition from ${currentStatus} to ${newStatus}`);
  }

  // 2. Enforce Role Permissions
  let permitted = false;
  if (userRole === Role.ADMIN) {
    permitted = true;
  } else if (currentStatus === LoanStatus.APPLIED && userRole === Role.SANCTION) {
    permitted = true;
  } else if (currentStatus === LoanStatus.SANCTIONED && userRole === Role.DISBURSEMENT) {
    permitted = true;
  }

  if (!permitted) {
    throw new Error(`Role ${userRole} is not permitted to transition this loan`);
  }

  // 3. Append history and update status
  loan.status = newStatus;
  loan.statusHistory.push({
    status: newStatus,
    changedBy: new mongoose.Types.ObjectId(userId),
    timestamp: new Date(),
    reason: reason || undefined
  });

  await loan.save();
  return loan;
};
