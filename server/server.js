const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const path = require("path");
const dotenv = require("dotenv");
const csvRoutes = require("./routes/csvRoutes");
const authRoutes = require("./routes/authRoutes");
const { isMongoReady } = require("./utils/storage");

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: "15mb" }));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.get("/api/health", (req, res) => {
  const dbConnected = isMongoReady();
  res.status(200).json({
    status: "ok",
    dbConnected,
    storageMode: dbConnected ? "mongodb" : "local-file",
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/csv", csvRoutes);
app.use("/api/auth", authRoutes);

// Global error handler (including multer upload errors)
app.use((err, req, res, next) => {
  if (err && err.code === "LIMIT_FILE_SIZE") {
    return res.status(400).json({ message: "File exceeds the 15MB size limit." });
  }
  console.error("Unhandled server error:", err);
  res.status(500).json({ message: err?.message || "Internal server error." });
});

const PORT = process.env.PORT || 5000;

if (process.env.MONGO_URL) {
  mongoose
    .connect(process.env.MONGO_URL, { serverSelectionTimeoutMS: 4000 })
    .then(() => {
      console.log("MongoDB connected");
    })
    .catch((err) => {
      console.warn("MongoDB unavailable, using local JSON file storage fallback:", err.message);
    });
} else {
  console.log("MONGO_URL not set, using local JSON file storage.");
}

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
