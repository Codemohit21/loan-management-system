import { Router } from 'express';
import { updateProfile, uploadSalarySlip, applyForLoan, getProfile, getMyLoans } from '../controllers/borrower';
import { validate } from '../middlewares/validate';
import { verifyToken } from '../middlewares/auth';
import { authorizeRoles } from '../middlewares/role';
import { upload } from '../middlewares/upload';
import { updateProfileSchema, applyLoanSchema } from '../validation/borrower';

const router = Router();

// All borrower routes require authentication and BORROWER role
router.use(verifyToken);
router.use(authorizeRoles('BORROWER'));

router.get('/profile', getProfile);
router.put('/profile', validate(updateProfileSchema), updateProfile);
router.post('/upload-salary-slip', upload.single('salarySlip'), uploadSalarySlip);
router.post('/loans', validate(applyLoanSchema), applyForLoan);
router.get('/loans', getMyLoans);

export default router;
