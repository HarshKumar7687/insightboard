const express = require("express");
const fs = require("fs");
const path = require("path");
const multer = require("multer");
const {
  uploadCSV,
  saveJsonDataset,
  getDatasets,
  getDatasetById,
  deleteDataset,
} = require("../controllers/csvController");

const router = express.Router();

const uploadsDir = path.join(__dirname, "..", "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const upload = multer({
  dest: uploadsDir,
  limits: { fileSize: 15 * 1024 * 1024 },
});

router.post("/upload", upload.single("file"), uploadCSV);
router.post("/json", saveJsonDataset);
router.get("/", getDatasets);
router.get("/:id", getDatasetById);
router.delete("/:id", deleteDataset);

module.exports = router;
