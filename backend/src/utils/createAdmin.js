/**
 * Admin provisioning script.
 *
 * Creating admin accounts is intentionally NOT an API endpoint - that would
 * let any authenticated citizen attempt to self-promote or let a leaked
 * token be used to mint new officials. Provisioning is a deliberate,
 * out-of-band action performed by whoever controls the server/database.
 *
 * Usage:
 *   node src/utils/createAdmin.js <mobileNumber> <name> <departmentName> [city]
 *
 * Example:
 *   node src/utils/createAdmin.js 9876543210 "Priya Kumar" Roads Chennai
 *
 * Run `npm run seed` first so departments exist before provisioning admins.
 */

require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Department = require('../models/Department');

async function main() {
  const [mobileNumber, name, departmentName, city] = process.argv.slice(2);

  if (!mobileNumber || !name || !departmentName) {
    console.error('Usage: node src/utils/createAdmin.js <mobileNumber> <name> <departmentName> [city]');
    process.exit(1);
  }

  if (!/^[6-9]\d{9}$/.test(mobileNumber)) {
    console.error('Error: mobileNumber must be a valid 10-digit Indian mobile number');
    process.exit(1);
  }

  await connectDB();

  try {
    const departments = await Department.find().select('name');
    const department = departments.find(
      (d) => d.name.toLowerCase() === departmentName.toLowerCase()
    ) || departments.find(
      (d) => d.name.toLowerCase().includes(departmentName.toLowerCase())
    );

    if (!department) {
      console.error(`Error: department "${departmentName}" not found. Run "npm run seed" first, or check spelling.`);
      console.error('Available departments:', departments.map((d) => d.name).join(', '));
      process.exit(1);
    }

    let user = await User.findOne({ mobileNumber });

    if (user) {
      user.role = 'admin';
      user.name = name;
      user.department = department._id;
      user.city = city || user.city;
      user.isVerified = true;
      await user.save();
      console.log(`Updated existing user ${mobileNumber} to admin in ${department.name} department.`);
    } else {
      user = await User.create({
        mobileNumber,
        name,
        role: 'admin',
        department: department._id,
        city: city || '',
        isVerified: true,
      });
      console.log(`Created new admin ${mobileNumber} (${name}) in ${department.name} department.`);
    }

    console.log('\nThis official can now log in to the admin portal using OTP on this mobile number.');
  } catch (error) {
    console.error('Failed to provision admin:', error.message);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
  }
}

main();
