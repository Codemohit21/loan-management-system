"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const supertest_1 = __importDefault(require("supertest"));
const app_1 = __importDefault(require("../src/app"));
describe('Auth Endpoints', () => {
    it('should register a new borrower', async () => {
        const res = await (0, supertest_1.default)(app_1.default)
            .post('/api/auth/register')
            .send({
            email: 'test@borrower.com',
            password: 'password123',
        });
        expect(res.statusCode).toEqual(201);
        expect(res.body).toHaveProperty('token');
        expect(res.body.user.role).toEqual('BORROWER');
    });
    it('should fail registration with invalid email', async () => {
        const res = await (0, supertest_1.default)(app_1.default)
            .post('/api/auth/register')
            .send({
            email: 'invalid-email',
            password: 'password123',
        });
        expect(res.statusCode).toEqual(400);
    });
    it('should login an existing user', async () => {
        // Already created above due to no beforeEach teardown logic here, wait setup.ts has beforeEach
        await (0, supertest_1.default)(app_1.default)
            .post('/api/auth/register')
            .send({
            email: 'login@borrower.com',
            password: 'password123',
        });
        const res = await (0, supertest_1.default)(app_1.default)
            .post('/api/auth/login')
            .send({
            email: 'login@borrower.com',
            password: 'password123',
        });
        expect(res.statusCode).toEqual(200);
        expect(res.body).toHaveProperty('token');
    });
});
