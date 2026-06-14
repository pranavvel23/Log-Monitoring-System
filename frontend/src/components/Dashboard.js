import React, { useState } from "react";
import LogDashboard from "../LogDashboard";

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState("dashboard");

  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      {/* Sidebar */}
      <div className="sidebar">
        <div>
          <h2 style={{ fontSize: "20px", fontWeight: "800", color: "#3b82f6", display: "flex", alignItems: "center", gap: "10px", margin: "10px 0 30px 0" }}>
            🛡️ <span>AI Log Monitor</span>
          </h2>
          <nav>
            <div 
              className={`nav-item ${activeTab === "dashboard" ? "active" : ""}`}
              onClick={() => setActiveTab("dashboard")}
            >
              <span>📈</span> Dashboard
            </div>
            <div 
              className={`nav-item ${activeTab === "logs" ? "active" : ""}`}
              onClick={() => setActiveTab("logs")}
            >
              <span>📋</span> Logs
            </div>
            <div 
              className={`nav-item ${activeTab === "alerts" ? "active" : ""}`}
              onClick={() => setActiveTab("alerts")}
              style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                <span>🔔</span> Alerts
              </div>
              <span className="alerts-count-badge">5</span>
            </div>
            <div 
              className={`nav-item ${activeTab === "analytics" ? "active" : ""}`}
              onClick={() => setActiveTab("analytics")}
            >
              <span>📊</span> Analytics
            </div>
            <div 
              className={`nav-item ${activeTab === "settings" ? "active" : ""}`}
              onClick={() => setActiveTab("settings")}
            >
              <span>⚙️</span> Settings
            </div>
            <div 
              className="nav-item"
              onClick={() => alert("Logging out...")}
              style={{ marginTop: "20px" }}
            >
              <span>🚪</span> Logout
            </div>
          </nav>
        </div>

        <div style={{ borderTop: "1px solid #1e293b", paddingTop: "20px" }}>
          <div style={{ fontSize: "12px", color: "#64748b", fontWeight: "600", marginBottom: "4px" }}>LOG MONITORING SYSTEM</div>
          <div style={{ fontSize: "11px", color: "#475569" }}>v1.0.0 • Stable</div>
        </div>
      </div>

      {/* Main Content */}
      <div className="main-content">
        <LogDashboard activeView={activeTab} onViewChange={setActiveTab} />
      </div>
    </div>
  );
}
