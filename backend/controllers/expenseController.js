
import Expense from '../models/Expense.js';

// GET ALL EXPENSES OF LOGGED-IN USER
export const getExpenses = async (req, res) => {
    try {
        const expenses = await Expense.find({
            userId: req.user.id
        }).sort({ date: -1, createdAt: -1 });

        res.json({
            message: 'Expenses loaded successfully',
            expenses: expenses.map(expense => ({
                id: expense._id.toString(),
                name: expense.name,
                amount: expense.amount,
                category: expense.category,
                date: expense.date,
                createdAt: expense.createdAt
            }))
        });

    } catch (error) {
        res.status(500).json({
            message: 'Failed to load expenses',
            error: error.message
        });
    }
};


// ADD EXPENSE FOR LOGGED-IN USER
export const addExpense = async (req, res) => {
    try {
        const { name, amount, category, date } = req.body;

        if (!name || !amount || !category || !date) {
            return res.status(400).json({
                message: 'Please fill all expense fields'
            });
        }

        const newExpense = await Expense.create({
            userId: req.user.id,
            name,
            amount: Number(amount),
            category,
            date
        });

        res.status(201).json({
            message: 'Expense added successfully',
            expense: {
                id: newExpense._id.toString(),
                name: newExpense.name,
                amount: newExpense.amount,
                category: newExpense.category,
                date: newExpense.date,
                createdAt: newExpense.createdAt
            }
        });

    } catch (error) {
        res.status(500).json({
            message: 'Failed to add expense',
            error: error.message
        });
    }
};


// UPDATE EXPENSE OF LOGGED-IN USER
export const updateExpense = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, amount, category, date } = req.body;

        const expense = await Expense.findOne({
            _id: id,
            userId: req.user.id
        });

        if (!expense) {
            return res.status(404).json({
                message: 'Expense not found'
            });
        }

        expense.name = name;
        expense.amount = Number(amount);
        expense.category = category;
        expense.date = date;

        await expense.save();

        res.json({
            message: 'Expense updated successfully',
            expense: {
                id: expense._id.toString(),
                name: expense.name,
                amount: expense.amount,
                category: expense.category,
                date: expense.date,
                createdAt: expense.createdAt
            }
        });

    } catch (error) {
        res.status(500).json({
            message: 'Failed to update expense',
            error: error.message
        });
    }
};


// DELETE ONE EXPENSE OF LOGGED-IN USER
export const deleteExpense = async (req, res) => {
    try {
        const { id } = req.params;

        const expense = await Expense.findOneAndDelete({
            _id: id,
            userId: req.user.id
        });

        if (!expense) {
            return res.status(404).json({
                message: 'Expense not found'
            });
        }

        res.json({
            message: 'Expense deleted successfully'
        });

    } catch (error) {
        res.status(500).json({
            message: 'Failed to delete expense',
            error: error.message
        });
    }
};


// DELETE ALL EXPENSES OF LOGGED-IN USER
export const deleteAllExpenses = async (req, res) => {
    try {
        await Expense.deleteMany({
            userId: req.user.id
        });

        res.json({
            message: 'All expenses deleted successfully'
        });

    } catch (error) {
        res.status(500).json({
            message: 'Failed to delete all expenses',
            error: error.message
        });
    }
};
