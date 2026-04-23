const multer = require("multer");

const storage = multer.memoryStorage();
const upload = multer({ storage }).single("file");

exports.uploadFile = (req, res) => {
  upload(req, res, function (err) {
    if (err) {
      return res.status(500).json({ error: "Upload failed" });
    }

    // Later: OCR logic here
    res.json({ message: "File uploaded successfully" });
  });
};