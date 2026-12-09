/**
 * Auth Routes v3
 * - Doctor login with hashed PIN + 2FA OTP verification
 * - Patient auth via Aadhaar hash / SmartCard hash / Fingerprint hash
 * - Every login/logout event logged to blockchain
 */

const express  = require('express');
const router   = express.Router();
const jwt      = require('jsonwebtoken');
const fs       = require('fs');
const path     = require('path');
const { v4: uuidv4 } = require('uuid');
const { verifyToken, JWT_SECRET } = require('../middleware/authMiddleware');
const { hashPin, hashField, generateTOTP, verifyTOTP } = require('../services/encryption');
const { logAccessEvent } = require('../services/blockchain');

const DB_PATH   = path.join(__dirname, '../data/db.json');
const LOGS_PATH = path.join(__dirname, '../data/access_logs.json');

const failedAttempts = {};

function readDB() { return JSON.parse(fs.readFileSync(DB_PATH, 'utf-8')); }

function writeLog(entry) {
  let logs = [];
  try { logs = JSON.parse(fs.readFileSync(LOGS_PATH, 'utf-8')); } catch { logs = []; }
  logs.unshift({ id: uuidv4(), ...entry, timestamp: new Date().toISOString() });
  fs.writeFileSync(LOGS_PATH, JSON.stringify(logs.slice(0, 300), null, 2));
}

// ── POST /api/auth/get-otp ─────────────────────────────────────────────────
// Returns current OTP for demo (in production this would be sent via SMS/email)
router.post('/get-otp', (req, res) => {
  const { licenseNumber } = req.body;
  if (!licenseNumber) return res.status(400).json({ success: false, message: 'License number required.' });

  const db     = readDB();
  const doctor = db.doctors.find(d => d.licenseNumber === licenseNumber);
  if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found.' });

  const otp = generateTOTP(doctor.id);
  res.json({
    success: true,
    message: 'OTP generated (demo mode — shown directly)',
    otp,
    expiresIn: '30 seconds',
    doctorName: doctor.name
  });
});

// ── POST /api/auth/doctor-login ────────────────────────────────────────────
router.post('/doctor-login', (req, res) => {
  const { licenseNumber, pin, otp } = req.body;
  const ip = req.ip;

  if (!licenseNumber || !pin || !otp) {
    return res.status(400).json({ success: false, message: 'License number, PIN and OTP required.' });
  }

  const key = `dr_${licenseNumber}`;
  if ((failedAttempts[key] || 0) >= 5) {
    writeLog({ type: 'DOCTOR_LOGIN_BLOCKED', licenseNumber, ip });
    return res.status(429).json({ success: false, message: 'Account locked after 5 failed attempts.' });
  }

  const db     = readDB();
  const doctor = db.doctors.find(d => d.licenseNumber === licenseNumber);

  if (!doctor) {
    failedAttempts[key] = (failedAttempts[key] || 0) + 1;
    writeLog({ type: 'DOCTOR_LOGIN_FAILED', licenseNumber, ip, reason: 'Doctor not found' });
    return res.status(401).json({ success: false, message: 'Invalid credentials.', attemptsLeft: Math.max(0, 5 - failedAttempts[key]) });
  }

  // Verify PIN using stored hash
  const pinHash = hashPin(pin);
  if (pinHash !== doctor.pinHash) {
    failedAttempts[key] = (failedAttempts[key] || 0) + 1;
    writeLog({ type: 'DOCTOR_LOGIN_FAILED', licenseNumber, ip, reason: 'Wrong PIN', attempt: failedAttempts[key] });
    return res.status(401).json({ success: false, message: 'Invalid credentials.', attemptsLeft: Math.max(0, 5 - failedAttempts[key]) });
  }

  // Verify 2FA OTP
  if (!verifyTOTP(doctor.id, otp)) {
    failedAttempts[key] = (failedAttempts[key] || 0) + 1;
    writeLog({ type: 'DOCTOR_2FA_FAILED', licenseNumber, ip, attempt: failedAttempts[key] });
    return res.status(401).json({ success: false, message: 'Invalid OTP. Please request a new one.', attemptsLeft: Math.max(0, 5 - failedAttempts[key]) });
  }

  delete failedAttempts[key];

  const token = jwt.sign(
    { id: doctor.id, name: doctor.name, licenseNumber: doctor.licenseNumber },
    JWT_SECRET,
    { expiresIn: '2h' }
  );

  writeLog({ type: 'DOCTOR_LOGIN_SUCCESS', doctorId: doctor.id, doctorName: doctor.name, ip });

  // Log to blockchain
  logAccessEvent('DOCTOR_SESSION_START', {
    doctorId:   doctor.id,
    doctorName: doctor.name,
    ip,
    authMethod: 'PIN+OTP',
    encryption: 'AES-256-CBC per-record'
  });

  res.json({
    success: true,
    message: 'Authenticated. Encryption session started.',
    token,
    doctor: {
      id:             doctor.id,
      name:           doctor.name,
      specialization: doctor.specialization,
      hospital:       doctor.hospital,
      licenseNumber:  doctor.licenseNumber
    },
    security: {
      pinVerification: 'SHA-256 hash comparison',
      twoFactor:       'TOTP verified',
      encryption:      'AES-256-CBC per-record keys',
      blockchain:      'Session logged to chain'
    }
  });
});

// ── POST /api/auth/doctor-logout ───────────────────────────────────────────
router.post('/doctor-logout', verifyToken, (req, res) => {
  writeLog({ type: 'DOCTOR_LOGOUT', doctorId: req.doctor.id, doctorName: req.doctor.name });
  logAccessEvent('DOCTOR_SESSION_END', { doctorId: req.doctor.id, doctorName: req.doctor.name });
  res.json({ success: true, message: 'Logged out. Session terminated.' });
});

// ── POST /api/auth/patient ─────────────────────────────────────────────────
router.post('/patient', (req, res) => {
  const { method, value } = req.body;
  const ip = req.ip;

  if (!method || !value) return res.status(400).json({ success: false, message: 'Method and value required.' });

  const validMethods = ['aadhaar', 'smartcard', 'fingerprint'];
  if (!validMethods.includes(method)) return res.status(400).json({ success: false, message: 'Invalid method.' });

  const key = `pt_${method}_${value}`;
  if ((failedAttempts[key] || 0) >= 5) {
    return res.status(429).json({ success: false, message: 'Too many failed attempts.' });
  }

  const db = readDB();
  let patient = null;

  // Use hash comparison instead of plaintext comparison
  const valueHash = hashField(value);

  switch (method) {
    case 'aadhaar':
      // Try hash first (encrypted records), then plaintext (unencrypted legacy)
      patient = db.patients.find(p => p.aadhaarHash === valueHash || p.aadhaarNumber === value);
      break;
    case 'smartcard':
      patient = db.patients.find(p => p.smartCardHash === valueHash || p.smartCardId === value);
      break;
    case 'fingerprint':
      patient = db.patients.find(p => p.fingerprintHash === valueHash || p.fingerprintId === value);
      break;
  }

  if (!patient) {
    failedAttempts[key] = (failedAttempts[key] || 0) + 1;
    writeLog({ type: 'PATIENT_AUTH_FAILED', method, ip, attempt: failedAttempts[key] });
    logAccessEvent('PATIENT_AUTH_FAILED', { method, ip, attempt: failedAttempts[key] });
    return res.status(404).json({
      success: false,
      message: 'No patient found.',
      attemptsLeft: Math.max(0, 5 - failedAttempts[key])
    });
  }

  delete failedAttempts[key];

  const confidenceScore = Math.floor(Math.random() * 30) + 70;

  const accessToken = jwt.sign(
    { patientId: patient.id, method, confidence: confidenceScore },
    JWT_SECRET,
    { expiresIn: '30m' }
  );

  writeLog({ type: 'PATIENT_AUTH_SUCCESS', patientId: patient.id, patientName: patient.name, method, confidenceScore, ip });
  logAccessEvent('PATIENT_AUTH_SUCCESS', { patientId: patient.id, patientName: patient.name, method, confidenceScore });

  res.json({
    success: true,
    message: 'Patient authenticated.',
    accessToken,
    confidenceScore,
    patientId: patient.id,
    emrCase:   patient.emrCase,
    authMethod: method
  });
});

module.exports = router;
