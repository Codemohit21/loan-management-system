import { z } from 'zod';
import { LoanStatus } from '../models/LoanApplication';

export const updateStatusSchema = z.object({
  body: z.object({
    status: z.nativeEnum(LoanStatus),
    reason: z.string().optional(),
  }),
});
