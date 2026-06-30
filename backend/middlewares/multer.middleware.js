const multer = require("multer");
const path = require("path");

// Disk storage — legacy, used by routes that need a file path (e.g. Cloudinary disk-based upload)
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join(__dirname, "../uploads"))
  },
  filename: function (req, file, cb) {
    cb(null, file.originalname)
  }
})

const upload = multer({ 
    storage: storage,
})

// Memory storage — used by the enhanced issue creation endpoint
// Keeps file buffers in RAM for direct base64 encoding (Gemini AI) + Cloudinary stream upload
const memoryUpload = multer({ storage: multer.memoryStorage() }).fields([
  { name: 'file',  maxCount: 1 },   // primary image (camera capture or file upload)
  { name: 'audio', maxCount: 1 },  // optional voice note
]);

module.exports = { upload, memoryUpload };