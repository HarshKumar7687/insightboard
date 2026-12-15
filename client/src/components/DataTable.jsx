import React, { useEffect, useMemo, useState } from "react";
import { extractColumns, parseNumericValue } from "../utils/dataAnalytics";
import "./DataTable.css";

const DataTable = ({ data = [], totalRowsCount }) => {
  const [sortConfig, setSortConfig] = useState({ key: "", direction: "none" });
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);

  const headers = useMemo(() => extractColumns(data), [data]);
  const headersKey = headers.join("|");

  // Reset pagination when filtered rows change
  useEffect(() => {
    setPage(1);
  }, [data.length, headersKey]);

  const sortedRows = useMemo(() => {
    if (!sortConfig.key || sortConfig.direction === "none") {
      return data;
    }

    const factor = sortConfig.direction === "asc" ? 1 : -1;
    return [...data].sort((a, b) => {
      const rawA = a?.[sortConfig.key];
      const rawB = b?.[sortConfig.key];
      const numA = parseNumericValue(rawA);
      const numB = parseNumericValue(rawB);

      if (numA !== null && numB !== null) {
        return (numA - numB) * factor;
      }

      const strA = rawA === undefined || rawA === null ? "" : String(rawA);
      const strB = rawB === undefined || rawB === null ? "" : String(rawB);
      return strA.localeCompare(strB, undefined, { numeric: true, sensitivity: "base" }) * factor;
    });
  }, [data, sortConfig]);

  const totalPages = Math.max(1, Math.ceil(sortedRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageStart = (safePage - 1) * pageSize;
  const visibleRows = sortedRows.slice(pageStart, pageStart + pageSize);

  const toggleSort = (col) => {
    setSortConfig((prev) => {
      if (prev.key !== col) return { key: col, direction: "asc" };
      if (prev.direction === "asc") return { key: col, direction: "desc" };
      return { key: "", direction: "none" };
    });
  };

  if (!data.length || !headers.length) {
    return (
      <div className="table-empty-state">
        <p>No matching records found. Try adjusting your search query or uploading a dataset.</p>
      </div>
    );
  }

  return (
    <div className="table-wrapper">
      <div className="table-meta-bar">
        <span className="table-count">
          Showing <strong>{pageStart + 1}</strong>–
          <strong>{Math.min(pageStart + pageSize, sortedRows.length)}</strong> of{" "}
          <strong>{sortedRows.length}</strong> rows
          {typeof totalRowsCount === "number" && totalRowsCount !== sortedRows.length
            ? ` (filtered from ${totalRowsCount})`
            : ""}
        </span>

        <label className="page-size-select">
          <span>Rows per page</span>
          <select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
        </label>
      </div>

      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              <th className="row-index-col">#</th>
              {headers.map((h) => {
                const isActive = sortConfig.key === h && sortConfig.direction !== "none";
                const arrow = !isActive ? "⇅" : sortConfig.direction === "asc" ? "↑" : "↓";
                return (
                  <th key={h} onClick={() => toggleSort(h)} className={isActive ? "sorted" : ""}>
                    <span className="th-inner">
                      <span>{h}</span>
                      <span className="sort-indicator">{arrow}</span>
                    </span>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((row, idx) => (
              <tr key={pageStart + idx}>
                <td className="row-index-col">{pageStart + idx + 1}</td>
                {headers.map((h) => {
                  const val = row?.[h];
                  const isNum = parseNumericValue(val) !== null;
                  return (
                    <td key={h} className={isNum ? "num-cell" : ""}>
                      {val !== undefined && val !== null && val !== "" ? String(val) : "—"}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="table-pagination">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Previous
          </button>
          <span className="page-indicator">
            Page <strong>{safePage}</strong> of <strong>{totalPages}</strong>
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};

export default DataTable;
