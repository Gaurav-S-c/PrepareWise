
import multer from "multer";

const MAX_RECORDING_SIZE = 50 * 1024 * 1024;

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: MAX_RECORDING_SIZE,
    files: 1,
  },

  fileFilter: (req, file, callback) => {
  console.log("Uploaded recording details:", {
    mimetype: file.mimetype,
    originalname: file.originalname,
  });

  if (!file.mimetype.startsWith("video/webm")) {
    return callback(
      new Error("Only WebM interview recordings are supported.")
    );
  }

  callback(null, true);
},
});

export default upload;
