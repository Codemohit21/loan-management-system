"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const status_1 = require("../src/services/status");
const LoanApplication_1 = require("../src/models/LoanApplication");
const User_1 = require("../src/models/User");
const mongoose_1 = __importDefault(require("mongoose"));
describe('Phase 3 Staff State Machine', () => {
    it('allows SANCTION to move APPLIED -> SANCTIONED', async () => {
        const loan = new LoanApplication_1.LoanApplication({
            borrowerId: new mongoose_1.default.Types.ObjectId(),
            amount: 100000, tenureDays: 90, interestRate: 12, totalPayable: 103000,
            status: LoanApplication_1.LoanStatus.APPLIED,
        });
        // Stub save and findById
        LoanApplication_1.LoanApplication.findById = jest.fn().mockResolvedValue(loan);
        loan.save = jest.fn().mockResolvedValue(loan);
        const result = await (0, status_1.transitionLoanStatus)('mock_id', LoanApplication_1.LoanStatus.SANCTIONED, new mongoose_1.default.Types.ObjectId().toHexString(), User_1.Role.SANCTION);
        expect(result.status).toBe(LoanApplication_1.LoanStatus.SANCTIONED);
        expect(result.statusHistory).toHaveLength(1);
        expect(result.statusHistory[0].status).toBe(LoanApplication_1.LoanStatus.SANCTIONED);
    });
    it('rejects DISBURSEMENT trying to move APPLIED -> SANCTIONED', async () => {
        const loan = new LoanApplication_1.LoanApplication({
            borrowerId: new mongoose_1.default.Types.ObjectId(),
            amount: 100000, tenureDays: 90, interestRate: 12, totalPayable: 103000,
            status: LoanApplication_1.LoanStatus.APPLIED,
        });
        LoanApplication_1.LoanApplication.findById = jest.fn().mockResolvedValue(loan);
        await expect((0, status_1.transitionLoanStatus)('mock_id', LoanApplication_1.LoanStatus.SANCTIONED, new mongoose_1.default.Types.ObjectId().toHexString(), User_1.Role.DISBURSEMENT)).rejects.toThrow(/not permitted/);
    });
    it('rejects invalid jump APPLIED -> DISBURSED (Admin)', async () => {
        const loan = new LoanApplication_1.LoanApplication({
            borrowerId: new mongoose_1.default.Types.ObjectId(),
            amount: 100000, tenureDays: 90, interestRate: 12, totalPayable: 103000,
            status: LoanApplication_1.LoanStatus.APPLIED,
        });
        LoanApplication_1.LoanApplication.findById = jest.fn().mockResolvedValue(loan);
        await expect((0, status_1.transitionLoanStatus)('mock_id', LoanApplication_1.LoanStatus.DISBURSED, new mongoose_1.default.Types.ObjectId().toHexString(), User_1.Role.ADMIN)).rejects.toThrow(/Invalid state transition/);
    });
    it('rejects manual closed transition', async () => {
        const loan = new LoanApplication_1.LoanApplication({
            borrowerId: new mongoose_1.default.Types.ObjectId(),
            amount: 100000, tenureDays: 90, interestRate: 12, totalPayable: 103000,
            status: LoanApplication_1.LoanStatus.DISBURSED,
        });
        LoanApplication_1.LoanApplication.findById = jest.fn().mockResolvedValue(loan);
        await expect((0, status_1.transitionLoanStatus)('mock_id', LoanApplication_1.LoanStatus.CLOSED, new mongoose_1.default.Types.ObjectId().toHexString(), User_1.Role.ADMIN)).rejects.toThrow(/automatically via repayment/);
    });
});
