// Translates a caught error into an appropriate HTTP status + message.
// Used by controllers so a Mongoose ValidationError (bad enum, maxlength,
// etc.) or CastError (malformed ObjectId) returns a clean 400 instead of
// an opaque 500 - these are client input problems, not server failures.
const sendErrorResponse = (res, error, fallbackMessage) => {
  if (error.name === 'ValidationError') {
    const firstError = Object.values(error.errors)[0];
    return res.status(400).json({ message: firstError?.message || 'Invalid input' });
  }

  if (error.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid ID format' });
  }

  if (error.code === 11000) {
    return res.status(409).json({ message: 'This record already exists' });
  }

  console.error(fallbackMessage, error);
  return res.status(500).json({ message: fallbackMessage });
};

module.exports = { sendErrorResponse };
