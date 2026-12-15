import React, { useRef, useState } from "react";
import { getApiErrorMessage, saveJsonDataset, uploadDatasetFile } from "../api/client";
import "./CSVUploader.css";

const SAMPLE_FREQUENCY_ROWS = [
  ...Array.from({ length: 20 }, (_, idx) => ({
    Department: "Engineering",
    Location: idx % 2 === 0 ? "Pune" : "Bengaluru",
    Shift: idx % 3 === 0 ? "Morning" : "General",
  })),
  ...Array.from({ length: 14 }, (_, idx) => ({
    Department: "Marketing",
    Location: idx % 2 === 0 ? "Mumbai" : "Delhi",
    Shift: "General",
  })),
  ...Array.from({ length: 11 }, () => ({
    Department: "Operations",
    Location: "Jamshedpur",
    Shift: "Morning",
  })),
  ...Array.from({ length: 8 }, () => ({
    Department: "Design",
    Location: "Pune",
    Shift: "General",
  })),
  ...Array.from({ length: 6 }, () => ({
    Department: "Support",
    Location: "Hyderabad",
    Shift: "Evening",
  })),
  ...Array.from({ length: 4 }, () => ({
    Department: "Finance",
    Location: "Mumbai",
    Shift: "General",
  })),
];

const SAMPLE_SALES_ROWS = [
  { Region: "North", Revenue: 48500, Units: 320, Quarter: "Q1" },
  { Region: "North", Revenue: 52300, Units: 345, Quarter: "Q2" },
  { Region: "West", Revenue: 61200, Units: 410, Quarter: "Q1" },
  { Region: "West", Revenue: 59400, Units: 398, Quarter: "Q2" },
  { Region: "South", Revenue: 44100, Units: 290, Quarter: "Q1" },
  { Region: "South", Revenue: 47900, Units: 318, Quarter: "Q2" },
  { Region: "East", Revenue: 38200, Units: 240, Quarter: "Q1" },
  { Region: "East", Revenue: 41800, Units: 275, Quarter: "Q2" },
];

const formatBytes = (bytes) => {
  if (!bytes) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const CSVUploader = ({ onUploadSuccess, compact = false }) => {
  const [file, setFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [status, setStatus] = useState({ type: "", message: "" });
  const inputRef = useRef(null);

  const handleFileSelect = (selected) => {
    if (!selected) return;
    setFile(selected);
    setStatus({ type: "", message: "" });
  };

  const handleUpload = async () => {
    if (!file) {
      setStatus({ type: "error", message: "Please select or drop a CSV or Excel file first." });
      return;
    }

    setUploading(true);
    setStatus({ type: "", message: "" });
    try {
      const created = await uploadDatasetFile(file);
      setFile(null);
      if (inputRef.current) inputRef.current.value = "";
      setStatus({
        type: "success",
        message: `Uploaded "${created.name}" (${created.data?.length || 0} rows).`,
      });
      onUploadSuccess?.(created);
    } catch (err) {
      setStatus({ type: "error", message: getApiErrorMessage(err, "Upload failed.") });
    } finally {
      setUploading(false);
    }
  };

  const handleSampleLoad = async (sampleType) => {
    setUploading(true);
    setStatus({ type: "", message: "" });
    try {
      const isFrequency = sampleType === "frequency";
      const created = await saveJsonDataset(
        isFrequency ? "department_logs_sample.csv" : "regional_sales_sample.csv",
        isFrequency ? SAMPLE_FREQUENCY_ROWS : SAMPLE_SALES_ROWS
      );
      setStatus({
        type: "success",
        message: `Loaded sample "${created.name}" (${created.data?.length || 0} rows).`,
      });
      onUploadSuccess?.(created);
    } catch (err) {
      setStatus({ type: "error", message: getApiErrorMessage(err, "Failed to load sample.") });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className={`uploader-card ${compact ? "uploader-compact" : ""}`}>
      <div className="uploader-header">
        <div>
          <h3>Import Dataset</h3>
          <p>Upload CSV or Excel spreadsheets (.csv, .xlsx, .xls)</p>
        </div>
        <div className="sample-actions">
          <button
            type="button"
            className="sample-btn"
            disabled={uploading}
            onClick={() => handleSampleLoad("frequency")}
            title="Load a categorical dataset grouped by count"
          >
            + Category Count Sample
          </button>
          <button
            type="button"
            className="sample-btn"
            disabled={uploading}
            onClick={() => handleSampleLoad("sales")}
            title="Load a numeric regional sales dataset"
          >
            + Sales Sample
          </button>
        </div>
      </div>

      <div
        className={`dropzone ${dragActive ? "is-dragging" : ""} ${file ? "has-file" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          if (e.dataTransfer.files?.[0]) {
            handleFileSelect(e.dataTransfer.files[0]);
          }
        }}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".csv, .xlsx, .xls, .xlsm, .xlsb, text/csv, application/vnd.ms-excel, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          onChange={(e) => handleFileSelect(e.target.files?.[0])}
          className="hidden-file-input"
        />

        <div className="dropzone-icon" aria-hidden="true">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M12 16V4m0 0l-4 4m4-4l4 4" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2" strokeLinecap="round" />
          </svg>
        </div>

        {file ? (
          <div className="dropzone-file-info">
            <strong>{file.name}</strong>
            <span>{formatBytes(file.size)} • Ready to upload</span>
          </div>
        ) : (
          <div className="dropzone-prompt">
            <strong>Drop your spreadsheet here</strong> or <span className="browse-link">browse files</span>
          </div>
        )}
      </div>

      <div className="uploader-footer">
        <button
          type="button"
          className="upload-submit-btn"
          onClick={handleUpload}
          disabled={uploading || !file}
        >
          {uploading ? "Uploading & Parsing..." : "Upload & Analyze"}
        </button>

        {status.message && (
          <p className={`upload-status ${status.type === "error" ? "is-error" : "is-success"}`}>
            {status.message}
          </p>
        )}
      </div>
    </div>
  );
};

export default CSVUploader;
