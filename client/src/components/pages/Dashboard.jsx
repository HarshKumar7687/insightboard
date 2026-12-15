import React, { useCallback, useEffect, useMemo, useState } from "react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import Navbar from "../Navbar";
import CSVUploader from "../CSVUploader";
import ChartDisplay from "../ChartDisplay";
import DataTable from "../DataTable";
import {
  deleteDatasetById,
  fetchDatasets,
  getApiErrorMessage,
} from "../../api/client";
import { buildGroupedSeries, computeDatasetSummary, extractColumns } from "../../utils/dataAnalytics";
import "./Dashboard.css";

function Dashboard() {
  const [datasets, setDatasets] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);

  const loadWorkspace = useCallback(async (preferredId = "") => {
    setLoading(true);
    setError("");
    try {
      const list = await fetchDatasets();
      const validDatasets = list.filter((d) => Array.isArray(d?.data) && d.data.length > 0);
      setDatasets(validDatasets);

      if (validDatasets.length > 0) {
        const target =
          (preferredId && validDatasets.find((d) => d._id === preferredId)) ||
          validDatasets[validDatasets.length - 1];
        setSelectedId(target._id || "");
      } else {
        setSelectedId("");
      }
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load dashboard datasets."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const activeDataset = useMemo(
    () => datasets.find((d) => d._id === selectedId) || datasets[datasets.length - 1] || null,
    [datasets, selectedId]
  );

  const rawData = useMemo(() => {
    if (!Array.isArray(activeDataset?.data)) return [];
    return activeDataset.data.filter(
      (row) => row && typeof row === "object" && !Array.isArray(row) && Object.keys(row).length >= 1
    );
  }, [activeDataset]);

  const filteredData = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return rawData;
    return rawData.filter((row) =>
      Object.values(row).some((val) => val !== null && val !== undefined && String(val).toLowerCase().includes(query))
    );
  }, [rawData, search]);

  const summary = useMemo(() => computeDatasetSummary(filteredData), [filteredData]);
  const groupedPreview = useMemo(
    () => buildGroupedSeries(filteredData, { mode: "auto", sortBy: "value_desc" }),
    [filteredData]
  );

  const handleUploadSuccess = (createdDataset) => {
    if (!createdDataset) return;
    setDatasets((prev) => [...prev, createdDataset]);
    setSelectedId(createdDataset._id || "");
    setSearch("");
    setError("");
  };

  const handleDeleteDataset = async () => {
    if (!activeDataset?._id || deleting) return;
    setDeleting(true);
    try {
      await deleteDatasetById(activeDataset._id);
      const remaining = datasets.filter((d) => d._id !== activeDataset._id);
      setDatasets(remaining);
      setSelectedId(remaining.length ? remaining[remaining.length - 1]._id : "");
      setSearch("");
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to delete dataset."));
    } finally {
      setDeleting(false);
    }
  };

  const exportGroupedCSV = () => {
    if (!groupedPreview.groups.length) return;
    const header = `${groupedPreview.groupBy},${groupedPreview.resolvedMode === "count" ? "Count" : groupedPreview.valueColumn}\n`;
    const body = groupedPreview.groups
      .map((g) => `"${String(g.label).replace(/"/g, '""')}",${g.value}`)
      .join("\n");
    const blob = new Blob([header + body], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${(activeDataset?.name || "insightboard").replace(/\.[^.]+$/, "")}_grouped.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const exportPDF = () => {
    if (!filteredData.length) return;
    const doc = new jsPDF("p", "pt", "a4");
    const pageWidth = doc.internal.pageSize.getWidth();

    doc.setFontSize(18);
    doc.setTextColor(15, 23, 42);
    doc.text("InsightBoard Analytics Report", 40, 44);

    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    doc.text(
      `Dataset: ${activeDataset?.name || "Untitled"}  |  Rows: ${summary.rowCount}  |  Grouping: ${groupedPreview.reason}`,
      40,
      64
    );

    let currentY = 86;

    const canvasEl = document.querySelector(".chart-canvas-wrap canvas");
    if (canvasEl) {
      try {
        const imgData = canvasEl.toDataURL("image/png");
        const imgWidth = pageWidth - 80;
        const imgHeight = Math.min(240, (canvasEl.height * imgWidth) / canvasEl.width);
        doc.addImage(imgData, "PNG", 40, currentY, imgWidth, imgHeight);
        currentY += imgHeight + 24;
      } catch {
        // Continue with table export even if canvas capture fails
      }
    }

    autoTable(doc, {
      startY: currentY,
      head: [[groupedPreview.groupBy || "Group", groupedPreview.resolvedMode === "count" ? "Count" : groupedPreview.valueColumn]],
      body: groupedPreview.groups.slice(0, 25).map((g) => [g.label, String(g.value)]),
      styles: { fontSize: 9 },
      headStyles: { fillColor: [15, 23, 42] },
      margin: { left: 40, right: 40 },
    });

    const cols = extractColumns(filteredData);
    if (cols.length > 0) {
      doc.addPage();
      doc.setFontSize(13);
      doc.setTextColor(15, 23, 42);
      doc.text("Data Preview (First 100 Rows)", 40, 40);

      autoTable(doc, {
        startY: 56,
        head: [cols],
        body: filteredData.slice(0, 100).map((row) => cols.map((c) => String(row?.[c] ?? ""))),
        styles: { fontSize: 8 },
        headStyles: { fillColor: [30, 41, 59] },
        margin: { left: 40, right: 40 },
      });
    }

    doc.save("insightboard_report.pdf");
  };

  const detectedColumns = summary.analysis?.columns || [];

  return (
    <>
      <Navbar />
      <main className="dashboard-shell">
        <header className="dashboard-topbar">
          <div className="topbar-title-block">
            <div className="title-eyebrow-row">
              <span className="workspace-kicker">Workspace</span>
              {activeDataset?.name && <span className="active-file-pill">{activeDataset.name}</span>}
            </div>
            <h1>Analytics Dashboard</h1>
            <p>Upload spreadsheets, inspect automatic grouped trends, and export reports.</p>
          </div>

          <div className="topbar-actions">
            {datasets.length > 0 && (
              <div className="dataset-picker">
                <label htmlFor="dataset-select">Active Dataset</label>
                <div className="dataset-select-row">
                  <select
                    id="dataset-select"
                    value={activeDataset?._id || ""}
                    onChange={(e) => {
                      setSelectedId(e.target.value);
                      setSearch("");
                    }}
                  >
                    {[...datasets].reverse().map((ds) => (
                      <option key={ds._id} value={ds._id}>
                        {ds.name || "Untitled"} ({ds.data?.length || 0} rows)
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="danger-ghost-btn"
                    onClick={handleDeleteDataset}
                    disabled={deleting}
                    title="Delete active dataset"
                  >
                    {deleting ? "..." : "Delete"}
                  </button>
                </div>
              </div>
            )}

            {filteredData.length > 0 && (
              <div className="export-actions">
                <button type="button" className="secondary-action-btn" onClick={exportGroupedCSV}>
                  Export Grouped CSV
                </button>
                <button type="button" className="primary-action-btn" onClick={exportPDF}>
                  Export PDF Report
                </button>
              </div>
            )}
          </div>
        </header>

        {error && (
          <div className="dashboard-alert" role="alert">
            <span>{error}</span>
            <button type="button" onClick={() => loadWorkspace(selectedId)}>
              Retry
            </button>
          </div>
        )}

        <section className="kpi-bento-strip" aria-label="Dataset Metrics">
          <article className="kpi-bento-card kpi-cyan">
            <div className="kpi-card-top">
              <span className="kpi-label">Total Records</span>
              <span className="kpi-icon" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 6h16M4 12h16M4 18h10" strokeLinecap="round" />
                </svg>
              </span>
            </div>
            <strong className="kpi-value">{summary.rowCount.toLocaleString()}</strong>
            <span className="kpi-sub">{summary.columnCount} columns detected</span>
          </article>

          <article className="kpi-bento-card kpi-indigo">
            <div className="kpi-card-top">
              <span className="kpi-label">Unique {summary.primaryField || "Field 1"}</span>
              <span className="kpi-icon" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="9" cy="7" r="3" />
                  <path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" strokeLinecap="round" />
                  <path d="M17 11l2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            </div>
            <strong className="kpi-value">{summary.uniquePrimaryCount.toLocaleString()}</strong>
            <span className="kpi-sub">Distinct category groups</span>
          </article>

          <article className="kpi-bento-card kpi-emerald">
            <div className="kpi-card-top">
              <span className="kpi-label">Top Group (By Count)</span>
              <span className="kpi-icon" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 19h16M7 16V10m5 6V5m5 11v-7" strokeLinecap="round" />
                </svg>
              </span>
            </div>
            <strong className="kpi-value kpi-truncate" title={summary.topGroup?.label || ""}>
              {summary.topGroup ? summary.topGroup.label : "—"}
            </strong>
            <span className="kpi-sub">
              {summary.topGroup ? `${summary.topGroup.count} occurrences` : "Upload data to inspect"}
            </span>
          </article>

          <article className="kpi-bento-card kpi-amber">
            {summary.numericSummary ? (
              <>
                <div className="kpi-card-top">
                  <span className="kpi-label">Total ({summary.numericSummary.key})</span>
                  <span className="kpi-icon" aria-hidden="true">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M12 3v18M17 7H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                </div>
                <strong className="kpi-value">
                  {summary.numericSummary.total.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                </strong>
                <span className="kpi-sub">
                  Avg: {summary.numericSummary.average.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                </span>
              </>
            ) : (
              <>
                <div className="kpi-card-top">
                  <span className="kpi-label">Auto Graph Mode</span>
                  <span className="kpi-icon" aria-hidden="true">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z" strokeLinejoin="round" />
                    </svg>
                  </span>
                </div>
                <strong className="kpi-value">Frequency</strong>
                <span className="kpi-sub">2nd column is text — grouped by count</span>
              </>
            )}
          </article>
        </section>

        <section className="ingest-schema-grid">
          <div className="surface-card">
            <CSVUploader onUploadSuccess={handleUploadSuccess} />
          </div>

          <div className="surface-card schema-overview-card">
            <div className="schema-header">
              <div>
                <h3>Schema &amp; Grouping Summary</h3>
                <p>Detected fields and automatic aggregation behavior for the active dataset.</p>
              </div>
            </div>

            {detectedColumns.length > 0 ? (
              <div className="schema-body">
                <div className="schema-columns-list">
                  {detectedColumns.map((col, idx) => {
                    const meta = summary.analysis.columnMeta[col];
                    return (
                      <div key={col} className="schema-col-row">
                        <div className="schema-col-left">
                          <span className="col-order">F{idx + 1}</span>
                          <span className="col-name">{col}</span>
                        </div>
                        <div className="schema-col-right">
                          <span className="col-unique">{meta?.uniqueCount || 0} unique</span>
                          <span className={`col-type-badge ${meta?.isNumeric ? "is-num" : "is-text"}`}>
                            {meta?.isNumeric ? "Numeric" : "Text"}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="schema-rule-note">
                  <strong>Active Rule:</strong> {groupedPreview.reason}
                </div>
              </div>
            ) : (
              <div className="schema-empty">
                <p>Upload a CSV or Excel file, or load a sample dataset to inspect column types and grouping rules.</p>
              </div>
            )}
          </div>
        </section>

        {loading ? (
          <section className="surface-card empty-workspace">
            <div className="spinner" />
            <p>Loading datasets...</p>
          </section>
        ) : rawData.length > 0 ? (
          <>
            <section className="surface-card chart-section">
              <ChartDisplay data={filteredData} datasetName={activeDataset?.name} />
            </section>

            <section className="surface-card table-section">
              <div className="table-section-header">
                <div>
                  <h2>Data Explorer</h2>
                  <p>Search across all columns or click any column header to sort.</p>
                </div>

                <div className="search-input-wrap">
                  <input
                    type="text"
                    className="search-input"
                    placeholder="Filter rows by keyword..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                  {search && (
                    <button
                      type="button"
                      className="search-clear-btn"
                      onClick={() => setSearch("")}
                      aria-label="Clear search"
                    >
                      ×
                    </button>
                  )}
                </div>
              </div>

              <DataTable data={filteredData} totalRowsCount={rawData.length} />
            </section>
          </>
        ) : (
          <section className="surface-card empty-workspace">
            <h3>No dataset loaded yet</h3>
            <p>
              Upload a CSV or Excel file above, or click <strong>+ Category Count Sample</strong> to explore automatic
              grouped charts right away.
            </p>
          </section>
        )}
      </main>
    </>
  );
}

export default Dashboard;
