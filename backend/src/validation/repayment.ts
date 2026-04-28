import { z } from 'zod';

export const repaymentSchema = z.object({
  body: z.object({
    amount: z.number().positive('Payment amount must be greater than 0'),
    utrNumber: z.string().min(1, 'UTR number is required'),
  }),
});
