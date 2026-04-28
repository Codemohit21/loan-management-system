import express from 'express';
import cors from 'cors';
import path from 'path';
import authRoutes from './routes/auth';
import borrowerRoutes from './routes/borrower';
import staffRoutes from './routes/staff';

const app = express();

app.use(cors());
app.use(express.json());

// Serve static uploads directory
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/borrower', borrowerRoutes);
app.use('/api/staff', staffRoutes);

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

export default app;
