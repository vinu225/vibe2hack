const cloudinary = require('cloudinary').v2;
require('dotenv').config();
const fs = require("fs");
const streamifier = require("streamifier");

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Upload from disk path (legacy — used by existing disk-storage routes)
const uploadOnCloudinary = async (localFilePath) => {
  try {     
    if (!localFilePath) return null;
    const response = await cloudinary.uploader.upload(localFilePath, {
      resource_type: "auto",
    });

    fs.unlink(localFilePath, (err) => {
      if (err) console.error("Error deleting local file:", err);
    });

    return response;

  } catch (e) {
    fs.unlink(localFilePath, (err) => {
      if (err) console.error("Error deleting local file:", err);
    });  
    console.error("Cloudinary error:", e);
    return null;
  }
};

// Upload directly from an in-memory Buffer (used by memory-storage multer routes)
const uploadFromBuffer = (buffer) => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      { resource_type: "auto" },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );
    streamifier.createReadStream(buffer).pipe(uploadStream);
  });
};

module.exports = { uploadOnCloudinary, uploadFromBuffer };
