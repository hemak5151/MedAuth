import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { getOTP, doctorLogin } from "../services/api";
import { useAuth } from "../services/AuthContext";

// All 20 doctors from backend/data/db.json
const DEMO_DOCTORS = [
  {
    name: "Dr. Reginald Tyler",
    license: "KMC-2010-2929",
    pin: "1000",
    spec: "Psychiatry",
  },
  {
    name: "Dr. Tina Harris",
    license: "KMC-2011-5264",
    pin: "1001",
    spec: "Internal Medicine",
  },
  {
    name: "Dr. Nicholas Sheppard",
    license: "KMC-2012-8311",
    pin: "1002",
    spec: "Psychiatry",
  },
  {
    name: "Dr. Kyle Morrison",
    license: "KMC-2013-5678",
    pin: "1003",
    spec: "Neurology",
  },
  {
    name: "Dr. Anna Glover",
    license: "KMC-2014-9047",
    pin: "1004",
    spec: "Dermatology",
  },
  {
    name: "Dr. Ryan Welch",
    license: "KMC-2015-3009",
    pin: "1005",
    spec: "Cardiology",
  },
  {
    name: "Dr. Gabrielle Bishop",
    license: "KMC-2016-2213",
    pin: "1006",
    spec: "Dermatology",
  },
  {
    name: "Dr. Adam Roman",
    license: "KMC-2017-3828",
    pin: "1007",
    spec: "Pediatrics",
  },
  {
    name: "Dr. Tammy Davis",
    license: "KMC-2018-8292",
    pin: "1008",
    spec: "General Practice",
  },
  {
    name: "Dr. Cynthia Nunez",
    license: "KMC-2019-6236",
    pin: "1009",
    spec: "General Practice",
  },
  {
    name: "Dr. Jason Moore",
    license: "KMC-2020-6692",
    pin: "1010",
    spec: "General Practice",
  },
  {
    name: "Dr. Ricky Arias",
    license: "KMC-2021-2063",
    pin: "1011",
    spec: "Neurology",
  },
  {
    name: "Dr. Erik Johnson",
    license: "KMC-2022-9882",
    pin: "1012",
    spec: "General Practice",
  },
  {
    name: "Dr. Faith Cruz",
    license: "KMC-2023-5914",
    pin: "1013",
    spec: "Dermatology",
  },
  {
    name: "Dr. Michael Davis",
    license: "KMC-2024-3580",
    pin: "1014",
    spec: "Internal Medicine",
  },
  {
    name: "Dr. Jessica Duran",
    license: "KMC-2025-3852",
    pin: "1015",
    spec: "Orthopedics",
  },
  {
    name: "Dr. Alyssa White",
    license: "KMC-2026-6922",
    pin: "1016",
    spec: "General Practice",
  },
  {
    name: "Dr. Matthew Smith",
    license: "KMC-2027-4673",
    pin: "1017",
    spec: "Cardiology",
  },
  {
    name: "Dr. Henry Hernandez",
    license: "KMC-2028-4292",
    pin: "1018",
    spec: "Orthopedics",
  },
  {
    name: "Dr. Kristin Carpenter",
    license: "KMC-2029-3275",
    pin: "1019",
    spec: "Orthopedics",
  },
];

const DoctorLogin = () => {
  const [step, setStep] = useState(1);
  const [license, setLicense] = useState("");
  const [pin, setPin] = useState("");
  const [otp, setOtp] = useState("");
  const [demoOtp, setDemoOtp] = useState("");
  const [otpInfo, setOtpInfo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const { loginDoctor } = useAuth();
  const navigate = useNavigate();

  const handleGetOTP = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const data = await getOTP(license.trim());

      if (data.success) {
        setDemoOtp(data.otp || "");
        setOtpInfo(data);
        setOtp(data.otp || "");
        setStep(2);
      } else {
        setError(data.message || "Could not generate OTP.");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to generate OTP.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const data = await doctorLogin(license.trim(), pin.trim(), otp.trim());

      if (data.success) {
        loginDoctor(data.doctor, data.token, data.security);
        navigate("/dashboard");
      } else {
        setError(data.message || "Authentication failed.");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Authentication failed.");
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (doctor) => {
    setLicense(doctor.license);
    setPin(doctor.pin);
    setOtp("");
    setDemoOtp("");
    setOtpInfo(null);
    setStep(1);
    setError("");
  };

  return (
    <div style={S.page}>
      <div style={S.gridBg} className="grid-bg" />
      <div style={S.orb1} />
      <div style={S.orb2} />

      <div style={S.wrapper}>
        {/* Header */}
        <div style={S.header} className="animate-fade-up">
          <div style={S.emergBadge}>
            <span style={S.pulseDot} />
            MEDAUTH v3 — MAXIMUM SECURITY
          </div>

          <h1 style={S.title}>
            Doctor
            <br />
            <span style={S.accent}>Authentication</span>
          </h1>

          <p style={S.sub}>
            PIN hashed · 2FA OTP · AES-256 per-record · Blockchain audit
          </p>
        </div>

        {/* Security badges */}
        <div style={S.secRow} className="animate-fade-up">
          {[
            { icon: "🔐", label: "SHA-256 PIN hash" },
            { icon: "📱", label: "TOTP 2FA" },
            { icon: "🔒", label: "AES-256 field-level" },
            { icon: "⛓️", label: "Blockchain trail" },
          ].map((b) => (
            <div key={b.label} style={S.secBadge}>
              <span>{b.icon}</span>
              <span style={S.secBadgeLabel}>{b.label}</span>
            </div>
          ))}
        </div>

        {/* Step indicator */}
        <div style={S.stepRow} className="animate-fade-up">
          {["Credentials", "2FA Verification"].map((label, i) => (
            <div key={label} style={S.stepItem}>
              <div
                style={{
                  ...S.stepCircle,
                  background:
                    step > i
                      ? "#10b981"
                      : step === i + 1
                        ? "#22d3ee"
                        : "#1e2a45",
                  color: step >= i + 1 ? "#fff" : "#4a5a7a",
                }}
              >
                {step > i ? "✓" : i + 1}
              </div>

              <span
                style={{
                  ...S.stepLabel,
                  color: step === i + 1 ? "#e8edf8" : "#4a5a7a",
                }}
              >
                {label}
              </span>

              {i === 0 && (
                <div
                  style={{
                    ...S.stepLine,
                    background: step > 1 ? "#10b981" : "#1e2a45",
                  }}
                />
              )}
            </div>
          ))}
        </div>

        {/* Login card */}
        <div style={S.card} className="animate-fade-up">
          {error && (
            <div
              className="alert alert-error animate-fade-in"
              style={{ marginBottom: "14px" }}
            >
              {error}
            </div>
          )}

          {/* Step 1: Credentials */}
          {step === 1 && (
            <form onSubmit={handleGetOTP} style={S.form}>
              <div style={S.formTitle}>Enter your credentials</div>

              <div className="input-group">
                <label className="input-label">Medical License Number</label>

                <input
                  className="input-field"
                  type="text"
                  placeholder="e.g., KMC-2010-2929"
                  value={license}
                  onChange={(e) => setLicense(e.target.value)}
                  required
                  autoComplete="off"
                />
              </div>

              <div className="input-group">
                <label className="input-label">Security PIN</label>

                <input
                  className="input-field"
                  type="password"
                  placeholder="4-digit PIN"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  maxLength={8}
                  required
                />
              </div>

              <div style={S.pinNote}>
                🔒 PIN is verified against SHA-256 hash.
              </div>

              <button
                type="submit"
                className="btn btn-primary btn-full btn-lg"
                disabled={loading || !license.trim() || !pin.trim()}
              >
                {loading ? (
                  <>
                    <span className="spinner" />
                    Verifying PIN...
                  </>
                ) : (
                  <>Next — Get OTP →</>
                )}
              </button>
            </form>
          )}

          {/* Step 2: OTP */}
          {step === 2 && (
            <form onSubmit={handleLogin} style={S.form}>
              <div style={S.formTitle}>Two-Factor Verification</div>

              <div style={S.otpInfoBox}>
                <div style={S.otpInfoTitle}>
                  OTP Generated for {otpInfo?.doctorName}
                </div>

                <div style={S.otpInfoSub}>Expires in 30 seconds (TOTP)</div>

                {demoOtp && (
                  <div style={S.otpDemoBox}>
                    <span style={S.otpDemoLabel}>Demo OTP:</span>

                    <span style={S.otpDemoCode} className="mono">
                      {demoOtp}
                    </span>

                    <button
                      type="button"
                      style={S.otpFillBtn}
                      onClick={() => setOtp(demoOtp)}
                    >
                      Use this OTP
                    </button>
                  </div>
                )}
              </div>

              <div className="input-group">
                <label className="input-label">Enter 6-Digit OTP</label>

                <input
                  className="input-field"
                  type="text"
                  placeholder="000000"
                  value={otp}
                  onChange={(e) =>
                    setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  maxLength={6}
                  required
                  autoFocus
                  style={{
                    fontSize: "1.4rem",
                    letterSpacing: "0.3em",
                    textAlign: "center",
                  }}
                />
              </div>

              <div style={S.otpNote}>
                🔐 OTP verification is performed by the backend.
              </div>

              <button
                type="submit"
                className="btn btn-emergency btn-full btn-lg"
                disabled={loading || otp.length !== 6}
              >
                {loading ? (
                  <>
                    <span className="spinner" />
                    Authenticating...
                  </>
                ) : (
                  <>🔐 Access Emergency System</>
                )}
              </button>

              <button
                type="button"
                style={S.backBtn}
                onClick={() => {
                  setStep(1);
                  setError("");
                  setOtp("");
                  setDemoOtp("");
                  setOtpInfo(null);
                }}
              >
                ← Back to credentials
              </button>
            </form>
          )}

          {/* Demo credentials */}
          <div style={S.demo}>
            <div style={S.demoLabel}>Demo Doctor Credentials</div>

            <div style={S.demoGrid}>
              {DEMO_DOCTORS.map((d) => (
                <button
                  key={d.license}
                  type="button"
                  style={S.demoBtn}
                  onClick={() => fillDemo(d)}
                >
                  <span style={S.demoBtnName}>{d.name}</span>

                  <span style={S.demoBtnInfo} className="mono">
                    {d.license} · PIN: {d.pin}
                  </span>

                  <span style={S.demoBtnSpec}>{d.spec}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <p style={S.footer} className="mono">
          All sessions blockchain-logged · Unauthorized access prohibited
        </p>
      </div>
    </div>
  );
};

const S = {
  page: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    overflow: "hidden",
    padding: "24px",
  },
  gridBg: {
    position: "absolute",
    inset: 0,
    opacity: 0.2,
    pointerEvents: "none",
  },
  orb1: {
    position: "absolute",
    top: "-10%",
    right: "-5%",
    width: "500px",
    height: "500px",
    borderRadius: "50%",
    background:
      "radial-gradient(circle,rgba(192,57,43,0.1) 0%,transparent 70%)",
    pointerEvents: "none",
  },
  orb2: {
    position: "absolute",
    bottom: "-15%",
    left: "-5%",
    width: "400px",
    height: "400px",
    borderRadius: "50%",
    background:
      "radial-gradient(circle,rgba(8,145,178,0.08) 0%,transparent 70%)",
    pointerEvents: "none",
  },
  wrapper: {
    width: "100%",
    maxWidth: "500px",
    position: "relative",
    zIndex: 1,
    display: "flex",
    flexDirection: "column",
    gap: "18px",
  },
  header: {
    textAlign: "center",
  },
  emergBadge: {
    display: "inline-flex",
    alignItems: "center",
    gap: "8px",
    background: "rgba(192,57,43,0.1)",
    border: "1px solid rgba(231,76,60,0.25)",
    borderRadius: "99px",
    padding: "4px 14px",
    fontSize: "0.6rem",
    fontWeight: 800,
    letterSpacing: "0.1em",
    color: "#e74c3c",
    marginBottom: "12px",
  },
  pulseDot: {
    width: "6px",
    height: "6px",
    borderRadius: "50%",
    background: "#e74c3c",
    display: "inline-block",
    animation: "pulse-red 1.2s infinite",
  },
  title: {
    fontSize: "2.4rem",
    fontWeight: 800,
    lineHeight: 1.1,
    color: "#e8edf8",
    letterSpacing: "-0.03em",
    marginBottom: "10px",
  },
  accent: {
    color: "#22d3ee",
  },
  sub: {
    color: "#8a9bbf",
    fontSize: "0.82rem",
  },
  secRow: {
    display: "grid",
    gridTemplateColumns: "repeat(4,1fr)",
    gap: "8px",
  },
  secBadge: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "5px",
    background: "rgba(16,185,129,0.06)",
    border: "1px solid rgba(16,185,129,0.15)",
    borderRadius: "10px",
    padding: "10px 6px",
  },
  secBadgeLabel: {
    fontSize: "0.6rem",
    fontWeight: 700,
    color: "#10b981",
    textAlign: "center",
    letterSpacing: "0.04em",
  },
  stepRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "0",
  },
  stepItem: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    position: "relative",
  },
  stepCircle: {
    width: "28px",
    height: "28px",
    borderRadius: "50%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "0.78rem",
    fontWeight: 800,
    transition: "all 0.3s",
    flexShrink: 0,
  },
  stepLabel: {
    fontSize: "0.78rem",
    fontWeight: 600,
    transition: "color 0.3s",
  },
  stepLine: {
    width: "60px",
    height: "2px",
    borderRadius: "1px",
    margin: "0 8px",
    transition: "background 0.3s",
  },
  card: {
    background: "rgba(15,21,38,0.92)",
    border: "1px solid #1e2a45",
    borderRadius: "16px",
    padding: "24px",
    backdropFilter: "blur(8px)",
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "14px",
  },
  formTitle: {
    fontSize: "0.9rem",
    fontWeight: 700,
    color: "#e8edf8",
    marginBottom: "4px",
  },
  pinNote: {
    fontSize: "0.68rem",
    color: "#4a5a7a",
    background: "rgba(16,185,129,0.05)",
    border: "1px solid rgba(16,185,129,0.12)",
    borderRadius: "6px",
    padding: "8px 10px",
  },
  otpInfoBox: {
    background: "rgba(34,211,238,0.05)",
    border: "1px solid rgba(34,211,238,0.2)",
    borderRadius: "10px",
    padding: "14px",
  },
  otpInfoTitle: {
    fontSize: "0.85rem",
    fontWeight: 700,
    color: "#e8edf8",
    marginBottom: "4px",
  },
  otpInfoSub: {
    fontSize: "0.7rem",
    color: "#8a9bbf",
    marginBottom: "10px",
  },
  otpDemoBox: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    background: "rgba(22,29,50,0.8)",
    borderRadius: "8px",
    padding: "10px",
    flexWrap: "wrap",
  },
  otpDemoLabel: {
    fontSize: "0.68rem",
    color: "#4a5a7a",
  },
  otpDemoCode: {
    fontSize: "1.2rem",
    color: "#22d3ee",
    fontWeight: 800,
    letterSpacing: "0.2em",
    flex: 1,
  },
  otpFillBtn: {
    background: "rgba(34,211,238,0.15)",
    border: "1px solid rgba(34,211,238,0.3)",
    borderRadius: "6px",
    color: "#22d3ee",
    padding: "4px 10px",
    cursor: "pointer",
    fontFamily: "'Syne',sans-serif",
    fontWeight: 700,
    fontSize: "0.7rem",
  },
  otpNote: {
    fontSize: "0.68rem",
    color: "#4a5a7a",
    background: "rgba(167,139,250,0.05)",
    border: "1px solid rgba(167,139,250,0.12)",
    borderRadius: "6px",
    padding: "8px 10px",
  },
  backBtn: {
    background: "none",
    border: "none",
    color: "#8a9bbf",
    cursor: "pointer",
    fontFamily: "'Syne',sans-serif",
    fontWeight: 600,
    fontSize: "0.78rem",
    marginTop: "-4px",
  },
  demo: {
    marginTop: "18px",
    paddingTop: "16px",
    borderTop: "1px solid #1e2a45",
  },
  demoLabel: {
    fontSize: "0.62rem",
    fontWeight: 700,
    letterSpacing: "0.08em",
    color: "#4a5a7a",
    textTransform: "uppercase",
    marginBottom: "10px",
  },
  demoGrid: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "7px",
    maxHeight: "360px",
    overflowY: "auto",
  },
  demoBtn: {
    background: "rgba(22,29,50,0.8)",
    border: "1px solid #2a3a5c",
    borderRadius: "8px",
    padding: "9px 11px",
    cursor: "pointer",
    textAlign: "left",
    display: "flex",
    flexDirection: "column",
    gap: "2px",
  },
  demoBtnName: {
    fontSize: "0.72rem",
    fontWeight: 700,
    color: "#e8edf8",
  },
  demoBtnInfo: {
    fontSize: "0.6rem",
    color: "#4a5a7a",
  },
  demoBtnSpec: {
    fontSize: "0.6rem",
    color: "#22d3ee",
  },
  footer: {
    textAlign: "center",
    fontSize: "0.65rem",
    color: "#4a5a7a",
  },
};

export default DoctorLogin;
