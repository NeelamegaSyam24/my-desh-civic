const Complaint = require('../models/Complaint');
const Department = require('../models/Department');
const Upvote = require('../models/Upvote');
const { generateComplaintCode } = require('../utils/complaintCodeGenerator');
const { uploadMultipleToCloudinary } = require('../utils/cloudinaryUpload');
const { sendErrorResponse } = require('../utils/errorResponse');

const DEFAULT_RESOLUTION_DAYS = 14; // Used for escalation countdown

const VALID_CATEGORIES = [
  'pothole',
  'road_damage',
  'footpath',
  'streetlight',
  'drainage',
  'sewage',
  'garbage',
  'water_supply',
  'other',
];

// POST /api/complaints
// Citizen creates a new complaint. Auto-routes to department based on category.
const createComplaint = async (req, res) => {
  try {
    const { category, title, description, latitude, longitude, address, ward } = req.body;

    if (!category || !title || !description || latitude === undefined || longitude === undefined) {
      return res.status(400).json({
        message: 'category, title, description, latitude and longitude are required',
      });
    }

    // Validate cheap things before doing expensive work (media upload, DB writes).
    if (!VALID_CATEGORIES.includes(category)) {
      return res.status(400).json({ message: `category must be one of: ${VALID_CATEGORIES.join(', ')}` });
    }

    if (title.trim().length === 0 || title.length > 150) {
      return res.status(400).json({ message: 'title must be between 1 and 150 characters' });
    }

    if (description.trim().length === 0 || description.length > 2000) {
      return res.status(400).json({ message: 'description must be between 1 and 2000 characters' });
    }

    const lat = Number(latitude);
    const lng = Number(longitude);

    if (Number.isNaN(lat) || Number.isNaN(lng)) {
      return res.status(400).json({ message: 'latitude and longitude must be valid numbers' });
    }

    // Find the department that handles this category
    const department = await Department.findOne({ categories: category, isActive: true });

    // Upload media if provided (req.files comes from multer)
    const uploadedMedia = await uploadMultipleToCloudinary(req.files, 'my-desh-civic/complaints');

    const complaintCode = await generateComplaintCode();

    const expectedResolutionDate = new Date();
    expectedResolutionDate.setDate(expectedResolutionDate.getDate() + DEFAULT_RESOLUTION_DAYS);

    const complaint = await Complaint.create({
      complaintCode,
      citizenId: req.user.id,
      category,
      title,
      description,
      location: {
        type: 'Point',
        coordinates: [lng, lat], // GeoJSON order: [longitude, latitude]
        address: address || '',
        ward: ward || '',
      },
      mediaUrls: uploadedMedia,
      assignedDepartment: department ? department._id : null,
      expectedResolutionDate,
      statusHistory: [
        {
          status: 'submitted',
          changedBy: req.user.id,
          note: 'Complaint submitted by citizen',
        },
      ],
    });

    return res.status(201).json({
      message: 'Complaint submitted successfully',
      complaint,
    });
  } catch (error) {
    return sendErrorResponse(res, error, 'Could not submit complaint. Please try again.');
  }
};

// GET /api/complaints/nearby?lat=..&lng=..&radiusKm=5&status=&category=
// Public feed of issues near a location - lets citizens discover and upvote
// complaints other than their own.
const getNearbyComplaints = async (req, res) => {
  try {
    const { lat, lng, radiusKm = 5, status, category, page = 1, limit = 20 } = req.query;

    if (lat === undefined || lng === undefined) {
      return res.status(400).json({ message: 'lat and lng query params are required' });
    }

    const latitude = Number(lat);
    const longitude = Number(lng);
    const radiusMeters = Number(radiusKm) * 1000;

    if (Number.isNaN(latitude) || Number.isNaN(longitude)) {
      return res.status(400).json({ message: 'lat and lng must be valid numbers' });
    }

    const filter = {
      location: {
        $near: {
          $geometry: { type: 'Point', coordinates: [longitude, latitude] },
          $maxDistance: radiusMeters,
        },
      },
    };

    if (status) filter.status = status;
    if (category) filter.category = category;

    const skip = (Number(page) - 1) * Number(limit);

    const complaints = await Complaint.find(filter)
      .select('-statusHistory') // Keep the public feed lightweight
      .populate('citizenId', 'name') // Only expose name, never mobile number publicly
      .populate('assignedDepartment', 'name')
      .skip(skip)
      .limit(Number(limit));

    // Mark which of these complaints the current citizen has already upvoted,
    // so the frontend can show the correct button state without a separate call.
    const complaintIds = complaints.map((c) => c._id);
    const myUpvotes = await Upvote.find({
      userId: req.user.id,
      complaintId: { $in: complaintIds },
    }).select('complaintId');
    const upvotedSet = new Set(myUpvotes.map((u) => u.complaintId.toString()));

    const complaintsWithVoteState = complaints.map((c) => ({
      ...c.toObject(),
      hasUpvoted: upvotedSet.has(c._id.toString()),
    }));

    return res.status(200).json({ count: complaintsWithVoteState.length, complaints: complaintsWithVoteState });
  } catch (error) {
    return sendErrorResponse(res, error, 'Could not fetch nearby complaints');
  }
};

// GET /api/complaints/mine
// Citizen's own complaints, most recent first. Includes full status history
// since this is the citizen's private tracking view.
const getMyComplaints = async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;

    const filter = { citizenId: req.user.id };
    if (status) filter.status = status;

    const skip = (Number(page) - 1) * Number(limit);

    const complaints = await Complaint.find(filter)
      .populate('assignedDepartment', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit));

    return res.status(200).json({ count: complaints.length, complaints });
  } catch (error) {
    return sendErrorResponse(res, error, 'Could not fetch your complaints');
  }
};

// GET /api/complaints/:id
// Full detail view including status history.
// Citizens can only view their own; admins can view any complaint in their department.
const getComplaintById = async (req, res) => {
  try {
    const complaint = await Complaint.findById(req.params.id)
      .populate('citizenId', 'name')
      .populate('assignedDepartment', 'name')
      .populate('assignedTo', 'name')
      .populate('statusHistory.changedBy', 'name role');

    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found' });
    }

    const isOwner = complaint.citizenId._id.toString() === req.user.id;
    const isAdminInDept =
      req.user.role === 'admin' &&
      complaint.assignedDepartment &&
      complaint.assignedDepartment._id.toString() === String(req.user.department);
    const isSuperadmin = req.user.role === 'superadmin';

    if (!isOwner && !isAdminInDept && !isSuperadmin) {
      return res.status(403).json({ message: 'You do not have access to this complaint' });
    }

    const myUpvote = await Upvote.findOne({ userId: req.user.id, complaintId: complaint._id });

    return res.status(200).json({
      complaint: {
        ...complaint.toObject(),
        hasUpvoted: !!myUpvote,
        isOwnComplaint: isOwner,
      },
    });
  } catch (error) {
    return sendErrorResponse(res, error, 'Could not fetch complaint');
  }
};

// POST /api/complaints/:id/upvote
// Citizen confirms/upvotes someone else's complaint.
// Relies on the unique (userId, complaintId) index on Upvote to block duplicates -
// even if two requests race, the database itself rejects the second one.
const upvoteComplaint = async (req, res) => {
  try {
    const complaintId = req.params.id;

    const complaint = await Complaint.findById(complaintId);
    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found' });
    }

    if (complaint.citizenId.toString() === req.user.id) {
      return res.status(400).json({ message: 'You cannot upvote your own complaint' });
    }

    try {
      await Upvote.create({ userId: req.user.id, complaintId });
    } catch (err) {
      if (err.code === 11000) {
        // Duplicate key - the unique index caught a repeat upvote attempt
        return res.status(409).json({ message: 'You have already upvoted this complaint' });
      }
      throw err;
    }

    const updated = await Complaint.findByIdAndUpdate(
      complaintId,
      { $inc: { upvoteCount: 1 } },
      { new: true }
    );

    return res.status(200).json({ message: 'Upvoted', upvoteCount: updated.upvoteCount });
  } catch (error) {
    return sendErrorResponse(res, error, 'Could not upvote complaint');
  }
};

// DELETE /api/complaints/:id/upvote
// Remove an upvote (citizen changed their mind)
const removeUpvote = async (req, res) => {
  try {
    const complaintId = req.params.id;

    const deleted = await Upvote.findOneAndDelete({ userId: req.user.id, complaintId });

    if (!deleted) {
      return res.status(404).json({ message: 'You have not upvoted this complaint' });
    }

    const updated = await Complaint.findByIdAndUpdate(
      complaintId,
      { $inc: { upvoteCount: -1 } },
      { new: true }
    );

    return res.status(200).json({ message: 'Upvote removed', upvoteCount: updated.upvoteCount });
  } catch (error) {
    return sendErrorResponse(res, error, 'Could not remove upvote');
  }
};

const VALID_STATUSES = [
  'submitted',
  'under_review',
  'in_progress',
  'resolved',
  'rejected',
  'escalated',
];

// PATCH /api/complaints/:id/status
// Admin updates a complaint's status. Every change is appended to statusHistory -
// this array is never edited or cleared, only appended to, which is what makes
// the audit trail trustworthy.
const updateComplaintStatus = async (req, res) => {
  try {
    const { status, note } = req.body;

    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({ message: `Status must be one of: ${VALID_STATUSES.join(', ')}` });
    }

    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found' });
    }

    // Admins can only update complaints in their own department
    if (
      req.user.role === 'admin' &&
      (!complaint.assignedDepartment ||
        complaint.assignedDepartment.toString() !== String(req.user.department))
    ) {
      return res.status(403).json({ message: 'This complaint is not assigned to your department' });
    }

    // Resolving requires proof photos - enforced here so the lifecycle
    // can't silently skip evidence of the fix.
    if (status === 'resolved' && (!req.body.resolutionProofUrls || req.body.resolutionProofUrls.length === 0)) {
      return res.status(400).json({ message: 'Resolution proof (photo) is required to mark as resolved' });
    }

    complaint.status = status;
    complaint.statusHistory.push({
      status,
      changedBy: req.user.id,
      note: note || '',
    });

    if (status === 'resolved' && req.body.resolutionProofUrls) {
      complaint.resolutionProof.push(
        ...req.body.resolutionProofUrls.map((url) => ({ url }))
      );
    }

    await complaint.save();

    return res.status(200).json({ message: 'Status updated', complaint });
  } catch (error) {
    return sendErrorResponse(res, error, 'Could not update status');
  }
};

// GET /api/complaints/department-queue
// Admin's queue, scoped to their own department, with the stat counts
// shown on the dashboard (new today, in progress, overdue, resolved).
const getDepartmentQueue = async (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user.role !== 'superadmin') {
      return res.status(403).json({ message: 'Admin access required' });
    }

    const { status, page = 1, limit = 20 } = req.query;
    const departmentFilter =
      req.user.role === 'admin' ? { assignedDepartment: req.user.department } : {};

    const baseFilter = { ...departmentFilter };
    if (status) baseFilter.status = status;

    const skip = (Number(page) - 1) * Number(limit);

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const [complaints, newToday, inProgress, overdue, resolvedLast30Days] = await Promise.all([
      Complaint.find(baseFilter)
        .select('-statusHistory')
        .populate('citizenId', 'name')
        .sort({ upvoteCount: -1, createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Complaint.countDocuments({ ...departmentFilter, createdAt: { $gte: startOfToday } }),
      Complaint.countDocuments({ ...departmentFilter, status: 'in_progress' }),
      Complaint.countDocuments({
        ...departmentFilter,
        status: { $nin: ['resolved', 'rejected'] },
        expectedResolutionDate: { $lt: new Date() },
      }),
      Complaint.countDocuments({
        ...departmentFilter,
        status: 'resolved',
        updatedAt: { $gte: thirtyDaysAgo },
      }),
    ]);

    return res.status(200).json({
      stats: { newToday, inProgress, overdue, resolvedLast30Days },
      count: complaints.length,
      complaints,
    });
  } catch (error) {
    return sendErrorResponse(res, error, 'Could not fetch department queue');
  }
};

// POST /api/complaints/upload-proof
// Admin uploads resolution proof photos and gets back Cloudinary URLs to
// include in the subsequent PATCH /:id/status call. Kept as a separate step
// (rather than bundled into updateComplaintStatus) so the admin UI can show
// the uploaded images before committing the status change.
const uploadResolutionProof = async (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user.role !== 'superadmin') {
      return res.status(403).json({ message: 'Admin access required' });
    }

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ message: 'At least one proof photo is required' });
    }

    const uploaded = await uploadMultipleToCloudinary(req.files, 'my-desh-civic/resolution-proof');
    const urls = uploaded.map((u) => u.url);

    return res.status(200).json({ urls });
  } catch (error) {
    return sendErrorResponse(res, error, 'Could not upload proof photos');
  }
};

module.exports = {
  createComplaint,
  getNearbyComplaints,
  getMyComplaints,
  getComplaintById,
  upvoteComplaint,
  removeUpvote,
  updateComplaintStatus,
  getDepartmentQueue,
  uploadResolutionProof,
};
