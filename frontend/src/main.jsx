
import React, { useEffect, useMemo, useState } from "react";
import ReactDOM from "react-dom/client";
import "./style.css";

const API_BASE = "http://localhost:8080/api/fraud";

const EMPTY_FORM = {
  phone: "",
  message: "",
  email: "",
  subject: "",
  duration: "",
  direction: "Incoming",
  callTranscript: "",
};

const cleanReasons = (reasons) => {
  if (!Array.isArray(reasons)) return [];

  return reasons.filter(
    (reason) =>
      String(reason).trim().toLowerCase() !==
      "no high-level keyword explanation triggered"
  );
};

const parseJsonArray = (value) => {
  if (Array.isArray(value)) return value;

  try {
    return JSON.parse(value || "[]");
  } catch {
    return [];
  }
};

const mapDatabaseRecord = (record) => {
  const channelMap = {
    SMS: "SMS",
    EMAIL: "Email",
    CALL: "Call",
  };

  const direction = record.direction
    ? record.direction.charAt(0).toUpperCase() +
      record.direction.slice(1).toLowerCase()
    : "";

  return {
    id: record.id,
    channel: channelMap[record.channel] || record.channel,
    classification: record.classification || "Unknown",
    riskScore: Number(record.riskScore ?? 0),
    messageRisk: Number(record.messageRisk ?? 0),
    urlRisk:
      record.urlRisk == null ? null : Number(record.urlRisk),
    input: record.inputText || "",
    phone: record.phoneNumber || "",
    email: record.senderEmail || "",
    subject: record.subject || "",
    duration: record.durationSeconds ?? "",
    direction,
    reasons: cleanReasons(parseJsonArray(record.reasonsJson)),
    urls: parseJsonArray(record.urlsJson),
    date: record.createdAt,
  };
};

const formatDate = (date) => {
  if (!date) return "—";

  return new Date(date).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const getClassificationClass = (classification) => {
  const value = String(classification || "").toLowerCase();

  if (value.includes("fraud")) return "badge-fraud";
  if (value.includes("suspicious")) return "badge-suspicious";
  if (value.includes("legitimate")) return "badge-legitimate";

  return "badge-unknown";
};

function Badge({ classification }) {
  return (
    <span className={`badge ${getClassificationClass(classification)}`}>
      {classification || "Unknown"}
    </span>
  );
}

function RiskBar({ score }) {
  const value = Math.max(0, Math.min(100, Number(score || 0)));

  return (
    <div className="risk-bar-wrap">
      <div className="risk-bar">
        <div
          className="risk-bar-fill"
          style={{ width: `${value}%` }}
        />
      </div>

      <div className="risk-scale">
        <span>0</span>
        <span>50</span>
        <span>100</span>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
}) {
  return (
    <div className="field">
      <label>{label}</label>

      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    </div>
  );
}

function TextArea({ label, value, onChange, placeholder }) {
  return (
    <div className="field">
      <label>{label}</label>

      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={7}
      />
    </div>
  );
}

// --------------------------------------------------
// HOME PAGE
// --------------------------------------------------

function Home({ navigate, history }) {
  const total = history.length;

  const fraudCount = history.filter(
    (item) =>
      String(item.classification).toLowerCase() === "fraud"
  ).length;

  const suspiciousCount = history.filter(
    (item) =>
      String(item.classification).toLowerCase() === "suspicious"
  ).length;

  return (
    <main className="home-page">
      <section className="hero-section">
        <div className="hero-copy">
          <div className="eyebrow">ONLINE FRAUD DETECTION</div>

          <h1>
            Detect suspicious messages
            <br />
            before they become a threat.
          </h1>

          <p>
            ScamShield analyzes SMS messages, emails and call transcripts
            to identify potential fraud and provide a clear risk assessment.
          </p>

          <div className="hero-actions">
            <button
              className="primary-btn"
              onClick={() => navigate("analysis")}
            >
              Start Analysis
            </button>

            <button
              className="secondary-btn"
              onClick={() => navigate("history")}
            >
              View History
            </button>
          </div>
        </div>

        <div className="hero-panel">
          <div className="panel-header">
            <span>SCAMSHIELD MONITOR</span>
            <span className="status-dot">● Active</span>
          </div>

          <div className="monitor-row">
            <div>
              <span className="monitor-label">Total Analyses</span>
              <strong>{total}</strong>
            </div>

            <div>
              <span className="monitor-label">Fraud</span>
              <strong>{fraudCount}</strong>
            </div>

            <div>
              <span className="monitor-label">Suspicious</span>
              <strong>{suspiciousCount}</strong>
            </div>
          </div>

          <div className="monitor-footer">
            <span>Analysis engine</span>
            <strong>Operational</strong>
          </div>
        </div>
      </section>

      <section className="stats-section">
        <div className="stat-card">
          <span>ANALYSES</span>
          <strong>{total}</strong>
          <small>Total records analyzed</small>
        </div>

        <div className="stat-card">
          <span>FRAUD DETECTED</span>
          <strong>{fraudCount}</strong>
          <small>High-risk records</small>
        </div>

        <div className="stat-card">
          <span>SUSPICIOUS</span>
          <strong>{suspiciousCount}</strong>
          <small>Records requiring attention</small>
        </div>
      </section>

      <section className="info-section">
        <div>
          <div className="eyebrow">HOW IT WORKS</div>
          <h2>One workflow for multiple communication channels.</h2>
        </div>

        <div className="steps-grid">
          <div className="step-card">
            <span>01</span>
            <h3>Submit</h3>
            <p>
              Enter an SMS, email or call transcript that you want to analyze.
            </p>
          </div>

          <div className="step-card">
            <span>02</span>
            <h3>Analyze</h3>
            <p>
              The detection service evaluates the submitted content and
              calculates a risk score.
            </p>
          </div>

          <div className="step-card">
            <span>03</span>
            <h3>Review</h3>
            <p>
              Review the classification, risk level and detected indicators.
            </p>
          </div>
        </div>
      </section>

      <section className="classification-section">
        <div className="eyebrow">CLASSIFICATION</div>

        <div className="classification-grid">
          <div className="classification-card legitimate-card">
            <span>01</span>
            <h3>Legitimate</h3>
            <p>
              Low-risk content with no significant fraud indicators.
            </p>
          </div>

          <div className="classification-card suspicious-card">
            <span>02</span>
            <h3>Suspicious</h3>
            <p>
              Content showing warning signs that requires additional attention.
            </p>
          </div>

          <div className="classification-card fraud-card">
            <span>03</span>
            <h3>Fraud</h3>
            <p>
              High-risk content with strong indicators of fraudulent activity.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}

// --------------------------------------------------
// ANALYSIS PAGE
// --------------------------------------------------

function Analysis({ selectedChannel, onSave }) {
  const [channel, setChannel] = useState(selectedChannel || "sms");
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (selectedChannel) {
      setChannel(selectedChannel);
      setResult(null);
      setError("");
    }
  }, [selectedChannel]);

  const updateField = (key, value) => {
    setForm((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const analyze = async () => {
    setError("");
    setResult(null);

    if (channel === "sms") {
      if (!form.phone.trim() || !form.message.trim()) {
        setError("Please enter the phone number and SMS message.");
        return;
      }
    }

    if (channel === "email") {
      if (
        !form.email.trim() ||
        !form.subject.trim() ||
        !form.message.trim()
      ) {
        setError(
          "Please enter the sender email, subject and email content."
        );
        return;
      }
    }

    if (channel === "call") {
      if (!form.phone.trim() || !form.callTranscript.trim()) {
        setError(
          "Please enter the phone number and call transcript."
        );
        return;
      }
    }

    setLoading(true);

    try {
      let endpoint = "";
      let body = {};

      if (channel === "sms") {
        endpoint = `${API_BASE}/sms`;

        body = {
          phone: form.phone,
          message: form.message,
        };
      }

      if (channel === "email") {
        endpoint = `${API_BASE}/email`;

        body = {
          senderEmail: form.email,
          subject: form.subject,
          body: form.message,
        };
      }

      if (channel === "call") {
        endpoint = `${API_BASE}/call`;

        body = {
          phone: form.phone,
          duration: form.duration,
          direction: form.direction,
          transcript: form.callTranscript,
        };
      }

      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        throw new Error(`Server returned ${response.status}`);
      }

      const data = await response.json();

      const resultData = {
        ...data,
        reasons: cleanReasons(data.reasons),
      };

      setResult(resultData);
      onSave();
    } catch (err) {
      console.error(err);

      setError(
        "Unable to connect to the fraud detection service. Make sure Spring Boot and FastAPI are running."
      );
    } finally {
      setLoading(false);
    }
  };

  const switchChannel = (nextChannel) => {
    setChannel(nextChannel);
    setResult(null);
    setError("");
  };

  return (
    <main className="analysis-page">
      <section className="page-heading">
        <div>
          <div className="eyebrow">ANALYSIS</div>

          <h1>Analyze a communication</h1>

          <p>
            Submit the content you want to evaluate and review its
            fraud-risk classification.
          </p>
        </div>
      </section>

      <div className="analysis-tabs">
        <button
          className={channel === "sms" ? "active" : ""}
          onClick={() => switchChannel("sms")}
        >
          SMS
        </button>

        <button
          className={channel === "email" ? "active" : ""}
          onClick={() => switchChannel("email")}
        >
          Email
        </button>

        <button
          className={channel === "call" ? "active" : ""}
          onClick={() => switchChannel("call")}
        >
          Call
        </button>
      </div>

      <section className="analysis-layout">
        <div className="analysis-form-card">
          <div className="card-heading">
            <div>
              <span className="eyebrow">
                {channel.toUpperCase()} ANALYSIS
              </span>

              <h2>
                {channel === "sms"
                  ? "SMS Message"
                  : channel === "email"
                  ? "Email Message"
                  : "Call Transcript"}
              </h2>
            </div>
          </div>

          {channel === "sms" && (
            <>
              <Field
                label="Phone Number"
                value={form.phone}
                onChange={(value) => updateField("phone", value)}
                placeholder="+91 98765 43210"
              />

              <TextArea
                label="SMS Message"
                value={form.message}
                onChange={(value) => updateField("message", value)}
                placeholder="Paste the SMS message here..."
              />
            </>
          )}

          {channel === "email" && (
            <>
              <Field
                label="Sender Email"
                value={form.email}
                onChange={(value) => updateField("email", value)}
                placeholder="sender@example.com"
                type="email"
              />

              <Field
                label="Subject"
                value={form.subject}
                onChange={(value) => updateField("subject", value)}
                placeholder="Email subject"
              />

              <TextArea
                label="Email Content"
                value={form.message}
                onChange={(value) => updateField("message", value)}
                placeholder="Paste the email content here..."
              />
            </>
          )}

          {channel === "call" && (
            <>
              <Field
                label="Phone Number"
                value={form.phone}
                onChange={(value) => updateField("phone", value)}
                placeholder="+91 98765 43210"
              />

              <div className="two-column-fields">
                <Field
                  label="Duration"
                  value={form.duration}
                  onChange={(value) => updateField("duration", value)}
                  placeholder="05:32"
                />

                <div className="field">
                  <label>Direction</label>

                  <select
                    value={form.direction}
                    onChange={(e) =>
                      updateField("direction", e.target.value)
                    }
                  >
                    <option value="Incoming">Incoming</option>
                    <option value="Outgoing">Outgoing</option>
                  </select>
                </div>
              </div>

              <TextArea
                label="Call Transcript"
                value={form.callTranscript}
                onChange={(value) =>
                  updateField("callTranscript", value)
                }
                placeholder="Enter the call transcript here..."
              />
            </>
          )}

          {error && (
            <div className="error-message">
              {error}
            </div>
          )}

          <button
            className="primary-btn analyze-btn"
            onClick={analyze}
            disabled={loading}
          >
            {loading ? "Analyzing..." : "Analyze"}
          </button>
        </div>

        <div className="result-card">
          {!result ? (
            <div className="empty-result">
              <div className="empty-icon">◎</div>

              <h3>Analysis Result</h3>

              <p>
                Submit a message to see its risk score and
                classification.
              </p>
            </div>
          ) : (
            <>
              <div className="result-header">
                <div>
                  <span className="eyebrow">
                    ANALYSIS RESULT
                  </span>

                  <h2>Risk Assessment</h2>
                </div>

                <Badge classification={result.classification} />
              </div>

              <div className="risk-score-section">
                <div className="risk-score-top">
                  <span>Risk Score</span>

                  <strong>
                    {Number(result.riskScore || 0).toFixed(1)}
                    /100
                  </strong>
                </div>

                <RiskBar score={result.riskScore} />
              </div>

              <div className="result-metrics">
                <div>
                  <span>Classification</span>
                  <strong>{result.classification}</strong>
                </div>

                <div>
                  <span>Message Risk</span>
                  <strong>
                    {Number(result.messageRisk || 0).toFixed(1)}
                  </strong>
                </div>

                {result.urlRisk !== null &&
                  result.urlRisk !== undefined && (
                    <div>
                      <span>URL Risk</span>
                      <strong>
                        {Number(result.urlRisk || 0).toFixed(1)}
                      </strong>
                    </div>
                  )}
              </div>

              {Array.isArray(result.urls) &&
                result.urls.length > 0 && (
                  <div className="result-section">
                    <span className="result-section-title">
                      Detected URLs
                    </span>

                    <div className="url-list">
                      {result.urls.map((url, index) => (
                        <div className="url-item" key={index}>
                          {url}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              {(() => {
                const reasons = cleanReasons(result.reasons);

                return reasons.length > 0 ? (
                  <div className="result-section">
                    <span className="result-section-title">
                      Detection Indicators
                    </span>

                    <ul className="reason-list">
                      {reasons.map((reason, index) => (
                        <li key={index}>{reason}</li>
                      ))}
                    </ul>
                  </div>
                ) : null;
              })()}
            </>
          )}
        </div>
      </section>
    </main>
  );
}

// --------------------------------------------------
// HISTORY PAGE
// --------------------------------------------------

function History({ history, onClear }) {
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);

  const filteredHistory = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return history;

    return history.filter((item) => {
      const values = [
        item.channel,
        item.phone,
        item.email,
        item.subject,
        item.input,
        item.classification,
      ];

      return values.some((value) =>
        String(value || "").toLowerCase().includes(query)
      );
    });
  }, [history, search]);

  return (
    <main className="history-page">
      <section className="page-heading history-heading">
        <div>
          <div className="eyebrow">HISTORY</div>

          <h1>Analysis History</h1>

          <p>
            Review previously analyzed SMS messages, emails and calls.
          </p>
        </div>

        {history.length > 0 && (
          <button
            className="danger-outline-btn"
            onClick={onClear}
          >
            Clear History
          </button>
        )}
      </section>

      <section className="history-card">
        <div className="history-toolbar">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search phone, email, subject, channel..."
          />

          <span>
            {filteredHistory.length} record
            {filteredHistory.length !== 1 ? "s" : ""}
          </span>
        </div>

        {filteredHistory.length === 0 ? (
          <div className="history-empty">
            <div className="empty-icon">◌</div>

            <h3>No analysis records</h3>

            <p>
              Your analyzed SMS messages, emails and calls will
              appear here.
            </p>
          </div>
        ) : (
          <div className="history-table-wrap">
            <table className="history-table">
              <thead>
                <tr>
                  <th>Channel</th>
                  <th>Phone / Email</th>
                  <th>Subject</th>
                  <th>Classification</th>
                  <th>Risk Score</th>
                  <th>Date</th>
                  <th>Open</th>
                </tr>
              </thead>

              <tbody>
                {filteredHistory.map((item) => (
                  <tr
                    key={item.id}
                    className="history-row-clickable"
                    onClick={() => setSelected(item)}
                  >
                    <td>
                      <strong>{item.channel}</strong>
                    </td>

                    <td>
                      {item.channel === "Email"
                        ? item.email || "—"
                        : item.phone || "—"}
                    </td>

                    <td>
                      {item.channel === "Email" ? (
                        <span className="history-subject">
                          {item.subject || "—"}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>

                    <td>
                      <Badge classification={item.classification} />
                    </td>

                    <td>
                      <strong>
                        {Number(item.riskScore || 0).toFixed(1)}
                      </strong>
                    </td>

                    <td>{formatDate(item.date)}</td>

                    <td>
                      <button
                        className="history-open"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelected(item);
                        }}
                      >
                        Open
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selected && (
        <div
          className="history-modal-backdrop"
          onClick={() => setSelected(null)}
        >
          <div
            className="history-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="history-modal-header">
              <div>
                <span className="eyebrow">
                  {selected.channel} ANALYSIS
                </span>

                <h2>Analysis Details</h2>
              </div>

              <button
                className="modal-close"
                onClick={() => setSelected(null)}
              >
                ×
              </button>
            </div>

            {/* Corrected modal summary: no duplicate elements */}
            <div className="modal-summary">
              <div>
                <span>Classification</span>
                <Badge classification={selected.classification} />
              </div>

              <div>
                <span>Final Risk Score</span>
                <strong>
                  {Number(selected.riskScore || 0).toFixed(1)}/100
                </strong>
              </div>

              <div>
                <span>Message Risk</span>
                <strong>
                  {Number(selected.messageRisk || 0).toFixed(1)}/100
                </strong>
              </div>

              <div>
                <span>URL Risk</span>
                <strong>
                  {selected.urlRisk == null
                    ? "Not available"
                    : `${Number(selected.urlRisk).toFixed(1)}/100`}
                </strong>
              </div>

              <div>
                <span>Date</span>
                <strong>{formatDate(selected.date)}</strong>
              </div>
            </div>

            <div className="modal-fields">
              {selected.channel === "SMS" && (
                <>
                  <div>
                    <span>Phone Number</span>
                    <strong>{selected.phone || "—"}</strong>
                  </div>

                  <div className="modal-content-block">
                    <span>SMS Message</span>
                    <p>{selected.input || "—"}</p>
                  </div>
                </>
              )}

              {selected.channel === "Email" && (
                <>
                  <div>
                    <span>Sender Email</span>
                    <strong>{selected.email || "—"}</strong>
                  </div>

                  <div>
                    <span>Subject</span>
                    <strong>{selected.subject || "—"}</strong>
                  </div>

                  <div className="modal-content-block">
                    <span>Email Content</span>
                    <p>{selected.input || "—"}</p>
                  </div>
                </>
              )}

              {selected.channel === "Call" && (
                <>
                  <div>
                    <span>Phone Number</span>
                    <strong>{selected.phone || "—"}</strong>
                  </div>

                  <div>
                    <span>Duration</span>
                    <strong>{selected.duration || "—"}</strong>
                  </div>

                  <div>
                    <span>Direction</span>
                    <strong>{selected.direction || "—"}</strong>
                  </div>

                  <div className="modal-content-block">
                    <span>Call Transcript</span>
                    <p>{selected.input || "—"}</p>
                  </div>
                </>
              )}
            </div>

            <div className="modal-section">
              <span className="result-section-title">
                Detection Indicators
              </span>

              {cleanReasons(selected.reasons).length > 0 ? (
                <ul className="reason-list">
                  {cleanReasons(selected.reasons).map((reason, index) => (
                    <li key={index}>{reason}</li>
                  ))}
                </ul>
              ) : (
                <p className="no-indicators">
                  No specific fraud indicators were returned by
                  the analysis service.
                </p>
              )}
            </div>

            {Array.isArray(selected.urls) &&
              selected.urls.length > 0 && (
                <div className="modal-section">
                  <span className="result-section-title">
                    Detected URLs
                  </span>

                  <div className="url-list">
                    {selected.urls.map((url, index) => (
                      <div className="url-item" key={index}>
                        {url}
                      </div>
                    ))}
                  </div>
                </div>
              )}
          </div>
        </div>
      )}
    </main>
  );
}

// --------------------------------------------------
// MAIN APP - DATABASE CONNECTED
// --------------------------------------------------

function App() {
  const [page, setPage] = useState("home");
  const [selectedChannel, setSelectedChannel] = useState("sms");
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const loadHistory = async () => {
    setHistoryLoading(true);

    try {
      const response = await fetch(`${API_BASE}/history`);

      if (!response.ok) {
        throw new Error(`History API returned ${response.status}`);
      }

      const records = await response.json();

      setHistory(
        Array.isArray(records)
          ? records.map(mapDatabaseRecord)
          : []
      );
    } catch (error) {
      console.error("Unable to load history:", error);
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const navigate = (nextPage) => {
    setPage(nextPage);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });

    if (nextPage === "history") {
      loadHistory();
    }
  };

  const openAnalysis = (channel) => {
    setSelectedChannel(channel);
    navigate("analysis");
  };

  const saveHistory = () => {
    loadHistory();
  };

  const clearHistory = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to clear all analysis history?"
    );

    if (!confirmed) return;

    try {
      const response = await fetch(`${API_BASE}/history`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error(`Delete failed: ${response.status}`);
      }

      setHistory([]);
    } catch (error) {
      console.error("Unable to clear history:", error);

      alert(
        "Unable to clear history. Please check whether the backend is running."
      );
    }
  };

  return (
    <div className="app">
      <header className="navbar">
        <div
          className="brand"
          onClick={() => navigate("home")}
        >
          <div className="brand-mark">
            S
          </div>

          <div>
            <strong>ScamShield</strong>
            <span>Online Fraud Detection System</span>
          </div>
        </div>

        <nav>
          <button
            className={page === "home" ? "active" : ""}
            onClick={() => navigate("home")}
          >
            Home
          </button>

          <button
            className={page === "analysis" ? "active" : ""}
            onClick={() => navigate("analysis")}
          >
            Analysis
          </button>

          <button
            className={page === "history" ? "active" : ""}
            onClick={() => navigate("history")}
          >
            History
          </button>
        </nav>
      </header>

      {page === "home" && (
        <Home
          navigate={navigate}
          history={history}
        />
      )}

      {page === "analysis" && (
        <Analysis
          selectedChannel={selectedChannel}
          onSave={saveHistory}
        />
      )}

      {page === "history" && (
        historyLoading && history.length === 0 ? (
          <main className="history-page">
            <section className="page-heading">
              <div>
                <div className="eyebrow">HISTORY</div>
                <h1>Analysis History</h1>
                <p>Loading saved analysis records...</p>
              </div>
            </section>
          </main>
        ) : (
          <History
            history={history}
            onClear={clearHistory}
          />
        )
      )}

      <footer className="footer">
        <div>
          <strong>ScamShield</strong>
          <span>Online Fraud Detection System</span>
        </div>

        <p>
          Analyze suspicious communications responsibly.
        </p>
      </footer>
    </div>
  );
}

// --------------------------------------------------
// RENDER APPLICATION
// --------------------------------------------------

ReactDOM.createRoot(
  document.getElementById("root")
).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
