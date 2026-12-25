const express = require('express');
const router  = express.Router();
const bcrypt  = require('bcryptjs');
const User    = require('../models/User');
const { protect } = require('../middleware/auth');

// ── GET profile ───────────────────────────────────────────────
router.get('/profile', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const bmi  = user.bmi;
    const bmiCategory = bmi
      ? (bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Normal' : bmi < 30 ? 'Overweight' : 'Obese')
      : null;

    res.json({
      success: true,
      user: {
        id: user._id, name: user.name, email: user.email,
        role: user.role, profile: user.profile,
        bmi, bmiCategory, createdAt: user.createdAt,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch profile' });
  }
});

// ── PUT profile ───────────────────────────────────────────────
router.put('/profile', protect, async (req, res) => {
  try {
    const { name, profile } = req.body;
    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { $set: { name, profile } },
      { new: true, runValidators: true }
    );
    const bmi = updated.bmi;
    const bmiCategory = bmi
      ? (bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Normal' : bmi < 30 ? 'Overweight' : 'Obese')
      : null;

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        id: updated._id, name: updated.name, email: updated.email,
        role: updated.role, profile: updated.profile,
        bmi, bmiCategory,
      },
    });
  } catch (err) {
    if (err.name === 'ValidationError') {
      const msgs = Object.values(err.errors).map(e => e.message);
      return res.status(400).json({ success: false, message: msgs.join(', ') });
    }
    res.status(500).json({ success: false, message: 'Failed to update profile' });
  }
});

// ── PUT change password ───────────────────────────────────────
router.put('/change-password', protect, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: 'Both current and new password are required' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'New password must be at least 6 characters' });
    }
    if (currentPassword === newPassword) {
      return res.status(400).json({ success: false, message: 'New password must be different from current password' });
    }

    const user = await User.findById(req.user._id).select('+password');
    const isMatch = await user.comparePassword(currentPassword);

    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Current password is incorrect' });
    }

    user.password = newPassword; // pre-save hook hashes it
    await user.save();

    res.json({ success: true, message: 'Password changed successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to change password' });
  }
});

module.exports = router;
