const mongoose = require("mongoose");

const DatasetSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    columns: {
      type: [String],
      default: [],
    },
    rowCount: {
      type: Number,
      default: 0,
    },
    data: {
      type: [Object],
      default: [],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Dataset", DatasetSchema);
