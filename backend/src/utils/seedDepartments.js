require('dotenv').config();
const mongoose = require('mongoose');
const Department = require('../models/Department');
const connectDB = require('../config/db');

const seedDepartments = async () => {
  try {
    await connectDB();

    // Clear existing departments
    await Department.deleteMany({});

    const departments = [
      {
        name: 'Roads & Infrastructure',
        categories: ['pothole', 'road_damage', 'footpath'],
        city: 'Chennai',
        isActive: true,
      },
      {
        name: 'Electricity & Street Lights',
        categories: ['streetlight'],
        city: 'Chennai',
        isActive: true,
      },
      {
        name: 'Water Supply',
        categories: ['water_supply'],
        city: 'Chennai',
        isActive: true,
      },
      {
        name: 'Sanitation & Drainage',
        categories: ['drainage', 'sewage', 'garbage'],
        city: 'Chennai',
        isActive: true,
      },
    ];

    await Department.insertMany(departments);
    console.log('Departments seeded successfully');
    process.exit(0);
  } catch (error) {
    console.error('Seed error:', error);
    process.exit(1);
  }
};

seedDepartments();
