import express from 'express';
import multer from 'multer';
import fs from 'fs';
import {
    registerUser,
    loginUser,
    getMe,
    updateProfile,
    updatePreferences,
    changePassword,
    deleteAccount,
    logoutUser,
    forgotPassword,
    resetPassword
} from '../controllers/authController.js';
import { authenticateToken } from '../middlewares/authmiddleware.js';

fs.mkdirSync('uploads', { recursive: true });

const upload = multer({
    storage: multer.diskStorage({
        destination: 'uploads/',
        filename: (req, file, cb) => {
            const ext = file.mimetype === 'image/png' ? '.png' : '.jpg';
            cb(null, `${req.user.id}-${Date.now()}${ext}`);
        }
    }),
    limits: { fileSize: 2 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        if (['image/png', 'image/jpeg'].includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('ONLY_IMAGES'));
        }
    }
});

const router = express.Router();

// Public routes (no token needed)
router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);

// Protected routes (guard runs first)
router.get('/me', authenticateToken, getMe);
router.patch('/profile', authenticateToken, upload.single('avatar'), updateProfile);
router.patch('/preferences', authenticateToken, updatePreferences);
router.patch('/change-password', authenticateToken, changePassword);
router.delete('/account', authenticateToken, deleteAccount);
router.post('/logout', authenticateToken, logoutUser);

export default router;
