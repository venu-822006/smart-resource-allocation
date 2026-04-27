const express = require('express');
const router = express.Router();
const { register, login, getMe, googleAuth, changePassword, updateRole } = require('../controllers/authController');
const { protect, restrictTo } = require('../middleware/authMiddleware');

router.post('/register', register);
router.post('/login', login);
router.post('/google', googleAuth);                                          // Google Sign-In
router.get('/me', protect, getMe);
router.patch('/change-password', protect, changePassword);
router.patch('/role/:id', protect, restrictTo('admin'), updateRole);         // Admin: change anyone's role

module.exports = router;