import mongoose, { Document, Schema } from 'mongoose';

export enum LoanStatus {
  APPLIED = 'APPLIED',
  SANCTIONED = 'SANCTIONED',
  DISBURSED = 'DISBURSED',
  REJECTED = 'REJECTED',
  CLOSED = 'CLOSED',
}

export interface IStatusHistory {
  status: LoanStatus;
  changedBy: mongoose.Types.ObjectId;
  timestamp: Date;
  reason?: string;
}

export interface ILoanApplication extends Document {
  borrowerId: mongoose.Types.ObjectId;
  amount: number;
  tenureDays: number;
  interestRate: number; // e.g. 12
  totalPayable: number;
  status: LoanStatus;
  statusHistory: IStatusHistory[];
  salesVerified: boolean;
  verifiedBy?: mongoose.Types.ObjectId;
  verifiedAt?: Date;
  appliedAt: Date;
}

const statusHistorySchema = new Schema<IStatusHistory>({
  status: { type: String, enum: Object.values(LoanStatus), required: true },
  changedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  timestamp: { type: Date, default: Date.now },
  reason: { type: String },
}, { _id: false });

const loanApplicationSchema = new Schema<ILoanApplication>(
  {
    borrowerId: { type: Schema.Types.ObjectId, ref: 'BorrowerProfile', required: true },
    amount: { type: Number, required: true },
    tenureDays: { type: Number, required: true },
    interestRate: { type: Number, required: true, default: 12 },
    totalPayable: { type: Number, required: true },
    status: {
      type: String,
      enum: Object.values(LoanStatus),
      default: LoanStatus.APPLIED,
    },
    statusHistory: [statusHistorySchema],
    salesVerified: { type: Boolean, default: false },
    verifiedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    verifiedAt: { type: Date },
    appliedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const LoanApplication = mongoose.model<ILoanApplication>('LoanApplication', loanApplicationSchema);
