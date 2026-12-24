
import React, { useEffect, useMemo, useRef, useState } from "react";
import ReactDOM from "react-dom/client";
import "./style.css";

const API_BASE = "/api/fraud";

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

function ManualAnalysis({ selectedChannel, onSave }) {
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
// ANALYSIS PAGE - MONITORING MODE SELECTOR
// --------------------------------------------------

function Analysis({ selectedChannel, onSave, onSelectChannel }) {
  const [activeMode, setActiveMode] = useState("manual");
  const [activeRealtimeSection, setActiveRealtimeSection] = useState("gmail");

  const openManualCall = () => {
    if (onSelectChannel) onSelectChannel("call");
    setActiveMode("manual");
  };

  return (
    <main className="analysis-page">
      <section className="analysis-mode-section">
        <div className="analysis-mode-heading">
          <div className="eyebrow">SCAMSHIELD ANALYSIS</div>
          <h1>Communication Monitoring</h1>
          <p>
            Monitor suspicious communications manually or use
            automated monitoring tools.
          </p>
        </div>

        <div className="analysis-mode-tabs">
          <button
            type="button"
            className={activeMode === "realtime" ? "active" : ""}
            onClick={() => setActiveMode("realtime")}
          >
            <span className="analysis-mode-icon">◉</span>
            Real-Time Monitoring
          </button>

          <button
            type="button"
            className={activeMode === "manual" ? "active" : ""}
            onClick={() => setActiveMode("manual")}
          >
            <span className="analysis-mode-icon">▤</span>
            Manual Monitoring
          </button>
        </div>
      </section>

      {/* Keep the existing manual component mounted and unchanged. */}
      <div style={{ display: activeMode === "manual" ? "block" : "none" }}>
        <ManualAnalysis
          selectedChannel={selectedChannel}
          onSave={onSave}
        />
      </div>

      {activeMode === "realtime" && (
        <section className="realtime-wrapper">
          <div className="realtime-subtabs">
            <button
              type="button"
              className={activeRealtimeSection === "gmail" ? "active" : ""}
              onClick={() => setActiveRealtimeSection("gmail")}
            >
              ✉ Gmail Analysis
            </button>

            <button
              type="button"
              className={activeRealtimeSection === "call" ? "active" : ""}
              onClick={() => setActiveRealtimeSection("call")}
            >
              ☎ Call Monitoring
            </button>
          </div>

          <div className="realtime-content">
            {activeRealtimeSection === "gmail" ? (
              <GmailAnalysis onSave={onSave} />
            ) : (
              <CallMonitoring onOpenManualCall={openManualCall} onSave={onSave} />
            )}
          </div>
        </section>
      )}
    </main>
  );
}


// --------------------------------------------------
// GMAIL ANALYSIS - BACKEND INTEGRATION
// --------------------------------------------------

const GMAIL_API_BASE = "/api/gmail";

function GmailAnalysis({ onSave }) {
  const [connected, setConnected] = useState(false);
  const [monitoring, setMonitoring] = useState(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [error, setError] = useState("");

  const refreshStatus = async () => {
    setLoadingStatus(true);
    setError("");

    try {
      const [statusResponse, autoResponse] = await Promise.all([
        fetch(`${GMAIL_API_BASE}/status`),
        fetch(`${GMAIL_API_BASE}/auto-status`),
      ]);

      if (!statusResponse.ok || !autoResponse.ok) {
        throw new Error("Unable to retrieve Gmail monitoring status.");
      }

      const statusData = await statusResponse.json();
      const autoData = await autoResponse.json();

      setConnected(Boolean(statusData.connected));
      setMonitoring(autoData);
    } catch (err) {
      setError(err.message || "Unable to connect to the Gmail backend.");
    } finally {
      setLoadingStatus(false);
    }
  };

  useEffect(() => {
    refreshStatus();
  }, []);

  const connectGmail = () => {
    window.location.href = `${GMAIL_API_BASE}/connect`;
  };

  const disconnectGmail = async () => {
    const confirmed = window.confirm(
      "Disconnect the Gmail account from ScamShield?"
    );

    if (!confirmed) return;

    setError("");

    try {
      const response = await fetch(`${GMAIL_API_BASE}/disconnect`, {
        method: "POST",
      });

      if (!response.ok) {
        throw new Error("Gmail disconnect request failed.");
      }

      setConnected(false);
      setScanResult(null);
      await refreshStatus();
    } catch (err) {
      setError(err.message || "Unable to disconnect Gmail.");
    }
  };

  const scanInbox = async () => {
    setScanning(true);
    setError("");
    setScanResult(null);

    try {
      const response = await fetch(
        `${GMAIL_API_BASE}/scan?maxResults=10`,
        { method: "POST" }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.message || data.error || `Gmail scan failed (${response.status}).`
        );
      }

      setScanResult(data);

      if (onSave) onSave();
    } catch (err) {
      setError(err.message || "Unable to scan the Gmail inbox.");
    } finally {
      setScanning(false);
    }
  };

  const results = Array.isArray(scanResult?.results)
    ? scanResult.results
    : [];

  return (
    <div className="realtime-page">
      <div className="realtime-page-heading">
        <div>
          <div className="eyebrow">EMAIL SECURITY</div>
          <h2>Gmail Analysis</h2>
          <p>
            Connect Gmail to scan inbox messages for suspicious
            content and potential fraud.
          </p>
        </div>

        <button
          type="button"
          className="realtime-refresh-button"
          onClick={refreshStatus}
          disabled={loadingStatus}
        >
          ↻ {loadingStatus ? "Checking..." : "Refresh Status"}
        </button>
      </div>

      <div className="realtime-status-grid">
        <div className="realtime-status-card">
          <span className="realtime-status-label">Gmail Connection</span>
          <strong className={connected ? "status-positive" : "status-neutral"}>
            {loadingStatus ? "Checking..." : connected ? "Connected" : "Not Connected"}
          </strong>
          <small>
            {connected ? "Gmail authorization is active" : "Connect your Google account to begin"}
          </small>
        </div>

        <div className="realtime-status-card">
          <span className="realtime-status-label">Automatic Monitoring</span>
          <strong className={monitoring?.monitoringEnabled ? "status-positive" : "status-neutral"}>
            {loadingStatus
              ? "Checking..."
              : monitoring?.monitoringEnabled
                ? "Enabled"
                : "Disabled"}
          </strong>
          <small>
            {monitoring?.pollingIntervalSeconds
              ? `Inbox check interval: ${monitoring.pollingIntervalSeconds} seconds`
              : "Backend scheduler status"}
          </small>
        </div>

        <div className="realtime-status-card">
          <span className="realtime-status-label">Monitoring Mode</span>
          <strong>Backend Polling</strong>
          <small>{monitoring?.mode || "Local backend monitoring"}</small>
        </div>
      </div>

      <div className="realtime-action-card">
        <div>
          <h3>{connected ? "Your Gmail account is connected" : "Connect your Gmail account"}</h3>
          <p>
            {connected
              ? "You can manually scan your inbox. Automatic scanning is controlled by the backend scheduler."
              : "Authorize ScamShield through Google OAuth before scanning inbox messages."}
          </p>
        </div>

        <div className="realtime-action-buttons">
          {connected ? (
            <>
              <button
                type="button"
                className="realtime-primary-button"
                onClick={scanInbox}
                disabled={scanning}
              >
                {scanning ? "Scanning Inbox..." : "Scan Inbox"}
              </button>

              <button
                type="button"
                className="realtime-secondary-button"
                onClick={disconnectGmail}
              >
                Disconnect
              </button>
            </>
          ) : (
            <button
              type="button"
              className="realtime-primary-button"
              onClick={connectGmail}
              disabled={loadingStatus}
            >
              Connect Gmail
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="realtime-error" role="alert">
          {error}
        </div>
      )}

      {scanResult && (
        <section className="realtime-results">
          <h3>Latest Inbox Scan</h3>

          <div className="realtime-scan-summary">
            <div>
              <strong>{scanResult.fetched ?? 0}</strong>
              <span>Fetched</span>
            </div>
            <div>
              <strong>{scanResult.analyzed ?? results.length}</strong>
              <span>Analyzed</span>
            </div>
            <div>
              <strong>{scanResult.skipped ?? 0}</strong>
              <span>Skipped</span>
            </div>
          </div>

          {results.length > 0 ? (
            <div className="realtime-email-list">
              {results.map((item, index) => (
                <article
                  className="realtime-email-item"
                  key={item.analysisId || `${item.sender}-${index}`}
                >
                  <div className="realtime-email-details">
                    <strong>{item.subject || "(No subject)"}</strong>
                    <span>{item.sender || "Unknown sender"}</span>
                  </div>

                  <div className="realtime-email-risk">
                    <strong>{Number(item.riskScore || 0).toFixed(1)}%</strong>
                    <span className={`risk-${String(item.classification || "").toLowerCase()}`}>
                      {item.classification || "Unclassified"}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="realtime-empty">
              Scan completed. No new messages were returned in this scan.
              Previously scanned messages may be skipped.
            </p>
          )}
        </section>
      )}

      <p className="realtime-footnote">
        Gmail scan results are saved to ScamShield analysis history.
        Automatic inbox scanning runs through the configured backend scheduler.
      </p>
    </div>
  );
}


// --------------------------------------------------
// CALL MONITORING - CURRENT IMPLEMENTATION STATUS
// --------------------------------------------------

function CallMonitoring({ onOpenManualCall, onSave }) {
  const [roomId, setRoomId] = useState("");
  const [callStatus, setCallStatus] = useState("Not connected");
  const [isConnected, setIsConnected] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [error, setError] = useState("");
  const [remoteReady, setRemoteReady] = useState(false);
  const [transcriptEntries, setTranscriptEntries] = useState([]);
  const [liveRisk, setLiveRisk] = useState(null);
  const [transcriptionStatus, setTranscriptionStatus] = useState("Waiting for call...");

  const socketRef = useRef(null);
  const peerRef = useRef(null);
  const localStreamRef = useRef(null);
  const remoteAudioRef = useRef(null);
  const waitingRef = useRef(false);
  const pendingCandidatesRef = useRef([]);
  const recognitionRef = useRef(null);
  const recognitionRestartTimerRef = useRef(null);
  const whisperRecorderRef = useRef(null);
  const whisperTimerRef = useRef(null);
  const whisperActiveRef = useRef(false);
  const whisperRecorderDoneRef = useRef(Promise.resolve());
  const transcriptEntriesRef = useRef([]);
  const callStartedAtRef = useRef(null);
  const savingCallRef = useRef(false);

  const appendTranscript = (speaker, text) => {
    const entry = {
      id: `${Date.now()}-${Math.random()}`,
      speaker,
      text,
      time: new Date().toLocaleTimeString()
    };

    transcriptEntriesRef.current = [
      ...transcriptEntriesRef.current,
      entry
    ];
    setTranscriptEntries(transcriptEntriesRef.current);
  };

  const analyzeLiveChunk = async (text) => {
    try {
      const response = await fetch(`${API_BASE}/call/live`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transcript: text,
          phoneNumber: null,
          durationSeconds: null,
          direction: "Incoming"
        })
      });

      if (!response.ok) {
        throw new Error("Live analysis request failed");
      }

      const result = await response.json();
      setLiveRisk(result);
    } catch (err) {
      console.error("Live call analysis error:", err);
    }
  };

  const stopWhisperTranscription = async () => {
    whisperActiveRef.current = false;
    clearTimeout(whisperTimerRef.current);

    const recorder = whisperRecorderRef.current;
    whisperRecorderRef.current = null;

    if (recorder && recorder.state !== "inactive") {
      recorder.stop();
    }

    // Wait until the final audio chunk has finished uploading and transcribing.
    await whisperRecorderDoneRef.current;

    setTranscriptionStatus("Transcription stopped.");
  };

  const startWhisperTranscription = (stream) => {
    if (!stream || !stream.getAudioTracks().length) {
      setTranscriptionStatus("Microphone stream is unavailable.");
      return;
    }

    if (!window.MediaRecorder) {
      setTranscriptionStatus("Audio recording is not supported in this browser.");
      return;
    }

    if (whisperActiveRef.current) return;

    whisperActiveRef.current = true;
    setTranscriptionStatus("Whisper is listening...");

    const recordNextChunk = () => {
      if (!whisperActiveRef.current || !localStreamRef.current) return;

      try {
        const mimeType = [
          "audio/webm;codecs=opus",
          "audio/webm",
          "audio/mp4"
        ].find((type) => MediaRecorder.isTypeSupported(type));

        const recorder = new MediaRecorder(
          stream,
          mimeType ? { mimeType } : undefined
        );

        const chunks = [];

        let finishRecorderProcessing;
        whisperRecorderDoneRef.current = new Promise((resolve) => {
          finishRecorderProcessing = resolve;
        });

        whisperRecorderRef.current = recorder;

        recorder.ondataavailable = (event) => {
          if (event.data && event.data.size > 0) {
            chunks.push(event.data);
          }
        };

        recorder.onerror = (event) => {
          console.error("[Whisper] Recorder error:", event.error);
          setTranscriptionStatus("Microphone recording error.");
        };

        recorder.onstop = async () => {
          if (whisperRecorderRef.current === recorder) {
            whisperRecorderRef.current = null;
          }

          const audioBlob = new Blob(chunks, {
            type: recorder.mimeType || "audio/webm"
          });

          if (audioBlob.size > 1000) {
            try {
              setTranscriptionStatus("Processing speech with Whisper...");

              const formData = new FormData();
              formData.append("audio", audioBlob, "audio.webm");

              const response = await fetch("/ml/transcribe", {
                method: "POST",
                body: formData
              });

              if (!response.ok) {
                throw new Error(`Whisper API returned ${response.status}`);
              }

              const result = await response.json();
              const text = (result.transcript || "").trim();

              if (text && whisperActiveRef.current) {
                console.log("[Whisper] Transcript:", text);

                appendTranscript("You", text);
                sendSignal({ type: "transcript", text });
                analyzeLiveChunk(text);

                setTranscriptionStatus("Listening for speech...");
              }
            } catch (err) {
              console.error("[Whisper] Transcription error:", err);
              setTranscriptionStatus("Whisper processing failed. Retrying...");
            }
          }

          // Signal that this chunk, including its Whisper request, is complete.
          finishRecorderProcessing();

          if (whisperActiveRef.current && localStreamRef.current) {
            whisperTimerRef.current = setTimeout(recordNextChunk, 150);
          }
        };

        recorder.start();

        whisperTimerRef.current = setTimeout(() => {
          if (recorder.state === "recording") {
            recorder.stop();
          }
        }, 4000);

      } catch (err) {
        console.error("[Whisper] Could not start recorder:", err);
        setTranscriptionStatus("Could not start audio recording.");
        whisperActiveRef.current = false;
      }
    };

    recordNextChunk();
  };

  const sendSignal = (payload) => {
    const socket = socketRef.current;

    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(payload));
    }
  };

  const createPeerConnection = () => {
    if (peerRef.current) return peerRef.current;

    const peer = new RTCPeerConnection({
      iceServers: [
        { urls: "stun:stun.l.google.com:19302" }
      ]
    });

    const localStream = localStreamRef.current;

    if (localStream) {
      localStream.getTracks().forEach((track) => {
        peer.addTrack(track, localStream);
      });
    }

    peer.onicecandidate = (event) => {
      if (event.candidate) {
        sendSignal({
          type: "ice-candidate",
          candidate: event.candidate
        });
      }
    };

    peer.ontrack = (event) => {
      if (remoteAudioRef.current && event.streams[0]) {
        remoteAudioRef.current.srcObject = event.streams[0];
        remoteAudioRef.current.play().catch(() => {
          setCallStatus("Connected — press play if audio is blocked");
        });
        setRemoteReady(true);
      }
    };

    peer.onconnectionstatechange = () => {
      const state = peer.connectionState;

      if (state === "connected") {
        setIsConnected(true);
        setCallStatus("Call connected");
      } else if (state === "connecting") {
        setCallStatus("Connecting audio...");
      } else if (state === "disconnected") {
        setIsConnected(false);
        setCallStatus("Connection interrupted");
      } else if (state === "failed") {
        setIsConnected(false);
        setCallStatus("Connection failed");
        setError("WebRTC connection failed. Check network access and try again.");
      } else if (state === "closed") {
        setIsConnected(false);
      }
    };

    peerRef.current = peer;
    return peer;
  };

  const handleSignal = async (message) => {
    try {
      if (message.type === "transcript" && message.text) {
        appendTranscript("Other participant", message.text);
        analyzeLiveChunk(message.text);
        return;
      }

      if (message.type === "waiting") {
        waitingRef.current = true;
        setCallStatus("Waiting for another participant...");
        return;
      }

      if (message.type === "peer-joined") {
        setCallStatus("Participant joined. Establishing call...");

        // The first participant receives "waiting" before "peer-joined".
        // Only that participant creates the offer.
        if (waitingRef.current && peerRef.current) {
          const offer = await peerRef.current.createOffer();
          await peerRef.current.setLocalDescription(offer);
          sendSignal({
            type: "offer",
            offer: peerRef.current.localDescription
          });
        }
        return;
      }

      if (message.type === "offer") {
        const peer = createPeerConnection();
        await peer.setRemoteDescription(
          new RTCSessionDescription(message.offer)
        );

        for (const candidate of pendingCandidatesRef.current) {
          await peer.addIceCandidate(new RTCIceCandidate(candidate));
        }
        pendingCandidatesRef.current = [];

        const answer = await peer.createAnswer();
        await peer.setLocalDescription(answer);

        sendSignal({
          type: "answer",
          answer: peer.localDescription
        });
        return;
      }

      if (message.type === "answer") {
        const peer = peerRef.current;

        if (peer) {
          await peer.setRemoteDescription(
            new RTCSessionDescription(message.answer)
          );

          for (const candidate of pendingCandidatesRef.current) {
            await peer.addIceCandidate(new RTCIceCandidate(candidate));
          }
          pendingCandidatesRef.current = [];
        }
        return;
      }

      if (message.type === "ice-candidate" && message.candidate) {
        const peer = peerRef.current;

        if (peer && peer.remoteDescription) {
          await peer.addIceCandidate(
            new RTCIceCandidate(message.candidate)
          );
        } else {
          pendingCandidatesRef.current.push(message.candidate);
        }
        return;
      }

      if (message.type === "peer-left") {
        setCallStatus("The other participant left the call");
        setIsConnected(false);
        setRemoteReady(false);

        if (remoteAudioRef.current) {
          remoteAudioRef.current.srcObject = null;
        }

        if (peerRef.current) {
          peerRef.current.close();
          peerRef.current = null;
        }
      }
    } catch (err) {
      console.error("Call signalling error:", err);
      setError(err.message || "An error occurred while setting up the call.");
    }
  };

  const startCall = async (requestedRoomId) => {
    const cleanRoomId = requestedRoomId.trim();

    if (!/^[A-Za-z0-9_-]{1,64}$/.test(cleanRoomId)) {
      setError("Room ID must contain only letters, numbers, hyphens or underscores.");
      return;
    }

    // Reset previous call data before starting a new call.
    transcriptEntriesRef.current = [];
    setTranscriptEntries([]);
    setLiveRisk(null);
    setTranscriptionStatus("Preparing live transcription...");
    waitingRef.current = false;
    savingCallRef.current = false;
    callStartedAtRef.current = null;
    pendingCandidatesRef.current = [];

    setError("");
    setCallStatus("Requesting microphone permission...");

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Microphone access is unavailable. Open the app on localhost or use HTTPS.");
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: false
      });

      localStreamRef.current = stream;

      const audioTrack = stream.getAudioTracks()[0];
      console.log("[ScamShield MIC] Track diagnostics:", {
        trackExists: !!audioTrack,
        label: audioTrack?.label,
        enabled: audioTrack?.enabled,
        muted: audioTrack?.muted,
        readyState: audioTrack?.readyState,
        settings: audioTrack?.getSettings()
      });

      // Start local Whisper transcription after microphone access succeeds.
      startWhisperTranscription(stream);

      setRoomId(cleanRoomId);
      setCallStatus("Connecting to call room...");

      const socket = new WebSocket(
        `${window.location.protocol === "https:" ? "wss:" : "ws:"}//${window.location.host}/ws/call/${encodeURIComponent(cleanRoomId)}`
      );

      socketRef.current = socket;

      socket.onopen = () => {
        setCallStatus("Connected to call room. Waiting for participant...");
        callStartedAtRef.current = Date.now();
        createPeerConnection();
      };

      socket.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          handleSignal(message);
        } catch (err) {
          console.error("Invalid signalling message:", err);
        }
      };

      socket.onerror = () => {
        setError("Could not connect to the call server. Check that the backend is running.");
        setCallStatus("Call server connection error");
      };

      socket.onclose = () => {
        if (peerRef.current?.connectionState !== "connected") {
          setCallStatus("Call room disconnected");
        }
      };
    } catch (err) {
      console.error("Unable to start call:", err);

      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => track.stop());
        localStreamRef.current = null;
      }

      setError(err.message || "Unable to start the call.");
      setCallStatus("Call could not be started");
    }
  };

  const toggleMute = () => {
    const stream = localStreamRef.current;
    if (!stream) return;

    const nextMuted = !isMuted;
    stream.getAudioTracks().forEach((track) => {
      track.enabled = !nextMuted;
    });
    setIsMuted(nextMuted);
  };

  const endCall = async () => {
    await stopWhisperTranscription();
    clearTimeout(recognitionRestartTimerRef.current);
    // Stop speech recognition before creating the final transcript snapshot.
    if (recognitionRef.current) {
      recognitionRef.current.onresult = null;
      recognitionRef.current.onend = null;
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }

    const fullTranscript = transcriptEntriesRef.current
      .map((entry) => `${entry.speaker}: ${entry.text}`)
      .join("\n");

    // Only the room creator saves the combined call, avoiding duplicate records.
    if (
      waitingRef.current &&
      fullTranscript.trim() &&
      !savingCallRef.current
    ) {
      savingCallRef.current = true;

      try {
        const durationSeconds = callStartedAtRef.current
          ? Math.max(0, Math.floor((Date.now() - callStartedAtRef.current) / 1000))
          : 0;

        const response = await fetch(`${API_BASE}/call`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            transcript: fullTranscript,
            phoneNumber: null,
            durationSeconds,
            direction: "Incoming"
          })
        });

        if (!response.ok) {
          throw new Error("Could not save call analysis to History.");
        }

        setTranscriptionStatus("Call transcript saved to History.");
        if (onSave) onSave();
      } catch (err) {
        console.error("Call history save error:", err);
        setError("Call ended, but saving the transcript to History failed.");
      } finally {
        savingCallRef.current = false;
      }
    }

    if (socketRef.current) {
      socketRef.current.close();
      socketRef.current = null;
    }

    if (peerRef.current) {
      peerRef.current.close();
      peerRef.current = null;
    }

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }

    if (remoteAudioRef.current) {
      remoteAudioRef.current.srcObject = null;
    }

    waitingRef.current = false;
    pendingCandidatesRef.current = [];
    callStartedAtRef.current = null;
    setIsConnected(false);
    setIsMuted(false);
    setRemoteReady(false);
    setCallStatus("Call ended");
  };

  useEffect(() => {
    return () => {
      stopWhisperTranscription();
      clearTimeout(recognitionRestartTimerRef.current);
      if (socketRef.current) socketRef.current.close();
      if (peerRef.current) peerRef.current.close();
      if (recognitionRef.current) {
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      }

      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const createRoom = () => {
    const newRoomId = `scamshield-${Math.random().toString(36).slice(2, 9)}`;
    setRoomId(newRoomId);
    startCall(newRoomId);
  };

  const isInCall = Boolean(socketRef.current);

  const riskSignals = Array.isArray(liveRisk?.riskSignals)
    ? liveRisk.riskSignals
    : Array.isArray(liveRisk?.reasons)
      ? liveRisk.reasons
      : [];

  const riskValue = Math.min(
    100,
    Math.max(0, Number(liveRisk?.riskScore ?? 0))
  );

  return (
    <div className="realtime-page call-security-page">
      <header className="cs-page-header">
        <div>
          <div className="cs-eyebrow">
            <span className="cs-eyebrow-dot" />
            SCAMSHIELD / SECURITY CENTER
          </div>
          <h2>Call Monitoring</h2>
          <p>AI-powered call intelligence and real-time fraud detection.</p>
        </div>
        <div className="cs-header-badge">
          <span className="cs-live-dot" />
          WEBRTC MONITORING
        </div>
      </header>

      <section className="cs-dashboard-grid">
        <div className="cs-panel cs-call-panel">
          <div className="cs-panel-heading">
            <div>
              <span className="cs-section-kicker">COMMUNICATION</span>
              <h3>Live Browser Call</h3>
              <p>Connect securely with another ScamShield participant.</p>
            </div>
            <div className="cs-call-icon">☎</div>
          </div>

          <div className="cs-connection-banner">
            <span className={`call-status-dot ${isConnected ? "connected" : ""}`} />
            <div>
              <strong>{callStatus}</strong>
              <small>
                {remoteReady
                  ? "Remote audio stream received"
                  : "Waiting for remote audio stream"}
              </small>
            </div>
            <span className={`cs-connection-tag ${isConnected ? "is-connected" : ""}`}>
              {isConnected ? "CONNECTED" : "NOT CONNECTED"}
            </span>
          </div>

          <div className="cs-room-section">
            <label htmlFor="call-room-id">CALL ROOM ID</label>
            <input
              id="call-room-id"
              type="text"
              value={roomId}
              onChange={(event) => setRoomId(event.target.value)}
              placeholder="Enter room ID to join"
              disabled={isInCall}
            />
            <div className="cs-room-actions">
              <button
                type="button"
                className="cs-create-button"
                onClick={createRoom}
                disabled={isInCall}
              >
                <span>＋</span> Create New Room
              </button>
              <button
                type="button"
                className="cs-join-button"
                onClick={() => startCall(roomId)}
                disabled={isInCall || !roomId.trim()}
              >
                Join Room <span>→</span>
              </button>
            </div>
            <div className="cs-room-hint">
              Both participants must open ScamShield and allow microphone access.
            </div>
          </div>

          {error && <p className="call-error">{error}</p>}

          <audio
            ref={remoteAudioRef}
            autoPlay
            playsInline
            controls
            className="call-remote-audio"
          />

          <div className="cs-call-controls">
            <div className="cs-control-caption">
              <span className="cs-control-indicator" />
              CALL CONTROLS
            </div>
            <div className="cs-control-buttons">
              <button
                type="button"
                className="cs-mute-button"
                onClick={toggleMute}
                disabled={!isInCall}
              >
                <span>{isMuted ? "🔊" : "🎙"}</span>
                {isMuted ? "Unmute microphone" : "Mute microphone"}
              </button>
              <button
                type="button"
                className="cs-end-button"
                onClick={endCall}
                disabled={!isInCall}
              >
                <span>■</span> End call
              </button>
            </div>
          </div>
        </div>

        <div className="cs-panel cs-intelligence-panel">
          <div className="cs-panel-heading">
            <div>
              <span className="cs-section-kicker">AI SECURITY ENGINE</span>
              <h3>Live Call Intelligence</h3>
              <p>Transcript-based fraud risk assessment.</p>
            </div>
            <div className="cs-ai-icon">✳</div>
          </div>

          <div className="cs-risk-card">
            <div className="cs-risk-topline">
              <span>OVERALL RISK SCORE</span>
              <span className="cs-risk-live">
                <span className="cs-live-dot" /> LIVE ANALYSIS
              </span>
            </div>
            <div className="cs-risk-score-row">
              <div className="cs-risk-number">
                {liveRisk ? riskValue.toFixed(1) : "--"}
                <span>{liveRisk ? "%" : ""}</span>
              </div>
              <div className="cs-risk-classification">
                <small>CLASSIFICATION</small>
                <strong className={
                  liveRisk?.classification?.toLowerCase() === "fraud" ||
                  liveRisk?.classification?.toLowerCase() === "fraudulent"
                    ? "cs-risk-fraud"
                    : liveRisk?.classification?.toLowerCase() === "suspicious"
                      ? "cs-risk-suspicious"
                      : liveRisk
                        ? "cs-risk-safe"
                        : ""
                }>
                  {liveRisk?.classification || "Awaiting speech"}
                </strong>
              </div>
            </div>
            <div className="cs-risk-track">
              <div
                className="cs-risk-fill"
                style={{ width: `${liveRisk ? riskValue : 0}%` }}
              />
            </div>
            <div className="cs-risk-scale">
              <span>0 — Low</span>
              <span>30</span>
              <span>70</span>
              <span>100 — High</span>
            </div>
          </div>

          <div className="cs-threat-section">
            <div className="cs-subsection-heading">
              <h4>Threat intelligence</h4>
              <span>{riskSignals.length} SIGNALS</span>
            </div>
            {riskSignals.length > 0 ? (
              <div className="cs-threat-list">
                {riskSignals.map((signal, index) => (
                  <div className="cs-threat-item" key={index}>
                    <span className="cs-threat-symbol">!</span>
                    <span>{typeof signal === "string" ? signal : JSON.stringify(signal)}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="cs-empty-threat">
                <span>◇</span>
                <div>
                  <strong>No threat signals yet</strong>
                  <small>Detected risk indicators will appear here during analysis.</small>
                </div>
              </div>
            )}
          </div>

          <div className="cs-analysis-status">
            <span className="cs-status-check">✓</span>
            <span>{transcriptionStatus}</span>
          </div>
        </div>
      </section>

      <section className="cs-panel cs-transcript-panel">
        <div className="cs-transcript-header">
          <div>
            <span className="cs-section-kicker">CONVERSATION INTELLIGENCE</span>
            <h3>Live Transcript</h3>
            <p>Speaker-wise speech recognition and conversation feed.</p>
          </div>
          <span className="cs-transcript-count">
            {transcriptEntries.length} ENTRIES
          </span>
        </div>

        <div className="live-transcript cs-transcript-feed">
          {transcriptEntries.length === 0 ? (
            <div className="cs-transcript-empty">
              <span>◉</span>
              <strong>Listening for conversation</strong>
              <p>Transcript will appear here when participants speak.</p>
            </div>
          ) : (
            transcriptEntries.map((entry) => (
              <div className="transcript-entry cs-transcript-entry" key={entry.id}>
                <div className="cs-speaker-avatar">
                  {entry.speaker === "You" ? "Y" : "P"}
                </div>
                <div className="cs-transcript-message">
                  <strong>{entry.speaker}</strong>
                  <span>{entry.text}</span>
                </div>
                <small>{entry.time}</small>
              </div>
            ))
          )}
        </div>
      </section>

      <section className="cs-panel cs-system-panel">
        <div className="cs-system-heading">
          <div>
            <span className="cs-section-kicker">SYSTEM OVERVIEW</span>
            <h3>Security components</h3>
          </div>
          <span className="cs-system-label">INTEGRATION CHECKLIST</span>
        </div>

        <div className="cs-feature-grid">
          <div><span>✓</span> WebSocket signalling backend</div>
          <div><span>✓</span> Browser microphone access</div>
          <div><span>✓</span> WebRTC audio connection</div>
          <div><span>✓</span> Browser speech-to-text</div>
          <div><span>✓</span> Live transcript fraud scoring</div>
          <div><span>✓</span> Call transcript History integration</div>
        </div>

        <button
          type="button"
          className="cs-manual-button"
          onClick={onOpenManualCall}
        >
          Open Manual Call Analysis <span>→</span>
        </button>
      </section>

      <p className="cs-disclaimer">
        <span>ⓘ</span>
        Browser-to-browser audio prototype only. It cannot capture ordinary
        cellular phone calls. Microphone permission is requested only when
        you create or join a room.
      </p>
    </div>
  );
}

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
          onSelectChannel={setSelectedChannel}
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
