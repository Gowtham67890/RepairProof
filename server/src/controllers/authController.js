const jwt = require('jsonwebtoken');
const User = require('../models/User');
const RepairJob = require('../models/RepairJob');
const Notification = require('../models/Notification');
const env = require('../config/env');
const { ApiError } = require('../middleware/errorHandler');

const signToken = (userId) =>
  jwt.sign({ id: userId }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

const register = async (req, res, next) => {
  try {
    const { name, email, password, role, phone, businessName, address } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      throw new ApiError(409, 'An account with this email already exists.');
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role,
      phone: phone || '',
      businessName: role === 'provider' ? businessName || '' : '',
      address: address || '',
    });

    // Link existing repair jobs and notifications sent to this customer's email
    if (role === 'customer') {
      await Promise.all([
        RepairJob.updateMany(
          { 'customerInfo.email': normalizedEmail, customer: null },
          { $set: { customer: user._id } }
        ),
        Notification.updateMany(
          { recipientEmail: normalizedEmail, recipient: null },
          { $set: { recipient: user._id } }
        ),
      ]);
    }

    const token = signToken(user._id);

    res.status(201).json({
      success: true,
      message: 'Account registered successfully.',
      token,
      user,
    });
  } catch (err) {
    next(err);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    const user = await User.findOne({ email: normalizedEmail }).select('+password');
    if (!user) {
      throw new ApiError(401, 'Invalid email or password.');
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      throw new ApiError(401, 'Invalid email or password.');
    }

    // Ensure any unlinked jobs/notifications matching email are attached on login too
    if (user.role === 'customer') {
      await Promise.all([
        RepairJob.updateMany(
          { 'customerInfo.email': normalizedEmail, customer: null },
          { $set: { customer: user._id } }
        ),
        Notification.updateMany(
          { recipientEmail: normalizedEmail, recipient: null },
          { $set: { recipient: user._id } }
        ),
      ]);
    }

    const token = signToken(user._id);
    const safeUser = user.toJSON();

    res.status(200).json({
      success: true,
      message: 'Logged in successfully.',
      token,
      user: safeUser,
    });
  } catch (err) {
    next(err);
  }
};

const getMe = async (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user,
  });
};

const logout = async (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
};

module.exports = {
  register,
  login,
  getMe,
  logout,
};
