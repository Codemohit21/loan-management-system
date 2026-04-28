"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const bre_1 = require("../src/services/bre");
const interest_1 = require("../src/utils/interest");
const BorrowerProfile_1 = require("../models/BorrowerProfile");
const mongoose_1 = __importDefault(require("mongoose"));
describe('Phase 2 Unit Tests', () => {
    describe('BRE Service', () => {
        it('should pass valid borrower data', () => {
            const today = new Date();
            const validDob = new Date(today.getFullYear() - 30, today.getMonth(), today.getDate());
            const result = (0, bre_1.runBREChecks)({
                dob: validDob,
                monthlySalary: 30000,
                panNumber: 'ABCDE1234F',
                employmentStatus: BorrowerProfile_1.EmploymentStatus.EMPLOYED,
            });
            expect(result.passed).toBe(true);
        });
        it('should fail if age is under 23', () => {
            const today = new Date();
            const under23Dob = new Date(today.getFullYear() - 20, today.getMonth(), today.getDate());
            const result = (0, bre_1.runBREChecks)({
                dob: under23Dob,
                monthlySalary: 30000,
                panNumber: 'ABCDE1234F',
                employmentStatus: BorrowerProfile_1.EmploymentStatus.EMPLOYED,
            });
            expect(result.passed).toBe(false);
            expect(result.reasons.some(r => r.includes('Age must be between 23 and 50'))).toBe(true);
        });
        it('should fail if salary is under 25000', () => {
            const today = new Date();
            const validDob = new Date(today.getFullYear() - 30, today.getMonth(), today.getDate());
            const result = (0, bre_1.runBREChecks)({
                dob: validDob,
                monthlySalary: 20000,
                panNumber: 'ABCDE1234F',
                employmentStatus: BorrowerProfile_1.EmploymentStatus.EMPLOYED,
            });
            expect(result.passed).toBe(false);
            expect(result.reasons.some(r => r.includes('salary must be at least 25,000'))).toBe(true);
        });
        it('should fail for invalid PAN', () => {
            const today = new Date();
            const validDob = new Date(today.getFullYear() - 30, today.getMonth(), today.getDate());
            const result = (0, bre_1.runBREChecks)({
                dob: validDob,
                monthlySalary: 30000,
                panNumber: 'INVALID_PAN',
                employmentStatus: BorrowerProfile_1.EmploymentStatus.EMPLOYED,
            });
            expect(result.passed).toBe(false);
            expect(result.reasons.some(r => r.includes('Invalid PAN number format'))).toBe(true);
        });
        it('should fail if unemployed', () => {
            const today = new Date();
            const validDob = new Date(today.getFullYear() - 30, today.getMonth(), today.getDate());
            const result = (0, bre_1.runBREChecks)({
                dob: validDob,
                monthlySalary: 30000,
                panNumber: 'ABCDE1234F',
                employmentStatus: BorrowerProfile_1.EmploymentStatus.UNEMPLOYED,
            });
            expect(result.passed).toBe(false);
            expect(result.reasons.some(r => r.includes('Unemployed applicants are not eligible'))).toBe(true);
        });
    });
    describe('Interest Calculation', () => {
        it('should calculate simple interest correctly', () => {
            // P = 100000, R = 12, T = 365
            // SI = (100000 * 12 * 365) / (365 * 100) = 12000
            const si = (0, interest_1.calculateSimpleInterest)(100000, 12, 365);
            expect(si).toBe(12000);
            // Total payable
            const tp = (0, interest_1.calculateTotalPayable)(100000, 12, 365);
            expect(tp).toBe(112000);
        });
        it('should calculate for partial year (180 days)', () => {
            // P = 100000, R = 12, T = 180
            // SI = (100000 * 12 * 180) / (365 * 100) = 5917.808...
            const tp = (0, interest_1.calculateTotalPayable)(100000, 12, 180);
            expect(tp).toBe(105917.81);
        });
    });
    describe('Loan endpoints setup checking (Integration Stub)', () => {
        it('creates loan instance locally via model', () => {
            expect(mongoose_1.default).toBeDefined();
        });
    });
});
