import { Router } from 'express';
import { getLoans, updateLoanStatus, verifyLoan } from '../controllers/staff';
import { validate } from '../middlewares/validate';
import { verifyToken } from '../middlewares/auth';
import { authorizeRoles } from '../middlewares/role';
import { Role } from '../models/User';
import { updateStatusSchema } from '../validation/staff';
import { repaymentSchema } from '../validation/repayment';
import { postRepayment, getRepayments } from '../controllers/collection';

const router = Router();

// Staff routes require authentication and staff roles
router.use(verifyToken);
router.use(authorizeRoles(Role.ADMIN, Role.SALES, Role.SANCTION, Role.DISBURSEMENT, Role.COLLECTION));

router.get('/loans', getLoans);
router.patch('/loans/:id/verify', authorizeRoles(Role.ADMIN, Role.SALES), verifyLoan);
router.patch('/loans/:id/status', validate(updateStatusSchema), updateLoanStatus);

// Repayment endpoints - Restricted to COLLECTION and ADMIN
router.post('/loans/:id/repayments', authorizeRoles(Role.ADMIN, Role.COLLECTION), validate(repaymentSchema), postRepayment);
router.get('/loans/:id/repayments', authorizeRoles(Role.ADMIN, Role.COLLECTION), getRepayments);

export default router;
