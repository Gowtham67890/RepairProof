const express = require('express');
const { body } = require('express-validator');
const trackingController = require('../controllers/trackingController');
const { optionalAuth } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validate');
const { trackingLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

router.get('/:trackingCode', trackingLimiter, trackingController.trackJobByCode);

router.post(
  '/:trackingCode/decision',
  trackingLimiter,
  optionalAuth,
  [
    body('quotationId').optional().isMongoId().withMessage('Invalid quotation ID.'),
    body('decision')
      .isIn(['approved', 'rejected'])
      .withMessage('Decision must be approved or rejected.'),
    body('customerEmail').optional().isEmail().withMessage('Provide a valid email address.'),
    body('customerComment').optional().trim().isLength({ max: 1000 }),
    validateRequest,
  ],
  trackingController.decideQuotationByTracking
);

module.exports = router;
