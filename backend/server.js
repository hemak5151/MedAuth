const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

const authRoutes = require("./routes/auth");
const patientRoutes = require("./routes/patients");
const logRoutes = require("./routes/logs");
const { initChain } = require("./services/blockchain");

const app = express();
const PORT = process.env.PORT || 5000;

// Initialize blockchain on startup
initChain();

// Security middleware
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  }),
);

// CORS configuration
const allowedOrigins = ["http://localhost:3000", "http://localhost:3001"];

app.use(
  cors({
    origin: function (origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true,
  }),
);

// Request body parsing
app.use(express.json({ limit: "2mb" }));

// Rate limiter for authentication routes
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: {
    success: false,
    message: "Too many requests. Try again later.",
  },
});

// API routes
app.use("/api/auth", limiter, authRoutes);
app.use("/api/patients", patientRoutes);
app.use("/api/logs", logRoutes);

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    version: "3.0",
    features: [
      "AES-256-CBC per-record",
      "Field-level encryption",
      "SHA-256 PIN hashing",
      "TOTP 2FA",
      "Blockchain audit trail",
    ],
    timestamp: new Date().toISOString(),
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Not found",
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error("Server error:", err);

  res.status(500).json({
    success: false,
    message: "Server error",
  });
});

// Start server
app.listen(PORT, () => {
  console.log("\n🏥 MedAuth v3 — Medical Emergency Auth System");
  console.log(`✅ Running on http://localhost:${PORT}`);
  console.log("🔐 AES-256-CBC per-record field-level encryption");
  console.log("🔑 SHA-256 PIN hashing + TOTP 2FA");
  console.log("⛓️ Blockchain audit trail initialized");
  console.log(`📋 Health: http://localhost:${PORT}/api/health\n`);
});
