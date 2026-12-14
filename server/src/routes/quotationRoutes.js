const express = require('express');
const { body, param } = require('express-validator');
const quotationController = require('../controllers/quotationController');
const { protect, optionalAuth, authorize } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validate');

const router = express.Router();

router.post(
  '/',
  protect,
  authorize('provider'),
  [
    body('repairJobId').isMongoId().withMessage('Valid repairJobId is required.'),
    body('repairDescription')
      .trim()
      .isLength({ min: 5, max: 2000 })
      .withMessage('Repair description must be 5-2000 characters.'),
    body('serviceItems').optional().isArray(),
    body('serviceItems.*.description').optional().trim().notEmpty(),
    body('serviceItems.*.cost').optional().isFloat({ min: 0 }),
    body('spareParts').optional().isArray(),
    body('spareParts.*.name').optional().trim().notEmpty(),
    body('spareParts.*.quantity').optional().isInt({ min: 1 }),
    body('spareParts.*.unitCost').optional().isFloat({ min: 0 }),
    body('taxRate').optional().isFloat({ min: 0, max: 100 }),
    validateRequest,
  ],
  quotationController.createQuotation
);

router.get('/', protect, quotationController.getQuotations);

router.get(
  '/:id',
  protect,
  [param('id').isMongoId().withMessage('Invalid quotation ID.'), validateRequest],
  quotationController.getQuotationById
);

router.patch(
  '/:id',
  protect,
  authorize('provider'),
  [
    param('id').isMongoId().withMessage('Invalid quotation ID.'),
    body('repairDescription').optional().trim().isLength({ min: 5, max: 2000 }),
    body('serviceItems').optional().isArray(),
    body('spareParts').optional().isArray(),
    body('taxRate').optional().isFloat({ min: 0, max: 100 }),
    validateRequest,
  ],
  quotationController.updateQuotation
);

router.post(
  '/:id/send',
  protect,
  authorize('provider'),
  [param('id').isMongoId().withMessage('Invalid quotation ID.'), validateRequest],
  quotationController.sendQuotation
);

router.post(
  '/:id/decision',
  optionalAuth,
  [
    param('id').isMongoId().withMessage('Invalid quotation ID.'),
    body('trackingCode').trim().notEmpty().withMessage('Tracking code is required.'),
    body('decision')
      .isIn(['approved', 'rejected'])
      .withMessage('Decision must be approved or rejected.'),
    body('customerEmail').optional().isEmail().withMessage('Provide a valid email address.'),
    body('customerComment').optional().trim().isLength({ max: 1000 }),
    validateRequest,
  ],
  quotationController.decideQuotation
);

module.exports = router;
