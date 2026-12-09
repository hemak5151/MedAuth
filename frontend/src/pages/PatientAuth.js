import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { authenticatePatient } from "../services/api";
import { useAuth } from "../services/AuthContext";

const METHODS = {
  aadhaar: {
    label: "Aadhaar Card",
    icon: "🪪",
    placeholder: "e.g., 9928-7873-4611",
    color: "#22d3ee",
    hint: "Enter 12-digit Aadhaar number",
  },
  smartcard: {
    label: "Medical Smart Card",
    icon: "💳",
    placeholder: "e.g., SMC-A67B85",
    color: "#10b981",
    hint: "Scan or enter Smart Card ID",
  },
  fingerprint: {
    label: "Fingerprint",
    icon: "👆",
    placeholder: "e.g., FP-001",
    color: "#a78bfa",
    hint: "Simulated biometric scan",
  },
};

// Correct sample values taken from backend/data/db.json
const DEMO_PATIENTS = {
  fingerprint: ["FP-001", "FP-002", "FP-003", "FP-004", "FP-005"],

  aadhaar: [
    "9928-7873-4611",
    "5803-6925-4150",
    "7216-5422-4598",
    "3266-9348-9085",
    "9317-2743-5889",
  ],

  smartcard: [
    "SMC-A67B85",
    "SMC-B18C15",
    "SMC-C97D51",
    "SMC-D21E16",
    "SMC-E91F74",
  ],
};

const PatientAuth = () => {
  const [method, setMethod] = useState("aadhaar");
  const [value, setValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [scanState, setScanState] = useState("idle");

  const { setPatientAuth } = useAuth();
  const navigate = useNavigate();

  const cfg = METHODS[method];

  const handleSubmit = async (e) => {
    e.preventDefault();

    const patientValue = value.trim();

    if (!patientValue) {
      setError("Please enter a valid patient identification value.");
      return;
    }

    if (loading) return;

    setError("");
    setLoading(true);

    try {
      console.log("Starting patient authentication:", {
        method,
        value: patientValue,
      });

      const data = await authenticatePatient(method, patientValue);

      console.log("Patient authentication response:", data);

      // Verify that the backend actually authenticated the patient.
      if (
        !data ||
        data.success !== true ||
        !data.accessToken ||
        !data.patientId
      ) {
        throw new Error(
          data?.message || "Patient authentication was unsuccessful.",
        );
      }

      // Store the patient authentication details in AuthContext.
      setPatientAuth(
        data.patientId,
        data.accessToken,
        data.confidenceScore,
        method,
        data.emrCase,
      );

      // Navigate only after the patient token has been received.
      navigate(`/patient/${encodeURIComponent(data.patientId)}`);
    } catch (err) {
      console.error("Patient authentication failed:", err);
      console.error("Backend response:", err.response?.data);

      const message =
        err.response?.data?.message ||
        err.message ||
        "Unable to authenticate patient. Please try again.";

      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleFPScan = () => {
    setScanState("scanning");

    setTimeout(() => {
      setScanState("done");
    }, 2200);
  };

  const selectMethod = (key) => {
    setMethod(key);
    setValue("");
    setError("");
    setScanState("idle");
  };

  const selectDemoValue = (demoValue) => {
    setValue(demoValue);
    setError("");
  };

  return (
    <div style={S.page}>
      <div className="container">
        <div style={S.topBar} className="animate-fade-up">
          <button style={S.back} onClick={() => navigate("/dashboard")}>
            ← Dashboard
          </button>

          <div style={S.emergBanner}>
            <span style={S.pulseDot} />
            EMERGENCY PATIENT IDENTIFICATION · ENCRYPTED
          </div>
        </div>

        <div style={S.grid}>
          {/* Authentication Method Selector */}

          <div style={S.methodPanel} className="animate-fade-up">
            <h2 style={S.panelTitle}>Authentication Method</h2>

            <p style={S.panelSub}>Select available identification type</p>

            <div style={S.methodList}>
              {Object.entries(METHODS).map(([key, m]) => (
                <button
                  key={key}
                  type="button"
                  style={{
                    ...S.methodBtn,
                    ...(method === key
                      ? {
                          borderColor: m.color,
                          background: `${m.color}10`,
                        }
                      : {}),
                  }}
                  onClick={() => selectMethod(key)}
                >
                  <span style={S.mIcon}>{m.icon}</span>

                  <div style={S.mInfo}>
                    <div
                      style={{
                        ...S.mLabel,
                        color: method === key ? m.color : "#e8edf8",
                      }}
                    >
                      {m.label}
                    </div>

                    <div style={S.mHint}>{m.hint}</div>
                  </div>

                  {method === key && (
                    <div
                      style={{
                        ...S.activeDot,
                        background: m.color,
                      }}
                    />
                  )}
                </button>
              ))}
            </div>

            {/* EMR Case Legend */}

            <div style={S.caseLegend}>
              <div style={S.legendTitle}>EMR Resolution Cases</div>

              {[
                {
                  num: 0,
                  label: "No EMR anywhere → Create new",
                  color: "#f59e0b",
                },
                {
                  num: 1,
                  label: "Local EMR only → Retrieve",
                  color: "#10b981",
                },
                {
                  num: 2,
                  label: "Other hospitals only → Collect",
                  color: "#22d3ee",
                },
                {
                  num: 3,
                  label: "Local + other hospitals → Merge",
                  color: "#a78bfa",
                },
              ].map((c) => (
                <div key={c.num} style={S.legendRow}>
                  <span
                    style={{
                      ...S.legendDot,
                      background: c.color,
                    }}
                  />

                  <span style={S.legendText}>
                    <strong style={{ color: c.color }}>Case {c.num}:</strong>{" "}
                    {c.label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Patient Authentication Form */}

          <div style={S.formPanel} className="animate-fade-up">
            <div
              style={{
                ...S.formHdr,
                borderColor: `${cfg.color}25`,
                background: `${cfg.color}07`,
              }}
            >
              <span style={S.fIcon}>{cfg.icon}</span>

              <div>
                <div
                  style={{
                    ...S.fTitle,
                    color: cfg.color,
                  }}
                >
                  {cfg.label}
                </div>

                <div style={S.fSub}>{cfg.hint}</div>
              </div>
            </div>

            {error && (
              <div
                className="alert alert-error animate-fade-in"
                style={{ marginBottom: "14px" }}
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} style={S.form}>
              {method === "fingerprint" ? (
                <div style={S.fpSection}>
                  <div
                    style={{
                      ...S.fpBox,
                      borderColor:
                        scanState === "done"
                          ? "#10b981"
                          : scanState === "scanning"
                            ? "#a78bfa"
                            : "#2a3a5c",
                    }}
                    onClick={scanState === "idle" ? handleFPScan : undefined}
                  >
                    {scanState === "scanning" && <div style={S.scanLine} />}

                    <div style={S.fpIcon}>
                      {scanState === "done"
                        ? "✅"
                        : scanState === "scanning"
                          ? "🔍"
                          : "👆"}
                    </div>

                    <div style={S.fpStatus}>
                      {scanState === "idle" && "Click to simulate scan"}

                      {scanState === "scanning" && "Scanning fingerprint..."}

                      {scanState === "done" && "Scan complete — enter ID below"}
                    </div>
                  </div>

                  <div className="input-group">
                    <label className="input-label">Fingerprint ID</label>

                    <input
                      className="input-field"
                      type="text"
                      placeholder={cfg.placeholder}
                      value={value}
                      onChange={(e) => setValue(e.target.value)}
                      required
                    />
                  </div>
                </div>
              ) : (
                <div className="input-group">
                  <label className="input-label">{cfg.label} Number</label>

                  <input
                    className="input-field"
                    type="text"
                    placeholder={cfg.placeholder}
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    required
                    style={{ fontSize: "1rem" }}
                  />
                </div>
              )}

              <button
                type="submit"
                className="btn btn-full btn-lg"
                disabled={loading || !value.trim()}
                style={{
                  marginTop: "6px",
                  background: cfg.color,
                  color: "#fff",
                  boxShadow: `0 0 20px ${cfg.color}35`,
                  border: "none",
                  opacity: loading || !value.trim() ? 0.45 : 1,
                  cursor: loading || !value.trim() ? "not-allowed" : "pointer",
                }}
              >
                {loading ? (
                  <>
                    <span className="spinner" />
                    Verifying &amp; Resolving EMR...
                  </>
                ) : (
                  <>Authenticate Patient →</>
                )}
              </button>
            </form>

            {/* Correct Demo Patient Values */}

            <div style={S.demoSection}>
              <div style={S.demoLabel}>Sample values from dataset</div>

              <div style={S.demoGrid}>
                {DEMO_PATIENTS[method].map((demoValue) => (
                  <button
                    key={demoValue}
                    type="button"
                    className="mono"
                    style={S.demoChip}
                    onClick={() => selectDemoValue(demoValue)}
                  >
                    {demoValue}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const S = {
  page: {
    padding: "28px 0 64px",
    minHeight: "calc(100vh - 58px)",
  },

  topBar: {
    marginBottom: "24px",
    display: "flex",
    flexDirection: "column",
    gap: "10px",
  },

  back: {
    background: "none",
    border: "none",
    color: "#8a9bbf",
    cursor: "pointer",
    fontFamily: "'Syne',sans-serif",
    fontWeight: 700,
    fontSize: "0.78rem",
    padding: 0,
    alignSelf: "flex-start",
  },

  emergBanner: {
    display: "inline-flex",
    alignItems: "center",
    gap: "8px",
    background: "rgba(192,57,43,0.08)",
    border: "1px solid rgba(231,76,60,0.2)",
    borderRadius: "8px",
    padding: "9px 16px",
    fontSize: "0.7rem",
    fontWeight: 800,
    letterSpacing: "0.08em",
    color: "#e74c3c",
  },

  pulseDot: {
    width: "7px",
    height: "7px",
    borderRadius: "50%",
    background: "#e74c3c",
    display: "inline-block",
    animation: "pulse-red 1.2s infinite",
    flexShrink: 0,
  },

  grid: {
    display: "grid",
    gridTemplateColumns: "1fr 1.5fr",
    gap: "20px",
    alignItems: "start",
  },

  methodPanel: {
    background: "rgba(15,21,38,0.8)",
    border: "1px solid #1e2a45",
    borderRadius: "12px",
    padding: "22px",
  },

  panelTitle: {
    fontSize: "0.95rem",
    fontWeight: 800,
    color: "#e8edf8",
    marginBottom: "4px",
  },

  panelSub: {
    fontSize: "0.78rem",
    color: "#8a9bbf",
    marginBottom: "18px",
  },

  methodList: {
    display: "flex",
    flexDirection: "column",
    gap: "8px",
    marginBottom: "20px",
  },

  methodBtn: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    padding: "13px",
    background: "rgba(22,29,50,0.6)",
    border: "1px solid #2a3a5c",
    borderRadius: "10px",
    cursor: "pointer",
    textAlign: "left",
    position: "relative",
    transition: "all 0.2s",
  },

  mIcon: {
    fontSize: "1.3rem",
    flexShrink: 0,
  },

  mInfo: {
    flex: 1,
    minWidth: 0,
  },

  mLabel: {
    fontSize: "0.82rem",
    fontWeight: 700,
    marginBottom: "2px",
  },

  mHint: {
    fontSize: "0.68rem",
    color: "#4a5a7a",
    lineHeight: 1.4,
  },

  activeDot: {
    width: "8px",
    height: "8px",
    borderRadius: "50%",
    flexShrink: 0,
  },

  caseLegend: {
    background: "rgba(22,29,50,0.5)",
    border: "1px solid #1e2a45",
    borderRadius: "10px",
    padding: "14px",
  },

  legendTitle: {
    fontSize: "0.65rem",
    fontWeight: 800,
    letterSpacing: "0.08em",
    color: "#4a5a7a",
    textTransform: "uppercase",
    marginBottom: "10px",
  },

  legendRow: {
    display: "flex",
    alignItems: "flex-start",
    gap: "8px",
    marginBottom: "7px",
  },

  legendDot: {
    width: "7px",
    height: "7px",
    borderRadius: "50%",
    flexShrink: 0,
    marginTop: "4px",
  },

  legendText: {
    fontSize: "0.72rem",
    color: "#8a9bbf",
    lineHeight: 1.4,
  },

  formPanel: {
    background: "rgba(15,21,38,0.8)",
    border: "1px solid #1e2a45",
    borderRadius: "12px",
    padding: "22px",
  },

  formHdr: {
    display: "flex",
    alignItems: "center",
    gap: "14px",
    padding: "13px",
    borderRadius: "10px",
    border: "1px solid",
    marginBottom: "18px",
  },

  fIcon: {
    fontSize: "1.8rem",
    flexShrink: 0,
  },

  fTitle: {
    fontSize: "0.95rem",
    fontWeight: 800,
    marginBottom: "2px",
  },

  fSub: {
    fontSize: "0.73rem",
    color: "#8a9bbf",
  },

  form: {
    display: "flex",
    flexDirection: "column",
    gap: "14px",
  },

  fpSection: {
    display: "flex",
    flexDirection: "column",
    gap: "14px",
  },

  fpBox: {
    height: "130px",
    border: "2px solid",
    borderRadius: "12px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px",
    cursor: "pointer",
    position: "relative",
    overflow: "hidden",
    background: "rgba(22,29,50,0.5)",
    transition: "all 0.3s",
  },

  scanLine: {
    position: "absolute",
    left: 0,
    right: 0,
    height: "2px",
    background: "rgba(167,139,250,0.6)",
    animation: "scan-line 1.5s linear infinite",
    boxShadow: "0 0 8px rgba(167,139,250,0.4)",
  },

  fpIcon: {
    fontSize: "1.8rem",
  },

  fpStatus: {
    fontSize: "0.72rem",
    color: "#8a9bbf",
    fontWeight: 600,
  },

  demoSection: {
    marginTop: "18px",
    paddingTop: "14px",
    borderTop: "1px solid #1e2a45",
  },

  demoLabel: {
    fontSize: "0.62rem",
    fontWeight: 700,
    letterSpacing: "0.08em",
    color: "#4a5a7a",
    textTransform: "uppercase",
    marginBottom: "8px",
  },

  demoGrid: {
    display: "flex",
    gap: "6px",
    flexWrap: "wrap",
  },

  demoChip: {
    background: "rgba(22,29,50,0.8)",
    border: "1px solid #2a3a5c",
    borderRadius: "6px",
    padding: "4px 10px",
    cursor: "pointer",
    fontSize: "0.72rem",
    color: "#8a9bbf",
    fontFamily: "'JetBrains Mono',monospace",
  },
};

export default PatientAuth;
