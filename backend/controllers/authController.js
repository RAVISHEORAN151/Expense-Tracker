
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

import User from '../models/User.js';
import Expense from '../models/Expense.js';
import { sendEmail } from '../utils/sendEmail.js';

const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP'];
const LANGUAGES = ['en', 'hi', 'pa'];
const DATE_FORMATS = ['dd-mm-yyyy', 'mm-dd-yyyy', 'yyyy-mm-dd'];
const THEMES = ['system', 'light', 'dark'];

// Send only safe user information to the frontend
const toPublicUser = (user) => ({
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    avatar: user.avatar,
    currency: user.currency,
    monthlyBudget: user.monthlyBudget,
    preferences: user.preferences
});

// Find logged-in user in MongoDB
const findCurrentUser = (req, includePassword = false) => {
    const query = User.findById(req.user.id);

    if (includePassword) {
        query.select('+password');
    }

    return query;
};

const toBool = (value) =>
    value === true || value === 'true' || value === '1' || value === 1;

const hashToken = (token) =>
    crypto.createHash('sha256').update(token).digest('hex');

// Delete an old avatar file
const removeAvatarFile = (avatarPath) => {
    if (!avatarPath) return;

    fs.unlink(
        path.join('uploads', path.basename(avatarPath)),
        () => {}
    );
};

// REGISTER
export const registerUser = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                message: 'Please fill all fields.'
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                message: 'Password must contain at least 8 characters.'
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                message: 'Email already registered.'
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword
        });

        return res.status(201).json({
            message: 'Registration successful.',
            user: toPublicUser(newUser)
        });

    } catch (error) {
        console.error('Registration error:', error);

        if (error.code === 11000) {
            return res.status(409).json({
                message: 'Email already registered.'
            });
        }

        return res.status(500).json({
            message: 'Server error during registration.'
        });
    }
};

// LOGIN
export const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: 'Please enter email and password.'
            });
        }

        const user = await User.findOne({
            email: email.trim().toLowerCase()
        }).select('+password');

        if (!user) {
            return res.status(401).json({
                message: 'Invalid email or password.'
            });
        }

        const isPasswordValid = await bcrypt.compare(
            password,
            user.password
        );

        if (!isPasswordValid) {
            return res.status(401).json({
                message: 'Invalid email or password.'
            });
        }

        const token = jwt.sign(
            {
                id: user._id.toString(),
                email: user.email
            },
            process.env.JWT_SECRET,
            { expiresIn: '7d' }
        );

        return res.status(200).json({
            message: 'Login successful.',
            token,
            user: toPublicUser(user)
        });

    } catch (error) {
        console.error('Login error:', error);

        return res.status(500).json({
            message: 'Server error during login.'
        });
    }
};

// GET LOGGED-IN USER
export const getMe = async (req, res) => {
    try {
        const user = await findCurrentUser(req);

        if (!user) {
            return res.status(404).json({
                message: 'User not found.'
            });
        }

        return res.json({
            user: toPublicUser(user)
        });

    } catch (error) {
        console.error('Get user error:', error);

        return res.status(500).json({
            message: 'Server error while loading user.'
        });
    }
};

// UPDATE PROFILE
export const updateProfile = async (req, res) => {
    const reject = (status, message) => {
        if (req.file) {
            fs.unlink(req.file.path, () => {});
        }

        return res.status(status).json({ message });
    };

    try {
        const user = await findCurrentUser(req);

        if (!user) {
            return reject(404, 'User not found.');
        }

        const {
            full_name,
            email,
            currency,
            monthly_budget
        } = req.body;

        if (full_name !== undefined) {
            if (!full_name.trim()) {
                return reject(400, 'Name cannot be empty.');
            }

            user.name = full_name.trim();
        }

        if (email !== undefined) {
            const normalizedEmail = email.trim().toLowerCase();

            if (!normalizedEmail.includes('@')) {
                return reject(400, 'Enter a valid email.');
            }

            const emailTaken = await User.findOne({
                email: normalizedEmail,
                _id: { $ne: user._id }
            });

            if (emailTaken) {
                return reject(409, 'Email already registered.');
            }

            user.email = normalizedEmail;
        }

        if (currency !== undefined) {
            if (!CURRENCIES.includes(currency)) {
                return reject(400, 'Unsupported currency.');
            }

            user.currency = currency;
        }

        if (monthly_budget !== undefined && monthly_budget !== '') {
            const budget = Number(monthly_budget);

            if (!Number.isFinite(budget) || budget < 0) {
                return reject(400, 'Budget must be a positive number.');
            }

            user.monthlyBudget = budget;
        }

        const oldAvatar = user.avatar;

        if (req.file) {
            user.avatar = `/uploads/${req.file.filename}`;
        }

        await user.save();

        if (req.file) {
            removeAvatarFile(oldAvatar);
        }

        return res.json({
            message: 'Profile updated successfully.',
            user: toPublicUser(user)
        });

    } catch (error) {
        console.error('Profile update error:', error);

        if (error.code === 11000) {
            return reject(409, 'Email already registered.');
        }

        return reject(500, 'Server error while updating profile.');
    }
};

// UPDATE PREFERENCES
export const updatePreferences = async (req, res) => {
    try {
        const user = await findCurrentUser(req);

        if (!user) {
            return res.status(404).json({
                message: 'User not found.'
            });
        }

        const {
            language,
            date_format,
            theme,
            budget_alerts,
            weekly_summary,
            product_updates
        } = req.body;

        if (language !== undefined && !LANGUAGES.includes(language)) {
            return res.status(400).json({
                message: 'Unsupported language.'
            });
        }

        if (date_format !== undefined && !DATE_FORMATS.includes(date_format)) {
            return res.status(400).json({
                message: 'Unsupported date format.'
            });
        }

        if (theme !== undefined && !THEMES.includes(theme)) {
            return res.status(400).json({
                message: 'Unsupported theme.'
            });
        }

        const prefs = user.preferences;

        if (language !== undefined) prefs.language = language;
        if (date_format !== undefined) prefs.dateFormat = date_format;
        if (theme !== undefined) prefs.theme = theme;

        if (budget_alerts !== undefined) {
            prefs.budgetAlerts = toBool(budget_alerts);
        }

        if (weekly_summary !== undefined) {
            prefs.weeklySummary = toBool(weekly_summary);
        }

        if (product_updates !== undefined) {
            prefs.productUpdates = toBool(product_updates);
        }

        user.markModified('preferences');

        await user.save();

        return res.json({
            message: 'Preferences saved successfully.',
            preferences: user.preferences
        });

    } catch (error) {
        console.error('Preferences update error:', error);

        return res.status(500).json({
            message: 'Server error while saving preferences.'
        });
    }
};

// CHANGE PASSWORD
export const changePassword = async (req, res) => {
    try {
        const { current_password, new_password } = req.body;

        if (!current_password || !new_password) {
            return res.status(400).json({
                message: 'Please fill all fields.'
            });
        }

        if (new_password.length < 8) {
            return res.status(400).json({
                message: 'Password must contain at least 8 characters.'
            });
        }

        if (current_password === new_password) {
            return res.status(400).json({
                message: 'New password must be different from the current one.'
            });
        }

        const user = await findCurrentUser(req, true);

        if (!user) {
            return res.status(404).json({
                message: 'User not found.'
            });
        }

        const isCorrect = await bcrypt.compare(
            current_password,
            user.password
        );

        if (!isCorrect) {
            return res.status(401).json({
                message: 'Current password is incorrect.'
            });
        }

        user.password = await bcrypt.hash(new_password, 10);

        await user.save();

        return res.json({
            message: 'Password changed successfully.'
        });

    } catch (error) {
        console.error('Change password error:', error);

        return res.status(500).json({
            message: 'Server error while changing password.'
        });
    }
};

// DELETE ACCOUNT AND ITS EXPENSES
export const deleteAccount = async (req, res) => {
    try {
        const { password } = req.body;

        if (!password) {
            return res.status(400).json({
                message: 'Please enter your password.'
            });
        }

        const user = await findCurrentUser(req, true);

        if (!user) {
            return res.status(404).json({
                message: 'User not found.'
            });
        }

        const isCorrect = await bcrypt.compare(
            password,
            user.password
        );

        if (!isCorrect) {
            return res.status(401).json({
                message: 'Password is incorrect.'
            });
        }

        await Expense.deleteMany({
            userId: user._id
        });

        removeAvatarFile(user.avatar);

        await User.findByIdAndDelete(user._id);

        return res.json({
            message: 'Account deleted successfully.'
        });

    } catch (error) {
        console.error('Delete account error:', error);

        return res.status(500).json({
            message: 'Server error while deleting account.'
        });
    }
};

// LOGOUT
export const logoutUser = (req, res) => {
    res.json({
        message: 'Logged out successfully.'
    });
};

// FORGOT PASSWORD
export const forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({
                message: 'Please enter your email.'
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const user = await User.findOne({
            email: normalizedEmail
        });

        if (user) {
            const resetToken = crypto.randomBytes(32).toString('hex');

            user.resetTokenHash = hashToken(resetToken);

            user.resetTokenExpires = new Date(
                Date.now() + 15 * 60 * 1000
            );

            await user.save();

            const frontendUrl =
                process.env.FRONTEND_URL || 'http://127.0.0.1:5500';

            const resetLink =
                `${frontendUrl}/reset-password.html?token=${resetToken}`;

            let sent = false;

            try {
                sent = await sendEmail(
                    user.email,
                    'Reset your Expense Tracker password',
                    `<p>Click the link to set a new password:</p>
                     <p><a href="${resetLink}">${resetLink}</a></p>
                     <p>This link is valid for 15 minutes.</p>`
                );
            } catch (emailError) {
                console.error('Email failed:', emailError.message);
            }

            if (!sent) {
                console.log('Password reset link:', resetLink);
            }
        }

        return res.json({
            message: 'If this email is registered, a reset link has been sent.'
        });

    } catch (error) {
        console.error('Forgot password error:', error);

        return res.status(500).json({
            message: 'Server error. Please try again.'
        });
    }
};

// RESET PASSWORD
export const resetPassword = async (req, res) => {
    try {
        const { token, new_password } = req.body;

        if (!token || !new_password) {
            return res.status(400).json({
                message: 'Please fill all fields.'
            });
        }

        if (new_password.length < 8) {
            return res.status(400).json({
                message: 'Password must contain at least 8 characters.'
            });
        }

        const tokenHash = hashToken(token);

        const user = await User.findOne({
            resetTokenHash: tokenHash,
            resetTokenExpires: { $gt: new Date() }
        }).select('+resetTokenHash +resetTokenExpires +password');

        if (!user) {
            return res.status(400).json({
                message: 'Reset link is invalid or has expired.'
            });
        }

        user.password = await bcrypt.hash(new_password, 10);

        user.resetTokenHash = undefined;
        user.resetTokenExpires = undefined;

        await user.save();

        return res.json({
            message: 'Password reset successful. Please login.'
        });

    } catch (error) {
        console.error('Reset password error:', error);

        return res.status(500).json({
            message: 'Server error. Please try again.'
        });
    }
};
