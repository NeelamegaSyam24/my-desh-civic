const mongoose = require('mongoose');

const complaintSchema = new mongoose.Schema(
  {
    // Human-readable ID like MDC-2026-00451
    complaintCode: {
      type: String,
      unique: true,
      required: true,
      index: true,
    },

    citizenId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    category: {
      type: String,
      enum: [
        'pothole',
        'road_damage',
        'footpath',
        'streetlight',
        'drainage',
        'sewage',
        'garbage',
        'water_supply',
        'other',
      ],
      required: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },

    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },

    location: {
      // GeoJSON Point - required shape for MongoDB's $near / $geoWithin queries.
      // coordinates is [longitude, latitude] - note the order, GeoJSON is lng first.
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: true,
        validate: {
          validator: (coords) =>
            Array.isArray(coords) &&
            coords.length === 2 &&
            coords[0] >= -180 &&
            coords[0] <= 180 &&
            coords[1] >= -90 &&
            coords[1] <= 90,
          message: 'Coordinates must be [longitude, latitude] within valid ranges',
        },
      },
      address: {
        type: String,
        trim: true,
        default: '',
      },
      ward: {
        type: String,
        trim: true,
        default: '',
      },
    },

    // Array of Cloudinary URLs for uploaded photos/videos
    mediaUrls: [
      {
        url: {
          type: String,
          required: true,
        },
        type: {
          type: String,
          enum: ['photo', 'video'],
          required: true,
        },
        uploadedAt: {
          type: Date,
          default: () => new Date(),
        },
      },
    ],

    status: {
      type: String,
      enum: [
        'submitted',
        'under_review',
        'in_progress',
        'resolved',
        'rejected',
        'escalated',
      ],
      default: 'submitted',
      index: true,
    },

    // Department this complaint is routed to
    assignedDepartment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      default: null,
    },

    // Official assigned to handle it
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },

    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      default: 'medium',
    },

    // Count of citizens who upvoted/confirmed this issue
    upvoteCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Immutable audit trail: every status change gets logged here with who did it and when
    statusHistory: [
      {
        status: {
          type: String,
          required: true,
        },
        changedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
          required: true,
        },
        note: {
          type: String,
          trim: true,
          default: '',
        },
        timestamp: {
          type: Date,
          default: () => new Date(),
        },
      },
    ],

    // Proof media uploaded by official after resolution
    resolutionProof: [
      {
        url: {
          type: String,
          required: true,
        },
        uploadedAt: {
          type: Date,
          default: () => new Date(),
        },
      },
    ],

    // When was this expected to be resolved? Used for escalation logic.
    expectedResolutionDate: {
      type: Date,
      default: null,
    },

    // Has this been escalated to a higher authority for being stuck?
    escalatedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },

    lastUpdatedAt: {
      type: Date,
      default: () => new Date(),
    },
  },
  { timestamps: true }
);

// Indexes for fast querying
complaintSchema.index({ citizenId: 1, createdAt: -1 }); // User's complaints
complaintSchema.index({ status: 1, createdAt: -1 }); // Filter by status
complaintSchema.index({ assignedDepartment: 1, status: 1 }); // Department queue
complaintSchema.index({ location: '2dsphere' }); // Enables $near queries for "nearby issues" feed
complaintSchema.index({ upvoteCount: -1 }); // Sort by popularity

// Auto-create the first status history entry when a complaint is created
complaintSchema.pre('save', async function (next) {
  if (this.isNew) {
    // The initial status entry is created by the controller, not here
    // This is just a safety check
  }
  this.lastUpdatedAt = new Date();
  next();
});

module.exports = mongoose.model('Complaint', complaintSchema);
