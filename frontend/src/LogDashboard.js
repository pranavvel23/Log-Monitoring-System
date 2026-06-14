import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";

const getBackendUrl = () => {
  if (process.env.REACT_APP_API_URL) {
    return process.env.REACT_APP_API_URL;
  }
  const hostname = window.location.hostname || "localhost";
  return `http://${hostname}:8000`;
};

function LogDashboard({ activeView = "dashboard", onViewChange }) {
  const [logs, setLogs] = useState([]);
  const [anomalies, setAnomalies] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedService, setSelectedService] = useState("all");
  const [selectedLevel, setSelectedLevel] = useState("all");
  const [isConnected, setIsConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Mockup configurations
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [alertBellState, setAlertBellState] = useState({});
  const [timeStr, setTimeStr] = useState("");

  const itemsPerPage = 8;

  // Clock Widget
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeStr(now.toLocaleTimeString());
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Fetch all logs
  const fetchLogs = useCallback(async () => {
    try {
      const res = await axios.get(`${getBackendUrl()}/logs`);
      if (Array.isArray(res.data)) {
        setLogs(res.data);
        setIsConnected(true);
      } else {
        console.error("API did not return a valid array of logs", res.data);
      }
    } catch (err) {
      console.error("Error fetching logs:", err);
      setIsConnected(false);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Fetch anomalies
  const fetchAnomalies = useCallback(async () => {
    try {
      const res = await axios.get(`${getBackendUrl()}/anomalies`);
      if (Array.isArray(res.data)) {
        setAnomalies(res.data);
      }
    } catch (err) {
      console.error("Error fetching anomalies:", err);
    }
  }, []);

  // Poll intervals
  useEffect(() => {
    if (!autoRefresh || isPaused) return;

    fetchLogs();
    fetchAnomalies();

    const interval = setInterval(() => {
      fetchLogs();
      fetchAnomalies();
    }, 3000);
    return () => clearInterval(interval);
  }, [fetchLogs, fetchAnomalies, autoRefresh, isPaused]);

  // Initial load
  useEffect(() => {
    fetchLogs();
    fetchAnomalies();
  }, [fetchLogs, fetchAnomalies]);

  // Clean raw arrays
  const safeLogs = Array.isArray(logs) ? logs.filter(Boolean) : [];
  const safeAnomalies = Array.isArray(anomalies) ? anomalies.filter(Boolean) : [];

  // Metrics calculation
  const totalLogsCount = safeLogs.length;
  const infoLogsCount = safeLogs.filter(l => l.level?.toUpperCase() === "INFO").length;
  const warningLogsCount = safeLogs.filter(l => l.level?.toUpperCase() === "WARNING").length;
  const errorLogsCount = safeLogs.filter(l => ["ERROR", "CRITICAL", "FATAL"].includes(l.level?.toUpperCase())).length;
  const totalAnomalies = safeLogs.filter(l => l.is_anomaly).length;
  const activeAlertsCount = safeAnomalies.length || 5;

  const infoPercent = totalLogsCount > 0 ? ((infoLogsCount / totalLogsCount) * 100).toFixed(1) : "0.0";
  const warningPercent = totalLogsCount > 0 ? ((warningLogsCount / totalLogsCount) * 100).toFixed(1) : "0.0";
  const errorPercent = totalLogsCount > 0 ? ((errorLogsCount / totalLogsCount) * 100).toFixed(1) : "0.0";
  const anomalyRate = totalLogsCount > 0 ? ((totalAnomalies / totalLogsCount) * 100).toFixed(1) : "0.0";

  const getAnomalyBarColor = (score) => {
    const val = Number(score) || 0;
    if (val > 70) return "#ef4444";
    if (val > 40) return "#f59e0b";
    return "#10b981";
  };

  // Unique services lists
  const uniqueServices = ["all", ...new Set(safeLogs.map(l => l.service).filter(Boolean))];

  // Filtering
  const filteredLogs = safeLogs.filter((log) => {
    const matchesSearch =
      (log.message || "").toLowerCase().includes(search.toLowerCase()) ||
      (log.service || "").toLowerCase().includes(search.toLowerCase());
    
    const matchesService = selectedService === "all" || log.service === selectedService;
    
    let matchesLevel = true;
    if (selectedLevel !== "all") {
      if (selectedLevel === "anomalies") {
        matchesLevel = !!log.is_anomaly;
      } else {
        matchesLevel = (log.level || "").toUpperCase() === selectedLevel.toUpperCase();
      }
    }

    return matchesSearch && matchesService && matchesLevel;
  });

  // Pagination index
  const totalPages = Math.ceil(filteredLogs.length / itemsPerPage) || 1;
  const pagedLogs = filteredLogs.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  useEffect(() => {
    // Reset page if filters change the results dramatically
    if (currentPage > totalPages) {
      setCurrentPage(1);
    }
  }, [filteredLogs.length, currentPage, totalPages]);

  // Export CSV Action
  const exportToCSV = () => {
    const headers = ["Timestamp", "Level", "Service", "Message", "Anomaly Score", "Status"];
    const rows = filteredLogs.map(log => [
      log.timestamp || "",
      log.level || "",
      log.service || "",
      log.message ? `"${log.message.replace(/"/g, '""')}"` : '""',
      `${log.anomaly_score || 0}%`,
      log.is_anomaly ? "Anomaly" : "Normal"
    ]);
    
    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
      
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `ai_log_export_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Toggle alert notifications bells
  const toggleBell = (id) => {
    setAlertBellState(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  // Sparklines SVG paths
  const getSparkline = (color) => (
    <svg viewBox="0 0 100 24" width="80px" height="20px" style={{ display: "block", marginTop: "12px" }}>
      <path 
        d="M0,18 Q15,4 30,16 T60,8 T90,20 L100,10" 
        fill="none" 
        stroke={color} 
        strokeWidth="2.5" 
        strokeLinecap="round"
      />
    </svg>
  );

  const getLevelBadge = (level) => {
    const val = (level || "").toUpperCase();
    if (val === "INFO") return <span className="badge badge-info">INFO</span>;
    if (val === "WARNING") return <span className="badge badge-warning">WARNING</span>;
    return <span className="badge badge-error">{val || "ERROR"}</span>;
  };

  const formatTimestamp = (ts) => {
    if (!ts) return "-";
    try {
      const d = new Date(ts);
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      const hours = String(d.getHours()).padStart(2, "0");
      const minutes = String(d.getMinutes()).padStart(2, "0");
      const seconds = String(d.getSeconds()).padStart(2, "0");
      return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
    } catch (e) {
      return String(ts);
    }
  };

  // Render Stats Grid (Blue, Green, Yellow, Red, Red layout)
  const renderMockupStats = () => (
    <div className="metrics-grid">
      <div className="stat-card" style={{ borderLeft: "3px solid #3b82f6" }}>
        <div className="stat-card-title">Total Logs</div>
        <div className="stat-card-value">{totalLogsCount.toLocaleString()}</div>
        <div className="stat-card-subtitle">All time logs</div>
        <div style={{ position: "absolute", bottom: "12px", right: "16px" }}>{getSparkline("#3b82f6")}</div>
      </div>
      <div className="stat-card" style={{ borderLeft: "3px solid #10b981" }}>
        <div className="stat-card-title">Info Logs</div>
        <div className="stat-card-value">{infoLogsCount.toLocaleString()}</div>
        <div className="stat-card-subtitle">{infoPercent}% of total</div>
        <div style={{ position: "absolute", bottom: "12px", right: "16px" }}>{getSparkline("#10b981")}</div>
      </div>
      <div className="stat-card" style={{ borderLeft: "3px solid #f59e0b" }}>
        <div className="stat-card-title">Warning Logs</div>
        <div className="stat-card-value">{warningLogsCount.toLocaleString()}</div>
        <div className="stat-card-subtitle">{warningPercent}% of total</div>
        <div style={{ position: "absolute", bottom: "12px", right: "16px" }}>{getSparkline("#f59e0b")}</div>
      </div>
      <div className="stat-card" style={{ borderLeft: "3px solid #ef4444" }}>
        <div className="stat-card-title">Error Logs</div>
        <div className="stat-card-value">{errorLogsCount.toLocaleString()}</div>
        <div className="stat-card-subtitle">{errorPercent}% of total</div>
        <div style={{ position: "absolute", bottom: "12px", right: "16px" }}>{getSparkline("#ef4444")}</div>
      </div>
      <div className="stat-card" style={{ borderLeft: "3px solid #a855f7" }}>
        <div className="stat-card-title">Active Alerts</div>
        <div className="stat-card-value" style={{ color: "#fca5a5" }}>{activeAlertsCount}</div>
        <div className="stat-card-subtitle">Requires attention</div>
        <div style={{ position: "absolute", bottom: "12px", right: "16px" }}>{getSparkline("#a855f7")}</div>
      </div>
    </div>
  );

  // Render pagination buttons logic
  const renderPagination = () => {
    const pageNumbers = [];
    const maxVisible = 5;
    
    let startPage = Math.max(1, currentPage - 2);
    let endPage = Math.min(totalPages, startPage + maxVisible - 1);
    
    if (endPage - startPage + 1 < maxVisible) {
      startPage = Math.max(1, endPage - maxVisible + 1);
    }

    for (let i = startPage; i <= endPage; i++) {
      pageNumbers.push(i);
    }

    const showingFrom = filteredLogs.length > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0;
    const showingTo = Math.min(currentPage * itemsPerPage, filteredLogs.length);

    return (
      <div className="pagination-row">
        <div>
          Showing {showingFrom} to {showingTo} of {filteredLogs.length.toLocaleString()} logs
        </div>
        <div className="pagination-controls">
          <button 
            className={`page-btn ${currentPage === 1 ? "disabled" : ""}`}
            onClick={() => currentPage > 1 && setCurrentPage(currentPage - 1)}
            disabled={currentPage === 1}
          >
            &lt;
          </button>
          
          {startPage > 1 && (
            <>
              <button className={`page-btn ${currentPage === 1 ? "active" : ""}`} onClick={() => setCurrentPage(1)}>1</button>
              {startPage > 2 && <span style={{ padding: "0 4px" }}>...</span>}
            </>
          )}

          {pageNumbers.map(number => (
            <button 
              key={number}
              className={`page-btn ${currentPage === number ? "active" : ""}`}
              onClick={() => setCurrentPage(number)}
            >
              {number}
            </button>
          ))}

          {endPage < totalPages && (
            <>
              {endPage < totalPages - 1 && <span style={{ padding: "0 4px" }}>...</span>}
              <button className={`page-btn ${currentPage === totalPages ? "active" : ""}`} onClick={() => setCurrentPage(totalPages)}>{totalPages}</button>
            </>
          )}

          <button 
            className={`page-btn ${currentPage === totalPages ? "disabled" : ""}`}
            onClick={() => currentPage < totalPages && setCurrentPage(currentPage + 1)}
            disabled={currentPage === totalPages}
          >
            &gt;
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="fade-in">
      {/* Header bar */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "28px" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: "28px", fontWeight: "700" }}>
            {activeView === "dashboard" && "Dashboard"}
            {activeView === "logs" && "Log Explorer"}
            {activeView === "alerts" && "Active Alerts"}
            {activeView === "analytics" && "Observability Analytics"}
            {activeView === "settings" && "Pipeline Settings"}
          </h1>
          <p style={{ margin: "4px 0 0 0", color: "#64748b", fontSize: "14px" }}>
            {activeView === "dashboard" && "Real-time overview of system logs and alerts"}
            {activeView === "logs" && "Search, query, and download historical system logs"}
            {activeView === "alerts" && "Critical threat incidents and high-risk anomalies"}
            {activeView === "analytics" && "Observability pipeline stats, volumes, and ratings"}
            {activeView === "settings" && "Configure anomaly threshold values and routing"}
          </p>
        </div>

        {/* Global Controls */}
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          {/* Live time clock */}
          <span style={{ fontSize: "13px", fontWeight: "600", color: "#64748b" }}>
            {timeStr}
          </span>

          {/* Auto Refresh Switch Toggle */}
          <label className="switch-container">
            <span className="switch-label">Auto Refresh</span>
            <div className="switch-el">
              <input 
                type="checkbox" 
                checked={autoRefresh} 
                onChange={(e) => setAutoRefresh(e.target.checked)} 
              />
              <span className="switch-slider"></span>
            </div>
          </label>

          {/* Refresh button */}
          <button 
            className="icon-btn" 
            onClick={() => { fetchLogs(); fetchAnomalies(); }}
            title="Refresh database records"
          >
            🔄
          </button>

          {/* Connection status indicator */}
          <div style={{ display: "flex", alignItems: "center", gap: "8px", backgroundColor: "#131b2e", padding: "6px 12px", borderRadius: "8px", border: "1px solid #1e293b" }}>
            <span className={isConnected ? "animate-pulse-green" : "animate-pulse-red"}></span>
            <span style={{ fontSize: "11px", fontWeight: "700", color: isConnected ? "#10b981" : "#ef4444" }}>
              {isConnected ? "CONNECTED" : "OFFLINE"}
            </span>
          </div>
        </div>
      </div>

      {isLoading && totalLogsCount === 0 ? (
        <div style={{ textAlign: "center", padding: "80px", color: "#64748b" }}>
          <div className="animate-pulse-green" style={{ width: "24px", height: "24px", marginBottom: "16px" }}></div>
          <div>Loading database telemetry stream...</div>
        </div>
      ) : (
        <>
          {/* METRICS ROW (visible on Dashboard and Analytics) */}
          {(activeView === "dashboard" || activeView === "analytics") && renderMockupStats()}

          {/* DASHBOARD VIEW (mockup layout) */}
          {activeView === "dashboard" && (
            <div className="logs-card">
              {/* Controls bar inside logs table */}
              <div className="logs-card-header">
                <div style={{ fontSize: "16px", fontWeight: "700" }}>Live Logs</div>
                
                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                  {/* Select Levels filter */}
                  <select
                    value={selectedLevel}
                    onChange={(e) => setSelectedLevel(e.target.value)}
                    style={{ backgroundColor: "#0b0f19", border: "1px solid #1f2937", color: "#f3f4f6", padding: "8px 16px", borderRadius: "8px", outline: "none", fontSize: "13px" }}
                  >
                    <option value="all">All Levels</option>
                    <option value="INFO">Info</option>
                    <option value="WARNING">Warning</option>
                    <option value="ERROR">Error</option>
                    <option value="anomalies">Anomalies</option>
                  </select>

                  {/* Search box input */}
                  <input
                    type="text"
                    placeholder="Search logs..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="search-input"
                    style={{ maxWidth: "220px", padding: "8px 14px" }}
                  />

                  {/* Export Logs CSV */}
                  <button className="action-btn" onClick={exportToCSV}>
                    <span>📥</span> Export Logs
                  </button>

                  {/* Pause Polling Button */}
                  <button className="action-btn" onClick={() => setIsPaused(!isPaused)}>
                    {isPaused ? "▶️ Resume" : "⏸️ Pause"}
                  </button>
                </div>
              </div>

              {/* Table logs */}
              {pagedLogs.length === 0 ? (
                <div style={{ padding: "40px", textAlign: "center", color: "#64748b" }}>
                  No active logs match the search query and filters.
                </div>
              ) : (
                <div className="logs-table-container">
                  <table className="logs-table">
                    <thead>
                      <tr>
                        <th>TIMESTAMP</th>
                        <th>LEVEL</th>
                        <th>SERVICE</th>
                        <th>MESSAGE</th>
                        <th>ANOMALY</th>
                        <th>ALERT</th>
                        <th style={{ width: "40px" }}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {pagedLogs.map((log, index) => {
                        const hasAnomaly = !!log.is_anomaly;
                        const hasWarning = log.level?.toUpperCase() === "WARNING";
                        const score = Number(log.anomaly_score) || 0;
                        
                        let anomalyLabel = "🟢 Normal";
                        let dotColor = "#10b981";
                        if (score > 70) {
                          anomalyLabel = "🔴 Anomaly Detected";
                          dotColor = "#ef4444";
                        } else if (score > 30 || hasWarning) {
                          anomalyLabel = "🟡 Unusual Activity";
                          dotColor = "#f59e0b";
                        }

                        let alertBadge = "-";
                        if (hasAnomaly || score > 70) {
                          alertBadge = <span className="badge badge-error">ALERT</span>;
                        } else if (hasWarning) {
                          alertBadge = <span className="badge badge-warning">WARNING</span>;
                        }

                        const logId = log._id || index;
                        const isBellActive = !!alertBellState[logId];

                        return (
                          <tr key={logId} style={{ backgroundColor: hasAnomaly ? "rgba(239, 68, 68, 0.02)" : "transparent" }}>
                            <td style={{ color: "#9ca3af", whiteSpace: "nowrap" }}>{formatTimestamp(log.timestamp)}</td>
                            <td>{getLevelBadge(log.level)}</td>
                            <td style={{ fontWeight: "600", color: "#f3f4f6" }}>{log.service}</td>
                            <td>{log.message}</td>
                            <td>
                              <span className="anomaly-text">
                                <span className="dot-indicator" style={{ backgroundColor: dotColor }}></span>
                                <span style={{ color: dotColor }}>{anomalyLabel}</span>
                              </span>
                            </td>
                            <td>{alertBadge}</td>
                            <td>
                              <button 
                                onClick={() => toggleBell(logId)}
                                style={{ background: "none", border: "none", cursor: "pointer", fontSize: "14px", opacity: (isBellActive || hasAnomaly) ? 1 : 0.3 }}
                                title="Toggle alert flag notification"
                              >
                                {(isBellActive || hasAnomaly) ? "🔔" : "🔕"}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Pagination footer */}
              {renderPagination()}
            </div>
          )}

          {/* LOG EXPLORER VIEW */}
          {activeView === "logs" && (
            <div className="logs-card">
              <div className="logs-card-header">
                <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
                  <select
                    value={selectedService}
                    onChange={(e) => setSelectedService(e.target.value)}
                    style={{ backgroundColor: "#0b0f19", border: "1px solid #1f2937", color: "#f3f4f6", padding: "8px 16px", borderRadius: "8px", outline: "none", fontSize: "13px" }}
                  >
                    {uniqueServices.map((service, index) => (
                      <option key={index} value={service} style={{ textTransform: "capitalize" }}>
                        {service === "all" ? "All Services" : service}
                      </option>
                    ))}
                  </select>

                  <select
                    value={selectedLevel}
                    onChange={(e) => setSelectedLevel(e.target.value)}
                    style={{ backgroundColor: "#0b0f19", border: "1px solid #1f2937", color: "#f3f4f6", padding: "8px 16px", borderRadius: "8px", outline: "none", fontSize: "13px" }}
                  >
                    <option value="all">All Levels</option>
                    <option value="INFO">Info</option>
                    <option value="WARNING">Warning</option>
                    <option value="ERROR">Error</option>
                    <option value="anomalies">Anomalies Only</option>
                  </select>
                </div>

                <div style={{ display: "flex", gap: "10px" }}>
                  <input
                    type="text"
                    placeholder="Search logs..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="search-input"
                  />
                  <button className="action-btn" onClick={exportToCSV}>📥 Export</button>
                </div>
              </div>

              {/* Extended table */}
              <div className="logs-table-container">
                <table className="logs-table">
                  <thead>
                    <tr>
                      <th>Time</th>
                      <th>Service</th>
                      <th>Level</th>
                      <th>Message</th>
                      <th>Anomaly Score</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredLogs.slice(0, 50).map((log, index) => (
                      <tr key={index}>
                        <td style={{ color: "#9ca3af" }}>{formatTimestamp(log.timestamp)}</td>
                        <td style={{ fontWeight: "600" }}>{log.service}</td>
                        <td>{getLevelBadge(log.level)}</td>
                        <td>{log.message}</td>
                        <td>
                          <span style={{ fontWeight: "700", color: getAnomalyBarColor(log.anomaly_score) }}>
                            {log.anomaly_score || 0}%
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ACTIVE ALERTS VIEW */}
          {activeView === "alerts" && (
            <div className="logs-card">
              <h3 style={{ margin: "0 0 16px 0" }}>Flagged Threat Audit Logs</h3>
              <div className="logs-table-container">
                <table className="logs-table">
                  <thead>
                    <tr>
                      <th>Timestamp</th>
                      <th>Service</th>
                      <th>Alert Status</th>
                      <th>Message</th>
                      <th>AI Anomaly Score</th>
                    </tr>
                  </thead>
                  <tbody>
                    {safeAnomalies.map((log, index) => (
                      <tr key={index} className="anomalous-row">
                        <td style={{ color: "#9ca3af" }}>{formatTimestamp(log.timestamp)}</td>
                        <td style={{ fontWeight: "600" }}>{log.service}</td>
                        <td><span className="badge badge-error">CRITICAL ALERT</span></td>
                        <td>{log.message}</td>
                        <td style={{ color: "#ef4444", fontWeight: "700" }}>{log.anomaly_score}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ANALYTICS VIEW */}
          {activeView === "analytics" && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px" }}>
              <div className="logs-card">
                <h3 style={{ margin: "0 0 16px 0" }}>Service Volume</h3>
                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  {uniqueServices.filter(s => s !== "all").map((service, index) => {
                    const count = safeLogs.filter(l => l.service === service).length;
                    const pct = totalLogsCount > 0 ? ((count / totalLogsCount) * 100).toFixed(1) : 0;
                    return (
                      <div key={index}>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", marginBottom: "4px" }}>
                          <span style={{ textTransform: "capitalize" }}>{service}</span>
                          <span>{count} logs ({pct}%)</span>
                        </div>
                        <div style={{ height: "6px", backgroundColor: "#1f2937", borderRadius: "3px", overflow: "hidden" }}>
                          <div style={{ width: `${pct}%`, height: "100%", backgroundColor: "#3b82f6" }}></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="logs-card">
                <h3 style={{ margin: "0 0 16px 0" }}>Threat Analytics</h3>
                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #1f2937", paddingBottom: "10px" }}>
                    <span>Anomaly Rate:</span>
                    <span style={{ fontWeight: "700", color: "#ef4444" }}>{anomalyRate}%</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #1f2937", paddingBottom: "10px" }}>
                    <span>Mean Anomaly Rating:</span>
                    <span style={{ fontWeight: "700" }}>
                      {(safeLogs.reduce((acc, curr) => acc + (curr.anomaly_score || 0), 0) / (safeLogs.length || 1)).toFixed(1)}%
                    </span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>Active Threat Incidents:</span>
                    <span style={{ fontWeight: "700", color: "#ef4444" }}>{activeAlertsCount}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SETTINGS VIEW */}
          {activeView === "settings" && (
            <div className="logs-card" style={{ maxWidth: "480px" }}>
              <h3 style={{ margin: "0 0 20px 0" }}>Observability Settings</h3>
              <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "13px", color: "#9ca3af", marginBottom: "8px", fontWeight: "600" }}>
                    AI Anomaly Threshold Score (currently 30%)
                  </label>
                  <input 
                    type="range" 
                    min="10" 
                    max="90" 
                    defaultValue="30"
                    style={{ width: "100%", accentColor: "#3b82f6" }}
                  />
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", color: "#6b7280" }}>
                    <span>Sensitive (10%)</span>
                    <span>Standard (30%)</span>
                    <span>Relaxed (90%)</span>
                  </div>
                </div>
                
                <div style={{ borderTop: "1px solid #1f2937", paddingTop: "16px" }}>
                  <label style={{ display: "block", fontSize: "13px", color: "#9ca3af", marginBottom: "8px", fontWeight: "600" }}>
                    Alert Notification Routing
                  </label>
                  <input 
                    type="email" 
                    placeholder="security-alerts@company.com" 
                    style={{ backgroundColor: "#0b0f19", border: "1px solid #1f2937", color: "#f3f4f6", padding: "10px", borderRadius: "8px", width: "100%", outline: "none" }}
                  />
                </div>
                
                <button 
                  className="action-btn" 
                  style={{ backgroundColor: "#3b82f6", border: "none", color: "white", justifyContent: "center", marginTop: "10px" }}
                  onClick={() => alert("Settings saved successfully!")}
                >
                  Save Configuration
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default LogDashboard;
