import React, { useEffect, useMemo, useState } from "react";
import { Bar, Doughnut, Line } from "react-chartjs-2";
import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  DoughnutController,
  Filler,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Title,
  Tooltip,
} from "chart.js";
import { fetchDatasets } from "../api/client";
import { analyzeColumns, buildGroupedSeries } from "../utils/dataAnalytics";
import "./ChartDisplay.css";

ChartJS.register(
  BarController,
  LineController,
  DoughnutController,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  CategoryScale,
  LinearScale,
  Filler,
  Title,
  Tooltip,
  Legend
);

const PALETTE = [
  "#38bdf8",
  "#818cf8",
  "#34d399",
  "#fbbf24",
  "#f472b6",
  "#a78bfa",
  "#2dd4bf",
  "#fb7185",
  "#60a5fa",
  "#c084fc",
];

const ChartDisplay = ({ data: propData, datasetName = "" }) => {
  const [fallbackData, setFallbackData] = useState([]);
  const [loading, setLoading] = useState(!propData);
  const [error, setError] = useState("");

  const [chartType, setChartType] = useState("bar");
  const [groupBy, setGroupBy] = useState("");
  const [mode, setMode] = useState("auto");
  const [valueColumn, setValueColumn] = useState("");
  const [sortBy, setSortBy] = useState("value_desc");
  const [limit, setLimit] = useState(20);

  useEffect(() => {
    if (propData !== undefined) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    fetchDatasets()
      .then((datasets) => {
        if (cancelled) return;
        const latest = datasets[datasets.length - 1]?.data || [];
        setFallbackData(latest);
        setError("");
      })
      .catch(() => {
        if (!cancelled) setError("Failed to load chart data.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [propData]);

  const rows = useMemo(() => (propData !== undefined ? propData : fallbackData), [propData, fallbackData]);
  const analysis = useMemo(() => analyzeColumns(rows), [rows]);

  // Reset column selections if dataset schema changes
  const schemaSignature = analysis.columns.join("|");
  useEffect(() => {
    const firstColumn = schemaSignature ? schemaSignature.split("|")[0] : "";
    setGroupBy(firstColumn);
    setValueColumn("");
    setMode("auto");
  }, [schemaSignature]);

  const grouped = useMemo(
    () =>
      buildGroupedSeries(rows, {
        groupBy,
        mode,
        valueColumn,
        sortBy,
        limit: limit === 0 ? "all" : limit,
      }),
    [rows, groupBy, mode, valueColumn, sortBy, limit]
  );

  const totalMetricSum = useMemo(
    () => grouped.groups.reduce((sum, g) => sum + (Number.isFinite(g.value) ? g.value : 0), 0),
    [grouped.groups]
  );

  const chartData = useMemo(() => {
    if (!grouped.groups.length) return null;

    const labels = grouped.groups.map((g) => g.label);
    const values = grouped.groups.map((g) => g.value);
    const metricLabel =
      grouped.resolvedMode === "count"
        ? `Count of ${grouped.groupBy}`
        : `${grouped.resolvedMode.toUpperCase()} (${grouped.valueColumn})`;

    if (chartType === "doughnut") {
      return {
        labels,
        datasets: [
          {
            label: metricLabel,
            data: values,
            backgroundColor: labels.map((_, idx) => PALETTE[idx % PALETTE.length]),
            borderColor: "#0d1424",
            borderWidth: 2,
            hoverOffset: 8,
          },
        ],
      };
    }

    if (chartType === "line") {
      return {
        labels,
        datasets: [
          {
            label: metricLabel,
            data: values,
            borderColor: "#38bdf8",
            backgroundColor: "rgba(56, 189, 248, 0.18)",
            pointBackgroundColor: "#38bdf8",
            pointBorderColor: "#0d1424",
            pointRadius: 4,
            pointHoverRadius: 6,
            tension: 0.35,
            fill: true,
          },
        ],
      };
    }

    if (chartType === "combo") {
      return {
        labels,
        datasets: [
          {
            type: "bar",
            label: `${metricLabel} (Bar)`,
            data: values,
            backgroundColor: labels.map((_, idx) => `${PALETTE[idx % PALETTE.length]}cc`),
            borderColor: labels.map((_, idx) => PALETTE[idx % PALETTE.length]),
            borderWidth: 1,
            borderRadius: 6,
            borderSkipped: false,
            order: 2,
          },
          {
            type: "line",
            label: `${metricLabel} (Trend)`,
            data: values,
            borderColor: "#fb7185",
            backgroundColor: "rgba(251, 113, 133, 0.14)",
            pointBackgroundColor: "#fb7185",
            pointRadius: 3.5,
            tension: 0.35,
            fill: false,
            order: 1,
          },
        ],
      };
    }

    return {
      labels,
      datasets: [
        {
          label: metricLabel,
          data: values,
          backgroundColor: labels.map((_, idx) => `${PALETTE[idx % PALETTE.length]}d9`),
          borderColor: labels.map((_, idx) => PALETTE[idx % PALETTE.length]),
          borderWidth: 1,
          borderRadius: 7,
          borderSkipped: false,
          maxBarThickness: 56,
        },
      ],
    };
  }, [grouped, chartType]);

  const chartOptions = useMemo(() => {
    const isDoughnut = chartType === "doughnut";
    return {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: isDoughnut ? "nearest" : "index",
        intersect: false,
      },
      plugins: {
        legend: {
          display: isDoughnut || chartType === "combo",
          position: isDoughnut ? "right" : "top",
          labels: {
            color: "#cbd5e1",
            boxWidth: 12,
            padding: 16,
            font: { family: "Inter, sans-serif", size: 12 },
          },
        },
        tooltip: {
          backgroundColor: "rgba(7, 11, 20, 0.95)",
          titleColor: "#f8fafc",
          bodyColor: "#e2e8f0",
          borderColor: "rgba(56, 189, 248, 0.35)",
          borderWidth: 1,
          padding: 12,
          cornerRadius: 10,
          callbacks: {
            label: (ctx) => {
              const rawVal = typeof ctx.parsed === "object" ? ctx.parsed.y : ctx.parsed;
              const groupItem = grouped.groups[ctx.dataIndex];
              const pct = totalMetricSum > 0 ? ((rawVal / totalMetricSum) * 100).toFixed(1) : "0.0";
              if (grouped.resolvedMode === "count") {
                return ` ${groupItem?.label}: ${rawVal} (${pct}%)`;
              }
              return ` ${ctx.dataset.label}: ${rawVal.toLocaleString()} • ${groupItem?.count || 0} rows`;
            },
          },
        },
      },
      scales: isDoughnut
        ? undefined
        : {
            x: {
              ticks: {
                color: "#94a3b8",
                font: { family: "Inter, sans-serif", size: 11 },
                maxRotation: 40,
                minRotation: 0,
              },
              grid: {
                display: false,
              },
              border: {
                color: "rgba(148, 163, 184, 0.2)",
              },
            },
            y: {
              beginAtZero: true,
              ticks: {
                color: "#94a3b8",
                precision: grouped.resolvedMode === "count" ? 0 : 2,
                font: { family: "JetBrains Mono, monospace", size: 11 },
              },
              grid: {
                color: "rgba(148, 163, 184, 0.1)",
              },
              border: {
                display: false,
              },
            },
          },
    };
  }, [chartType, grouped, totalMetricSum]);

  if (loading) {
    return (
      <div className="chart-studio">
        <p className="chart-empty">Loading visualization...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="chart-studio">
        <p className="chart-empty chart-error">{error}</p>
      </div>
    );
  }

  if (!rows.length || !grouped.groups.length) {
    return (
      <div className="chart-studio">
        <p className="chart-empty">No matching rows available to chart.</p>
      </div>
    );
  }

  const topPreview = grouped.groups.slice(0, 6);
  const maxGroupVal = Math.max(...topPreview.map((g) => Math.abs(g.value)), 1);

  return (
    <div className="chart-studio">
      <div className="chart-studio-header">
        <div>
          <div className="chart-title-row">
            <h3>{datasetName ? `${datasetName} — Visualization` : "Grouped Analytics"}</h3>
            <span className="mode-pill">
              {grouped.resolvedMode === "count" ? "Frequency Count" : grouped.resolvedMode.toUpperCase()}
            </span>
          </div>
          <p className="chart-reason">
            {grouped.reason}
            {grouped.totalGroups > grouped.groups.length
              ? ` • Showing ${grouped.groups.length} of ${grouped.totalGroups} groups`
              : ` • ${grouped.totalGroups} unique ${grouped.totalGroups === 1 ? "group" : "groups"}`}
          </p>
        </div>

        <div className="chart-type-tabs" role="tablist" aria-label="Chart Type">
          {[
            { id: "bar", label: "Bar" },
            { id: "combo", label: "Bar + Line" },
            { id: "line", label: "Line" },
            { id: "doughnut", label: "Doughnut" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={chartType === tab.id}
              className={`chart-tab ${chartType === tab.id ? "active" : ""}`}
              onClick={() => setChartType(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="chart-controls-bar">
        <label className="control-field">
          <span>Group By (X-Axis)</span>
          <select value={grouped.groupBy} onChange={(e) => setGroupBy(e.target.value)}>
            {analysis.columns.map((col) => (
              <option key={col} value={col}>
                {col} ({analysis.columnMeta[col]?.uniqueCount || 0})
              </option>
            ))}
          </select>
        </label>

        <label className="control-field">
          <span>Aggregation</span>
          <select value={mode} onChange={(e) => setMode(e.target.value)}>
            <option value="auto">Auto (Smart Detect)</option>
            <option value="count">Count (Occurrences)</option>
            {analysis.numericColumns.length > 0 && (
              <>
                <option value="sum">Sum</option>
                <option value="average">Average</option>
                <option value="max">Maximum</option>
                <option value="min">Minimum</option>
              </>
            )}
          </select>
        </label>

        {analysis.numericColumns.length > 0 && mode !== "count" && (
          <label className="control-field">
            <span>Value Column (Y-Axis)</span>
            <select value={valueColumn} onChange={(e) => setValueColumn(e.target.value)}>
              <option value="">
                Auto ({analysis.secondColIsNumeric ? analysis.secondCol : "Count if non-numeric"})
              </option>
              {analysis.numericColumns.map((col) => (
                <option key={col} value={col}>
                  {col}
                </option>
              ))}
            </select>
          </label>
        )}

        <label className="control-field">
          <span>Sort</span>
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="value_desc">Highest First</option>
            <option value="value_asc">Lowest First</option>
            <option value="label_asc">Alphabetical (A–Z)</option>
            <option value="original">Original Order</option>
          </select>
        </label>

        <label className="control-field">
          <span>Limit</span>
          <select value={limit} onChange={(e) => setLimit(Number(e.target.value))}>
            <option value={10}>Top 10</option>
            <option value={20}>Top 20</option>
            <option value={50}>Top 50</option>
            <option value={0}>All Groups</option>
          </select>
        </label>
      </div>

      <div className="chart-workspace-grid">
        <div className="chart-canvas-wrap">
          {chartType === "doughnut" ? (
            <Doughnut data={chartData} options={chartOptions} />
          ) : chartType === "line" ? (
            <Line data={chartData} options={chartOptions} />
          ) : (
            <Bar data={chartData} options={chartOptions} />
          )}
        </div>

        <aside className="group-breakdown-panel" aria-label="Grouped Breakdown">
          <div className="breakdown-header">
            <h4>Top Groups</h4>
            <span>{grouped.resolvedMode === "count" ? "Occurrences" : grouped.valueColumn}</span>
          </div>
          <ul className="breakdown-list">
            {topPreview.map((item, idx) => {
              const barPct = Math.max((Math.abs(item.value) / maxGroupVal) * 100, 4);
              const sharePct = totalMetricSum > 0 ? ((item.value / totalMetricSum) * 100).toFixed(1) : "0.0";
              return (
                <li key={item.label} className="breakdown-item">
                  <div className="breakdown-row-top">
                    <span className="breakdown-rank">#{idx + 1}</span>
                    <span className="breakdown-label" title={item.label}>
                      {item.label}
                    </span>
                    <span className="breakdown-val">
                      {item.value.toLocaleString()}
                      {grouped.resolvedMode === "count" && <small> ({sharePct}%)</small>}
                    </span>
                  </div>
                  <div className="breakdown-track">
                    <div
                      className="breakdown-fill"
                      style={{
                        width: `${barPct}%`,
                        backgroundColor: PALETTE[idx % PALETTE.length],
                      }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </aside>
      </div>
    </div>
  );
};

export default ChartDisplay;
