const express = require('express');
const { body } = require('express-validator');
const userController = require('../controllers/userController');
const { protect } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validate');

const router = express.Router();

router.use(protect);

router.patch(
  '/profile',
  [
    body('name').optional().trim().isLength({ min: 2, max: 80 }),
    body('phone').optional().trim().isLength({ max: 30 }),
    body('businessName').optional().trim().isLength({ max: 120 }),
    body('address').optional().trim().isLength({ max: 250 }),
    validateRequest,
  ],
  userController.updateProfile
);

router.patch(
  '/password',
  [
    body('currentPassword').notEmpty().withMessage('Current password is required.'),
    body('newPassword')
      .isLength({ min: 6, max: 128 })
      .withMessage('New password must be at least 6 characters.'),
    validateRequest,
  ],
  userController.changePassword
);

module.exports = router;
