const multer = require('multer');

// Files are held in memory briefly, then streamed to Cloudinary.
// We never write uploads to local disk - removes an entire class of
// path-traversal / disk-fill attack surface.
const storage = multer.memoryStorage();

const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'video/mp4',
  'video/quicktime', // .mov
];

const MAX_FILE_SIZE_MB = 25;
const MAX_FILES_PER_COMPLAINT = 4;

const fileFilter = (req, file, cb) => {
  if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    return cb(new Error('Only JPEG, PNG, WEBP images or MP4/MOV videos are allowed'), false);
  }
  cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE_MB * 1024 * 1024,
    files: MAX_FILES_PER_COMPLAINT,
  },
});

module.exports = { upload, MAX_FILE_SIZE_MB, MAX_FILES_PER_COMPLAINT };
