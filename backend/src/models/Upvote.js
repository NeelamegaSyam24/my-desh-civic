const mongoose = require('mongoose');

const upvoteSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    complaintId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Complaint',
      required: true,
    },
  },
  { timestamps: true }
);

// One upvote per user per complaint.
// If a user tries to upvote the same complaint twice, the database rejects it.
upvoteSchema.index({ userId: 1, complaintId: 1 }, { unique: true });

module.exports = mongoose.model('Upvote', upvoteSchema);
