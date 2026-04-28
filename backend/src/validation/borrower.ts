import { z } from 'zod';
import { EmploymentStatus } from '../models/BorrowerProfile';

export const updateProfileSchema = z.object({
  body: z.object({
    fullName: z.string().min(1, 'Full name is required'),
    dob: z.string().refine((date) => !isNaN(Date.parse(date)), {
      message: 'Invalid date format',
    }),
    monthlySalary: z.number().positive(),
    panNumber: z.string().regex(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, 'Invalid PAN format'),
    employmentStatus: z.nativeEnum(EmploymentStatus),
  }),
});

export const applyLoanSchema = z.object({
  body: z.object({
    amount: z.number().min(50000).max(500000),
    tenureDays: z.number().min(30).max(365),
  }),
});
