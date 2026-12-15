import React from "react";
import { Link } from "react-router-dom";
import Navbar from "../Navbar";
import "./Home.css";

const PREVIEW_GROUPS = [
  { label: "Engineering", value: 20, pct: 100, color: "linear-gradient(90deg, #38bdf8, #0ea5e9)" },
  { label: "Marketing", value: 14, pct: 70, color: "linear-gradient(90deg, #818cf8, #6366f1)" },
  { label: "Operations", value: 11, pct: 55, color: "linear-gradient(90deg, #34d399, #10b981)" },
  { label: "Design", value: 8, pct: 40, color: "linear-gradient(90deg, #fbbf24, #f59e0b)" },
  { label: "Support", value: 6, pct: 30, color: "linear-gradient(90deg, #f472b6, #ec4899)" },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Upload Any Spreadsheet",
    description: "Drop .csv, .xlsx, .xls, .xlsm, or .xlsb files into the dashboard and parse them in one click.",
  },
  {
    step: "02",
    title: "Smart Auto-Grouping",
    description: "Numeric columns aggregate by Sum or Average, while text columns automatically group and count occurrences.",
  },
  {
    step: "03",
    title: "Explore & Export",
    description: "Search rows live, switch between Bar, Line, Combo, or Doughnut views, and export PDF or CSV reports.",
  },
];

const Home = () => {
  return (
    <div className="home-page">
      <Navbar />

      <section className="hero-section">
        <video className="hero-video" autoPlay muted loop playsInline>
          <source
            src="https://cdn.pixabay.com/video/2021/03/08/67358-521707474_large.mp4"
            type="video/mp4"
          />
        </video>
        <div className="hero-grid-overlay" aria-hidden="true" />
        <div className="hero-scrim" />

        <div className="hero-inner">
          <div className="hero-copy">
            <span className="hero-badge">
              <span className="badge-pulse" />
              Interactive CSV &amp; Excel Analytics
            </span>
            <h1 className="hero-title">
              Turn raw spreadsheets into{" "}
              <span className="hero-gradient-text">instant grouped insights.</span>
            </h1>
            <p className="hero-subtitle">
              Upload any CSV or Excel workbook. InsightBoard automatically detects numeric metrics
              or groups recurring entries by frequency—delivering interactive charts, sortable
              tables, and export-ready reports in seconds.
            </p>

            <div className="hero-cta-row">
              <Link to="/dashboard" className="hero-btn-primary">
                <span>Launch Dashboard</span>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </Link>
              <Link to="/services" className="hero-btn-secondary">
                Explore Capabilities
              </Link>
            </div>

            <div className="hero-metrics-strip">
              <div>
                <strong>Smart Grouping</strong>
                <span>Auto-counts recurring fields</span>
              </div>
              <div>
                <strong>4 Chart Modes</strong>
                <span>Bar, Combo, Line &amp; Doughnut</span>
              </div>
              <div>
                <strong>1-Click Export</strong>
                <span>PDF reports &amp; grouped CSVs</span>
              </div>
            </div>
          </div>

          <div className="hero-preview-card" aria-hidden="true">
            <div className="preview-window-dots">
              <span />
              <span />
              <span />
              <small>insightboard • department_logs.csv</small>
            </div>

            <div className="preview-mini-kpis">
              <div className="mini-kpi">
                <span>Total Rows</span>
                <strong>59</strong>
              </div>
              <div className="mini-kpi">
                <span>Groups</span>
                <strong>5</strong>
              </div>
              <div className="mini-kpi mini-kpi-accent">
                <span>Top Group</span>
                <strong>Engineering (20)</strong>
              </div>
            </div>

            <div className="preview-header">
              <span className="preview-title">Grouped by Department</span>
              <span className="preview-tag">Auto Count</span>
            </div>

            <div className="preview-bars">
              {PREVIEW_GROUPS.map((item) => (
                <div key={item.label} className="preview-bar-row">
                  <span className="preview-name">{item.label}</span>
                  <div className="preview-track">
                    <div
                      className="preview-fill"
                      style={{ width: `${item.pct}%`, background: item.color }}
                    />
                  </div>
                  <span className="preview-num">{item.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="home-workflow-section">
        <div className="workflow-inner">
          <div className="workflow-heading">
            <span>How It Works</span>
            <h2>From spreadsheet to insight in three steps</h2>
          </div>

          <div className="workflow-grid">
            {WORKFLOW_STEPS.map((item) => (
              <article key={item.step} className="workflow-card">
                <span className="workflow-step-num">{item.step}</span>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
