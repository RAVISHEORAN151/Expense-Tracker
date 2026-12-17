import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    avatar: { type: String, default: '' },
    currency: { type: String, enum: ['INR', 'USD', 'EUR', 'GBP'], default: 'INR' },
    monthlyBudget: { type: Number, default: 0, min: 0 },
    preferences: {
        language: { type: String, enum: ['en', 'hi', 'pa'], default: 'en' },
        dateFormat: { type: String, default: 'dd-mm-yyyy' },
        theme: { type: String, enum: ['system', 'light', 'dark'], default: 'system' },
        budgetAlerts: { type: Boolean, default: true },
        weeklySummary: { type: Boolean, default: true },
        productUpdates: { type: Boolean, default: false }
    },
    resetTokenHash: { type: String, select: false },
    resetTokenExpires: { type: Date, select: false }
}, { timestamps: true });

export default mongoose.model('User', userSchema);