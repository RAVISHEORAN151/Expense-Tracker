import express from 'express';
import {
    getExpenses,
    addExpense,
    updateExpense,
    deleteExpense,
    deleteAllExpenses
} from '../controllers/expenseController.js';
import { authenticateToken } from '../middlewares/authmiddleware.js';

const router = express.Router();

// Every expense route needs a valid token
router.use(authenticateToken);

router.get('/', getExpenses);
router.post('/', addExpense);
router.put('/:id', updateExpense);
router.delete('/:id', deleteExpense);
router.delete('/', deleteAllExpenses);

export default router;
