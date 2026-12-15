const fs = require("fs");
const path = require("path");
const csv = require("csv-parser");
const XLSX = require("xlsx");
const { datasetStore } = require("../utils/storage");

const EXCEL_EXTENSIONS = new Set([".xlsx", ".xls", ".xlsm", ".xlsb"]);

const removeTempFile = (filePath) => {
  if (!filePath) return;
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch (err) {
    console.warn("Temp file cleanup warning:", err.message);
  }
};

// Normalize header keys (strip BOM, trim) and filter out completely empty rows
const normalizeRows = (rows) => {
  if (!Array.isArray(rows)) return [];

  const normalized = [];
  for (const row of rows) {
    if (!row || typeof row !== "object" || Array.isArray(row)) continue;

    const cleanRow = {};
    let hasValue = false;

    for (const [rawKey, rawVal] of Object.entries(row)) {
      const key = String(rawKey).replace(/^\uFEFF/, "").trim();
      if (!key) continue;

      const value =
        typeof rawVal === "string"
          ? rawVal.trim()
          : rawVal === undefined || rawVal === null
            ? ""
            : rawVal;

      if (value !== "") {
        hasValue = true;
      }
      cleanRow[key] = value;
    }

    if (hasValue && Object.keys(cleanRow).length >= 1) {
      normalized.push(cleanRow);
    }
  }

  return normalized;
};

const extractColumns = (rows) => {
  const colSet = new Set();
  for (const row of rows) {
    for (const key of Object.keys(row)) {
      colSet.add(key);
    }
  }
  return Array.from(colSet);
};

exports.uploadCSV = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: "Please select a CSV or Excel file to upload." });
  }

  const ext = path.extname(req.file.originalname).toLowerCase();

  if (ext === ".csv") {
    const results = [];
    fs.createReadStream(req.file.path)
      .pipe(
        csv({
          mapHeaders: ({ header }) => String(header).replace(/^\uFEFF/, "").trim(),
        })
      )
      .on("data", (data) => results.push(data))
      .on("error", (err) => {
        removeTempFile(req.file.path);
        console.error("CSV parse error:", err);
        res.status(400).json({ message: "Failed to parse CSV file." });
      })
      .on("end", async () => {
        try {
          const cleaned = normalizeRows(results);
          if (cleaned.length === 0) {
            removeTempFile(req.file.path);
            return res.status(400).json({ message: "Uploaded CSV has no valid rows." });
          }

          const columns = extractColumns(cleaned);
          const dataset = await datasetStore.create({
            name: req.file.originalname,
            columns,
            rowCount: cleaned.length,
            data: cleaned,
          });

          removeTempFile(req.file.path);
          res.status(201).json(dataset);
        } catch (err) {
          removeTempFile(req.file.path);
          console.error("Error saving CSV dataset:", err);
          res.status(500).json({ message: "Failed to save dataset." });
        }
      });
  } else if (EXCEL_EXTENSIONS.has(ext)) {
    try {
      const workbook = XLSX.readFile(req.file.path);
      const sheetName = workbook.SheetNames[0];
      if (!sheetName) {
        removeTempFile(req.file.path);
        return res.status(400).json({ message: "Excel workbook contains no sheets." });
      }

      const jsonData = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], { defval: "" });
      const cleaned = normalizeRows(jsonData);

      if (cleaned.length === 0) {
        removeTempFile(req.file.path);
        return res.status(400).json({ message: "Uploaded Excel sheet has no valid rows." });
      }

      const columns = extractColumns(cleaned);
      const dataset = await datasetStore.create({
        name: req.file.originalname,
        columns,
        rowCount: cleaned.length,
        data: cleaned,
      });

      removeTempFile(req.file.path);
      res.status(201).json(dataset);
    } catch (err) {
      removeTempFile(req.file.path);
      console.error("Excel parse error:", err);
      res.status(500).json({ message: "Failed to parse Excel file." });
    }
  } else {
    removeTempFile(req.file.path);
    return res.status(400).json({
      message: "Unsupported file type. Please upload a .csv, .xlsx, .xls, .xlsm, or .xlsb file.",
    });
  }
};

exports.saveJsonDataset = async (req, res) => {
  try {
    const { name, data } = req.body || {};
    const cleaned = normalizeRows(data);

    if (!name || typeof name !== "string" || cleaned.length === 0) {
      return res.status(400).json({ message: "Dataset name and non-empty data rows are required." });
    }

    const columns = extractColumns(cleaned);
    const dataset = await datasetStore.create({
      name: name.trim(),
      columns,
      rowCount: cleaned.length,
      data: cleaned,
    });

    res.status(201).json(dataset);
  } catch (err) {
    console.error("Error saving JSON dataset:", err);
    res.status(500).json({ message: "Failed to save dataset." });
  }
};

exports.getDatasets = async (req, res) => {
  try {
    const datasets = await datasetStore.list();
    res.status(200).json(datasets);
  } catch (err) {
    console.error("Error fetching datasets:", err);
    res.status(500).json({ message: "Failed to fetch datasets." });
  }
};

exports.getDatasetById = async (req, res) => {
  try {
    const dataset = await datasetStore.findById(req.params.id);
    if (!dataset) {
      return res.status(404).json({ message: "Dataset not found." });
    }
    res.status(200).json(dataset);
  } catch (err) {
    console.error("Error fetching dataset:", err);
    res.status(400).json({ message: "Invalid dataset ID." });
  }
};

exports.deleteDataset = async (req, res) => {
  try {
    const deleted = await datasetStore.deleteById(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: "Dataset not found." });
    }
    res.status(200).json({ message: "Dataset deleted successfully.", id: req.params.id });
  } catch (err) {
    console.error("Error deleting dataset:", err);
    res.status(400).json({ message: "Failed to delete dataset." });
  }
};
