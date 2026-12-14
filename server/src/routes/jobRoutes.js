const express = require('express');
const { body, param } = require('express-validator');
const jobController = require('../controllers/jobController');
const { JOB_STATUSES, JOB_PRIORITIES } = require('../models/RepairJob');
const { protect, authorize } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validate');

const router = express.Router();

router.use(protect);

router.post(
  '/',
  authorize('provider'),
  [
    body('customerInfo.name').trim().notEmpty().withMessage('Customer name is required.'),
    body('customerInfo.email').isEmail().withMessage('Valid customer email is required.'),
    body('customerInfo.phone').trim().notEmpty().withMessage('Customer phone is required.'),
    body('equipment.type').trim().notEmpty().withMessage('Equipment type is required.'),
    body('equipment.brand').trim().notEmpty().withMessage('Equipment brand is required.'),
    body('equipment.model').trim().notEmpty().withMessage('Equipment model is required.'),
    body('reportedProblem')
      .trim()
      .isLength({ min: 5, max: 2000 })
      .withMessage('Reported problem must be 5-2000 characters.'),
    body('priority')
      .optional()
      .isIn(JOB_PRIORITIES)
      .withMessage('Invalid priority level.'),
    validateRequest,
  ],
  jobController.createJob
);

router.get('/', jobController.getJobs);

router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid repair job ID.'), validateRequest],
  jobController.getJobById
);

router.patch(
  '/:id',
  authorize('provider'),
  [
    param('id').isMongoId().withMessage('Invalid repair job ID.'),
    body('priority').optional().isIn(JOB_PRIORITIES),
    body('reportedProblem').optional().trim().isLength({ min: 5, max: 2000 }),
    validateRequest,
  ],
  jobController.updateJob
);

router.patch(
  '/:id/status',
  authorize('provider'),
  [
    param('id').isMongoId().withMessage('Invalid repair job ID.'),
    body('status').isIn(JOB_STATUSES).withMessage('Invalid repair job status.'),
    body('note').optional().trim().isLength({ max: 400 }),
    validateRequest,
  ],
  jobController.updateJobStatus
);

router.get(
  '/:id/history',
  [param('id').isMongoId().withMessage('Invalid repair job ID.'), validateRequest],
  jobController.getJobHistory
);

module.exports = router;
