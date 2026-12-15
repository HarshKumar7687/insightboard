import React from "react";
import Navbar from "../Navbar";
import "./About.css";

const teamMembers = [
  { id: 1, name: "Harsh Kumar", college: "Siksha O Anusandhan", accent: "cyan" },
  { id: 2, name: "Ansh Chauhan", college: "Siksha O Anusandhan", accent: "indigo" },
  { id: 3, name: "Harsh Kumar", college: "Siksha O Anusandhan", accent: "emerald" },
  { id: 4, name: "Souvik Ghosh", college: "Arka Jain University", accent: "amber" },
  { id: 5, name: "Aaradhya Prasad", college: "Siksha O Anusandhan", accent: "pink" },
  { id: 6, name: "Bishakha Sharma", college: "Haldia Institute of Technology", accent: "violet" },
  { id: 7, name: "Anikesh", college: "NIT Jamshedpur", accent: "teal" },
  { id: 8, name: "Ayush Yadav", college: "Kalinga University", accent: "blue" },
];

const techStack = ["React", "Vite", "Chart.js", "Node.js", "Express", "MongoDB", "SheetJS", "jsPDF"];

const About = () => {
  return (
    <>
      <Navbar />
      <main className="about-shell">
        <section className="about-hero">
          <div className="about-hero-content">
            <span className="about-pill">Team 22 • Tata Motors Internship</span>
            <h1>Built to make spreadsheet intelligence effortless.</h1>
            <p>
              We are <strong>Team 22</strong>, developing <strong>InsightBoard</strong> as part of
              an engineering internship project for <strong>Tata Motors</strong>. Our goal is to
              transform raw CSV and Excel files into grouped visual analytics, searchable tables,
              and ready-to-share reports in seconds.
            </p>

            <div className="about-tech-row" aria-label="Technology Stack">
              {techStack.map((tech) => (
                <span key={tech} className="tech-chip">
                  {tech}
                </span>
              ))}
            </div>
          </div>

          <div className="about-stats-panel">
            <div className="about-stat-box">
              <strong>08</strong>
              <span>Team Members</span>
            </div>
            <div className="about-stat-box">
              <strong>05</strong>
              <span>Universities Represented</span>
            </div>
            <div className="about-stat-box">
              <strong>Team 22</strong>
              <span>Tata Motors Internship</span>
            </div>
          </div>
        </section>

        <section className="about-roster-section">
          <div className="roster-header">
            <div>
              <span className="roster-eyebrow">Meet the Builders</span>
              <h2>Team 22 Roster</h2>
            </div>
            <span className="roster-count">{teamMembers.length} Contributors</span>
          </div>

          <div className="roster-grid">
            {teamMembers.map((member, index) => (
              <article key={member.id} className={`member-card accent-${member.accent}`}>
                <div className="member-card-top">
                  <div className="member-avatar">
                    {member.name
                      .split(" ")
                      .map((part) => part[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase()}
                  </div>
                  <span className="member-index">#{String(index + 1).padStart(2, "0")}</span>
                </div>

                <div className="member-body">
                  <h3>{member.name}</h3>
                  <p className="member-college">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M22 10v6M2 10l10-5 10 5-10 5z" strokeLinecap="round" strokeLinejoin="round" />
                      <path d="M6 12v5c3 3 9 3 12 0v-5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <span>{member.college}</span>
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>
    </>
  );
};

export default About;
