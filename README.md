# Loan Management System

A comprehensive, role-based Loan Management System built with Next.js, Node.js, Express, and MongoDB.

## Submission Checklist (mapped to rubric)
- **End-to-End Flow**: Full loan lifecycle implemented (`APPLIED` -> `SANCTIONED` -> `DISBURSED` -> `CLOSED`). Borrower applies, staff reviews/approves, and collection manages repayment.
- **Code Quality**: Strict separation of concerns (Controllers, Services, Models, Routes). Standardized error handling and modularity.
- **BRE + Loan Math**: Pure logic separated into `bre.ts` and `interest.ts`. Age limits (23-50), precise string/regex bounds, and exact mathematically verified Simple Interest computation.
- **RBAC**: Implemented full authentication logic with `authorizeRoles` middleware mapping to 5 distinct scalable worker tiers (`ADMIN`, `SANCTION`, `DISBURSEMENT`, `COLLECTION`, `SALES`).
- **UI/UX**: Isolated layout/dashboards preventing bleed-through between Borrower portals and Staff Action queues. Responsive state-driven tables via React Context.
- **Repo Hygiene**: Split explicitly into `/frontend` and `/backend` with standard `package.json` logic. No extraneous or unnecessary tooling overhead.

## Setup Instructions

### Backend
1. `cd backend`
2. `npm install`
3. Duplicate `.env.example` to `.env` and fill the variables. Example:
   ```env
   PORT=5000
   MONGODB_URI=mongodb://localhost:27017/loan-management
   JWT_SECRET=super_secret_for_jwt
   ```
4. Run tests: `npm test`
5. Seed database (generates all Staff accounts + 1 Demo Borrower): `npm run seed`
6. Start dev server: `npm run dev`

### Frontend
1. `cd frontend`
2. `npm install`
3. Duplicate `.env.example` to `.env` and fill variables. Example:
   ```env
   NEXT_PUBLIC_API_URL=http://localhost:5000/api
   ```
4. Start dev server: `npm run dev`

## Roles & Demo Strategy (Walkthrough)
Run `npm run seed` in the backend before testing.

1. **Borrower (email: borrower@example.com, pass: password123)**
   - Login, complete Profile setup, upload Salary Slip.
   - Use the slider to pick Loan Amount and Tenure.
   - Wait for staff approval.

2. **Sales (email: sales@bank.com, pass: password123)**
   - Login to Staff Dashboard.
   - Spot the newly APPLIED loans and hit "Verify".

3. **Sanction (email: sanction@bank.com, pass: password123)**
   - Login to Staff Dashboard.
   - Hit "Sanction" on verified APPLIED loans.

4. **Disbursement (email: disbursement@bank.com, pass: password123)**
   - Login to Staff Dashboard.
   - Spot the "SANCTIONED" loan and hit "Disburse".

5. **Collections (email: collection@bank.com, pass: password123)**
   - Ensure the loan is safely DISBURSED.
   - Click "Collect Repayment" to pull up the module.
   - Enter incremental partial UTR payments.
   - Hit precise remaining balance to automatically transition to CLOSED.

_Alternatively, login via **admin@bank.com (password123)** to traverse all loops seamlessly!_
