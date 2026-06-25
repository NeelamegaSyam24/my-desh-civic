const mongoose = require('mongoose');

const departmentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    // Maps complaint categories to this department.
    // e.g. Roads department handles ['pothole', 'road_damage', 'footpath']
    categories: [
      {
        type: String,
        required: true,
      },
    ],

    city: {
      type: String,
      trim: true,
      default: '',
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Department', departmentSchema);
