const jwt = require('jsonwebtoken');

// Admin/superadmin tokens carry more sensitive capability (changing official
// records, viewing citizen data) so they expire sooner than citizen tokens,
// which stay long-lived for convenience on a low-friction civic app.
const ADMIN_TOKEN_TTL = '8h';
const CITIZEN_TOKEN_TTL = process.env.JWT_EXPIRES_IN || '30d';

const generateToken = (user) => {
  const isOfficial = user.role === 'admin' || user.role === 'superadmin';

  return jwt.sign(
    {
      id: user._id,
      role: user.role,
      department: user.department || null,
    },
    process.env.JWT_SECRET,
    { expiresIn: isOfficial ? ADMIN_TOKEN_TTL : CITIZEN_TOKEN_TTL }
  );
};

module.exports = { generateToken };
