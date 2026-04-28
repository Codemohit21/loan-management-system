import mongoose, { Document, Schema } from 'mongoose';

export interface IRepayment extends Document {
  loanId: mongoose.Types.ObjectId;
  amountPaid: number;
  utrNumber: string;
  paymentDate: Date;
  collectedBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const repaymentSchema = new Schema<IRepayment>(
  {
    loanId: { type: Schema.Types.ObjectId, ref: 'LoanApplication', required: true, index: true },
    amountPaid: { type: Number, required: true },
    utrNumber: { type: String, required: true, unique: true },
    paymentDate: { type: Date, required: true },
    collectedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

export const Repayment = mongoose.model<IRepayment>('Repayment', repaymentSchema);
