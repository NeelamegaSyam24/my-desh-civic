const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const { upload } = require('../middleware/uploadMiddleware');
const {
  createComplaint,
  getNearbyComplaints,
  getMyComplaints,
  getComplaintById,
  upvoteComplaint,
  removeUpvote,
  updateComplaintStatus,
  getDepartmentQueue,
  uploadResolutionProof,
} = require('../controllers/complaintController');

const router = express.Router();

// All complaint routes require a logged-in user
router.use(authMiddleware);

// Citizen routes
router.post('/', upload.array('media', 4), createComplaint);
router.get('/nearby', getNearbyComplaints);
router.get('/mine', getMyComplaints);

// Admin-only routes (must come before the /:id wildcard below,
// otherwise Express would treat these path segments as an :id value)
router.get('/department-queue', roleMiddleware('admin', 'superadmin'), getDepartmentQueue);
router.post(
  '/upload-proof',
  roleMiddleware('admin', 'superadmin'),
  upload.array('media', 4),
  uploadResolutionProof
);

router.post('/:id/upvote', upvoteComplaint);
router.delete('/:id/upvote', removeUpvote);
router.patch('/:id/status', roleMiddleware('admin', 'superadmin'), updateComplaintStatus);

// Wildcard - must be last among GET routes so it doesn't swallow the paths above
router.get('/:id', getComplaintById);

module.exports = router;
