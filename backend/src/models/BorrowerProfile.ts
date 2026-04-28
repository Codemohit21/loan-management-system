import mongoose, { Document, Schema } from 'mongoose';

export enum EmploymentStatus {
  EMPLOYED = 'EMPLOYED',
  UNEMPLOYED = 'UNEMPLOYED',
  SELF_EMPLOYED = 'SELF_EMPLOYED',
}

export interface IBorrowerProfile extends Document {
  userId: mongoose.Types.ObjectId;
  fullName: string;
  dob: Date;
  monthlySalary: number;
  panNumber: string;
  employmentStatus: EmploymentStatus;
  salarySlipUrl?: string; // Set after upload
  createdAt: Date;
  updatedAt: Date;
}

const borrowerProfileSchema = new Schema<IBorrowerProfile>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    fullName: { type: String, required: true },
    dob: { type: Date, required: true },
    monthlySalary: { type: Number, required: true },
    panNumber: { type: String, required: true, uppercase: true },
    employmentStatus: { 
      type: String, 
      enum: Object.values(EmploymentStatus), 
      required: true 
    },
    salarySlipUrl: { type: String },
  },
  { timestamps: true }
);

export const BorrowerProfile = mongoose.model<IBorrowerProfile>('BorrowerProfile', borrowerProfileSchema);
