"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const supertest_1 = __importDefault(require("supertest"));
const app_1 = __importDefault(require("../src/app"));
const mongoose_1 = __importDefault(require("mongoose"));
const LoanApplication_1 = require("../src/models/LoanApplication");
const Repayment_1 = require("../src/models/Repayment");
const User_1 = require("../src/models/User");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
describe('Phase 4 Collection Module', () => {
    let adminToken;
    let adminId;
    let loanId;
    beforeAll(async () => {
        adminId = new mongoose_1.default.Types.ObjectId();
        adminToken = jsonwebtoken_1.default.sign({ id: adminId.toHexString(), role: User_1.Role.ADMIN }, process.env.JWT_SECRET || 'testsecret');
    });
    beforeEach(async () => {
        // Setup a DISBURSED loan with 10,000 total payable
        const loan = new LoanApplication_1.LoanApplication({
            borrowerId: new mongoose_1.default.Types.ObjectId(),
            amount: 9000, tenureDays: 30, interestRate: 12, totalPayable: 10000,
            status: LoanApplication_1.LoanStatus.DISBURSED,
            statusHistory: []
        });
        const saved = await loan.save();
        loanId = saved._id;
    });
    afterEach(async () => {
        await LoanApplication_1.LoanApplication.deleteMany({});
        await Repayment_1.Repayment.deleteMany({});
    });
    it('accepts partial payment and updates outstanding', async () => {
        const res = await (0, supertest_1.default)(app_1.default)
            .post(`/api/staff/loans/${loanId}/repayments`)
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ amount: 4000, utrNumber: 'UTR123' });
        expect(res.statusCode).toBe(201);
        expect(res.body.currentOutstanding).toBe(6000);
        expect(res.body.loanClosed).toBe(false);
        const loan = await LoanApplication_1.LoanApplication.findById(loanId);
        expect(loan.status).toBe(LoanApplication_1.LoanStatus.DISBURSED);
    });
    it('rejects duplicate UTR', async () => {
        await (0, supertest_1.default)(app_1.default)
            .post(`/api/staff/loans/${loanId}/repayments`)
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ amount: 4000, utrNumber: 'UTR123' });
        const res = await (0, supertest_1.default)(app_1.default)
            .post(`/api/staff/loans/${loanId}/repayments`)
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ amount: 1000, utrNumber: 'UTR123' }); // Duplicate
        expect(res.statusCode).toBe(400);
        expect(res.body.message).toMatch(/Duplicate UTR/);
    });
    it('rejects overpayment', async () => {
        const res = await (0, supertest_1.default)(app_1.default)
            .post(`/api/staff/loans/${loanId}/repayments`)
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ amount: 11000, utrNumber: 'UTR999' });
        expect(res.statusCode).toBe(400);
        expect(res.body.message).toMatch(/Overpayment/);
    });
    it('auto-closes loan on exact final payment', async () => {
        // Pay partial 4000
        await (0, supertest_1.default)(app_1.default)
            .post(`/api/staff/loans/${loanId}/repayments`)
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ amount: 4000, utrNumber: 'UTR001' });
        // Pay exactly remaining 6000
        const res = await (0, supertest_1.default)(app_1.default)
            .post(`/api/staff/loans/${loanId}/repayments`)
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ amount: 6000, utrNumber: 'UTR002' });
        expect(res.statusCode).toBe(201);
        expect(res.body.currentOutstanding).toBe(0);
        expect(res.body.loanClosed).toBe(true);
        const loan = await LoanApplication_1.LoanApplication.findById(loanId);
        expect(loan.status).toBe(LoanApplication_1.LoanStatus.CLOSED);
        expect(loan.statusHistory.pop().status).toBe(LoanApplication_1.LoanStatus.CLOSED);
    });
});
