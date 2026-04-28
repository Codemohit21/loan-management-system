import request from 'supertest';
import app from '../src/app';
import mongoose from 'mongoose';
import { LoanApplication, LoanStatus } from '../src/models/LoanApplication';
import { Repayment } from '../src/models/Repayment';
import { User, Role } from '../src/models/User';
import jwt from 'jsonwebtoken';

describe('Phase 4 Collection Module', () => {
  let adminToken: string;
  let adminId: mongoose.Types.ObjectId;
  let loanId: mongoose.Types.ObjectId;

  beforeAll(async () => {
    adminId = new mongoose.Types.ObjectId();
    adminToken = jwt.sign({ id: adminId.toHexString(), role: Role.ADMIN }, process.env.JWT_SECRET || 'testsecret');
  });

  beforeEach(async () => {
    // Setup a DISBURSED loan with 10,000 total payable
    const loan = new LoanApplication({
      borrowerId: new mongoose.Types.ObjectId(),
      amount: 9000, tenureDays: 30, interestRate: 12, totalPayable: 10000,
      status: LoanStatus.DISBURSED,
      statusHistory: []
    });
    const saved = await loan.save();
    loanId = saved._id;
  });

  afterEach(async () => {
    await LoanApplication.deleteMany({});
    await Repayment.deleteMany({});
  });

  it('accepts partial payment and updates outstanding', async () => {
    const res = await request(app)
      .post(`/api/staff/loans/${loanId}/repayments`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ amount: 4000, utrNumber: 'UTR123' });
    
    expect(res.statusCode).toBe(201);
    expect(res.body.currentOutstanding).toBe(6000);
    expect(res.body.loanClosed).toBe(false);

    const loan = await LoanApplication.findById(loanId);
    expect(loan!.status).toBe(LoanStatus.DISBURSED);
  });

  it('rejects duplicate UTR', async () => {
    await request(app)
      .post(`/api/staff/loans/${loanId}/repayments`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ amount: 4000, utrNumber: 'UTR123' });

    const res = await request(app)
      .post(`/api/staff/loans/${loanId}/repayments`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ amount: 1000, utrNumber: 'UTR123' }); // Duplicate
    
    expect(res.statusCode).toBe(400);
    expect(res.body.message).toMatch(/Duplicate UTR/);
  });

  it('rejects overpayment', async () => {
    const res = await request(app)
      .post(`/api/staff/loans/${loanId}/repayments`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ amount: 11000, utrNumber: 'UTR999' });
    
    expect(res.statusCode).toBe(400);
    expect(res.body.message).toMatch(/Overpayment/);
  });

  it('auto-closes loan on exact final payment', async () => {
    // Pay partial 4000
    await request(app)
      .post(`/api/staff/loans/${loanId}/repayments`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ amount: 4000, utrNumber: 'UTR001' });

    // Pay exactly remaining 6000
    const res = await request(app)
      .post(`/api/staff/loans/${loanId}/repayments`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ amount: 6000, utrNumber: 'UTR002' });
    
    expect(res.statusCode).toBe(201);
    expect(res.body.currentOutstanding).toBe(0);
    expect(res.body.loanClosed).toBe(true);

    const loan = await LoanApplication.findById(loanId);
    expect(loan!.status).toBe(LoanStatus.CLOSED);
    expect(loan!.statusHistory.pop()!.status).toBe(LoanStatus.CLOSED);
  });
});
