const mongoose = require('mongoose');

// Schema for tracking the next complaint ID counter
const counterSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    sequence: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const Counter = mongoose.model('Counter', counterSchema);

const generateComplaintCode = async () => {
  const year = new Date().getFullYear();
  const prefix = `MDC-${year}`;

  // Atomically increment the counter. This ensures even under concurrent requests,
  // each complaint gets a unique sequential number.
  const counter = await Counter.findByIdAndUpdate(
    prefix,
    { $inc: { sequence: 1 } },
    { new: true, upsert: true }
  );

  const code = `${prefix}-${String(counter.sequence).padStart(5, '0')}`;
  return code;
};

module.exports = { generateComplaintCode };
