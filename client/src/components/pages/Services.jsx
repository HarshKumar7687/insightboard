import React from "react";
import Navbar from "../Navbar";
import "./Services.css";

const services = [
  {
    title: "CSV & Excel Ingestion",
    description:
      "Drag and drop .csv, .xlsx, .xls, .xlsm, or .xlsb spreadsheets. Files are parsed, normalized, and persisted to MongoDB automatically.",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
        <path d="M12 16V4m0 0l-4 4m4-4l4 4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    title: "Smart Categorical Grouping",
    description:
      "When your second column contains text instead of numbers, InsightBoard automatically groups field 1 and counts occurrences per item.",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
        <path d="M4 6h16M4 12h10M4 18h6" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    title: "Interactive Chart Studio",
    description:
      "Switch smoothly between Bar, Line, Bar + Line Combo, and Doughnut charts with custom Group By, Sum/Avg/Count, and Top-N controls.",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
        <path d="M4 19h16M7 16V9m5 7V5m5 11v-4" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    title: "Searchable Data Explorer",
    description:
      "Inspect every row in a paginated, column-sortable table with instant full-row filtering synchronized with your charts.",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <path d="M3 10h18M9 4v16" />
      </svg>
    ),
  },
  {
    title: "Instant KPI Insights",
    description:
      "View total records, unique category counts, top recurring entries, and numeric totals or averages at a glance.",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
        <circle cx="11" cy="11" r="7" />
        <path d="M20 20l-3.5-3.5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    title: "PDF & CSV Reports",
    description:
      "Export crisp multi-page PDF reports with chart snapshots and tables, or download aggregated group counts as CSV.",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
        <path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8l-5-5z" />
        <path d="M14 3v5h5M9 13h6M9 17h4" strokeLinecap="round" />
      </svg>
    ),
  },
];

const Services = () => {
  return (
    <>
      <Navbar />
      <main className="services-container">
        <header className="services-header">
          <span className="services-eyebrow">Capabilities</span>
          <h1 className="services-heading">Built for fast, visual spreadsheet analysis</h1>
          <p className="services-subtext">
            Everything you need to upload, group, filter, visualize, and share spreadsheet insights.
          </p>
        </header>

        <div className="services-grid">
          {services.map((service) => (
            <article key={service.title} className="service-card">
              <div className="service-icon">{service.icon}</div>
              <h3 className="service-title">{service.title}</h3>
              <p className="service-description">{service.description}</p>
            </article>
          ))}
        </div>
      </main>
    </>
  );
};

export default Services;
