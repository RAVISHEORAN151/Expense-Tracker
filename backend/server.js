
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import authRoutes from './routes/authRoutes.js';
import expenseRoutes from './routes/expenseRoutes.js';
import { connectDB } from './db/index.js';

if (!process.env.JWT_SECRET) {
    console.error('JWT_SECRET is missing. Add it to your .env file.');
    process.exit(1);
}

const PORT = process.env.PORT || 5004;

const app = express();

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads'));

// MongoDB connection middleware
app.use(async (req, res, next) => {
    try {
        await connectDB();
        next();
    } catch (error) {
        console.error('Database connection failed:', error.message);
        res.status(500).json({
            message: 'Database connection failed.'
        });
    }
});

// Home route
app.get('/', (req, res) => {
    res.send('Expense Manager Backend is running!');
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/expenses', expenseRoutes);

// Unknown route
app.use((req, res) => {
    res.status(404).json({ message: 'Route not found.' });
});

// Error handler
app.use((err, req, res, next) => {
    if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ message: 'Image must be under 2 MB.' });
    }

    if (err.message === 'ONLY_IMAGES') {
        return res.status(400).json({ message: 'Only JPG or PNG images are allowed.' });
    }

    console.error(err);
    res.status(500).json({ message: 'Something went wrong on the server.' });
});

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
