const cloudinary = require('../config/cloudinary');

// Uploads a single file buffer (from multer memoryStorage) to Cloudinary.
// Returns { url, type } where type is 'photo' or 'video'.
const uploadBufferToCloudinary = (file, folder) => {
  return new Promise((resolve, reject) => {
    const resourceType = file.mimetype.startsWith('video') ? 'video' : 'image';

    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: resourceType,
        // Reasonable size cap so a single huge video doesn't balloon storage costs
        transformation:
          resourceType === 'image' ? [{ width: 1600, crop: 'limit', quality: 'auto' }] : undefined,
      },
      (error, result) => {
        if (error) return reject(error);
        resolve({
          url: result.secure_url,
          type: resourceType === 'video' ? 'video' : 'photo',
        });
      }
    );

    uploadStream.end(file.buffer);
  });
};

// Uploads multiple files in parallel and returns their Cloudinary results.
const uploadMultipleToCloudinary = async (files, folder) => {
  if (!files || files.length === 0) return [];
  return Promise.all(files.map((file) => uploadBufferToCloudinary(file, folder)));
};

module.exports = { uploadBufferToCloudinary, uploadMultipleToCloudinary };
