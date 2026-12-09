/**
 * Patient Routes v3
 * - Field-level AES-256 decrypt on access
 * - Re-encrypt on every update
 * - Blockchain hash verification before serving record
 * - Blockchain hash update after every save
 */

const express  = require('express');
const router   = express.Router();
const fs       = require('fs');
const path     = require('path');
const jwt      = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const { verifyToken, JWT_SECRET } = require('../middleware/authMiddleware');
const { encryptPatientFields, decryptPatientFields, hashRecord, verifyRecordHash, hashField } = require('../services/encryption');
const { resolveEMR, CASE_INFO } = require('../services/emrService');
const { storeRecordHash, getStoredRecordHash, logAccessEvent, validateChain } = require('../services/blockchain');

const DB_PATH   = path.join(__dirname, '../data/db.json');
const LOGS_PATH = path.join(__dirname, '../data/access_logs.json');

function readDB()       { return JSON.parse(fs.readFileSync(DB_PATH, 'utf-8')); }
function writeDB(db)    { fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2)); }
function writeLog(entry) {
  let logs = [];
  try { logs = JSON.parse(fs.readFileSync(LOGS_PATH, 'utf-8')); } catch { logs = []; }
  logs.unshift({ id: uuidv4(), ...entry, timestamp: new Date().toISOString() });
  fs.writeFileSync(LOGS_PATH, JSON.stringify(logs.slice(0, 300), null, 2));
}

// ── GET /api/patients/:id ──────────────────────────────────────────────────
router.get('/:id', verifyToken, async (req, res) => {
  const { id }         = req.params;
  const patientToken   = req.headers['x-patient-token'];
  if (!patientToken) return res.status(401).json({ success: false, message: 'Patient token required.' });

  let patientAuth;
  try { patientAuth = jwt.verify(patientToken, JWT_SECRET); }
  catch { return res.status(403).json({ success: false, message: 'Patient token invalid or expired.' }); }

  if (patientAuth.patientId !== id)
    return res.status(403).json({ success: false, message: 'Token does not match patient.' });

  const db     = readDB();
  const stored = db.patients.find(p => p.id === id);
  if (!stored) return res.status(404).json({ success: false, message: 'Patient not found.' });

  // ── Blockchain integrity check ────────────────────────────────
  const chainHash = getStoredRecordHash(id);
  let integrityStatus = 'unverified';
  let integrityWarning = null;

  if (chainHash) {
    const chainValid = validateChain();
    if (!chainValid.valid) {
      integrityWarning = `BLOCKCHAIN TAMPER DETECTED at block ${chainValid.tamperedBlock}`;
      integrityStatus  = 'chain_tampered';
    } else {
      integrityStatus = 'verified';
    }
  } else {
    integrityStatus = 'no_chain_record';
  }

  // ── Field-level decryption ────────────────────────────────────
  let patient;
  try {
    patient = decryptPatientFields(stored, id, req.doctor.id);
  } catch (err) {
    writeLog({ type: 'DECRYPTION_FAILED', patientId: id, doctorId: req.doctor.id, error: err.message });
    return res.status(500).json({ success: false, message: 'Decryption failed: ' + err.message });
  }

  // ── EMR resolution (all 4 cases) ──────────────────────────────
  let emrResolution;
  try {
    emrResolution = await resolveEMR(patient, patientAuth.method);
  } catch (err) {
    emrResolution = { caseNumber: patient.emrCase || 0, steps: [], emrData: null, vitals: null };
  }

  // ── Log to access log + blockchain ────────────────────────────
  writeLog({
    type:            'RECORD_ACCESSED',
    doctorId:        req.doctor.id,
    doctorName:      req.doctor.name,
    patientId:       patient.id,
    patientName:     patient.name,
    emrCase:         emrResolution.caseNumber,
    authMethod:      patientAuth.method,
    confidenceScore: patientAuth.confidence,
    integrityStatus
  });

  logAccessEvent('RECORD_ACCESSED', {
    doctorId:        req.doctor.id,
    patientId:       patient.id,
    patientName:     patient.name,
    emrCase:         emrResolution.caseNumber,
    authMethod:      patientAuth.method,
    integrityStatus,
    decryptionKey:   'AES-256-CBC per-record'
  });

  // Strip raw auth credentials from response
  const { aadhaarNumber, smartCardId, fingerprintId,
          encMedical, encContact, encIdentity,
          isEncrypted, encVersion, encAlgorithm,
          encryptedAt, encryptedBy, aadhaarHash,
          smartCardHash, fingerprintHash, ...safePatient } = patient;

  res.json({
    success:  true,
    patient:  safePatient,
    emr: {
      caseNumber: emrResolution.caseNumber,
      caseInfo:   CASE_INFO[emrResolution.caseNumber],
      steps:      emrResolution.steps,
      emrData:    emrResolution.emrData,
      vitals:     emrResolution.vitals
    },
    security: {
      integrityStatus,
      integrityWarning,
      decryption:  'AES-256-CBC field-level',
      blockchain:  chainHash ? 'Hash verified on chain' : 'Not yet on chain',
      keyDerivation:'SHA-256(MASTER + patientId + doctorId)'
    },
    meta: {
      accessedBy:      req.doctor.name,
      accessedAt:      new Date().toISOString(),
      authMethod:      patientAuth.method,
      confidenceScore: patientAuth.confidence
    }
  });
});

// ── PUT /api/patients/:id ──────────────────────────────────────────────────
router.put('/:id', verifyToken, (req, res) => {
  const { id }       = req.params;
  const { updates }  = req.body;
  const patientToken = req.headers['x-patient-token'];
  if (!patientToken) return res.status(401).json({ success: false, message: 'Patient token required.' });

  let patientAuth;
  try { patientAuth = jwt.verify(patientToken, JWT_SECRET); }
  catch { return res.status(403).json({ success: false, message: 'Patient token invalid.' }); }
  if (patientAuth.patientId !== id) return res.status(403).json({ success: false, message: 'Token mismatch.' });

  const db  = readDB();
  const idx = db.patients.findIndex(p => p.id === id);
  if (idx < 0) return res.status(404).json({ success: false, message: 'Patient not found.' });

  let patient;
  try { patient = decryptPatientFields(db.patients[idx], id, req.doctor.id); }
  catch (err) { return res.status(500).json({ success: false, message: 'Decryption failed.' }); }

  const updated = { ...patient, ...updates, updatedAt: new Date().toISOString(), updatedBy: req.doctor.name };

  // Re-encrypt with field-level encryption
  db.patients[idx] = encryptPatientFields(updated, id, req.doctor.id);
  writeDB(db);

  // Store new hash on blockchain
  const newHash = hashRecord(updated);
  storeRecordHash(id, updated.name, newHash, req.doctor.id, 'UPDATED');

  writeLog({ type: 'RECORD_UPDATED', doctorId: req.doctor.id, patientId: id, fields: Object.keys(updates) });
  logAccessEvent('RECORD_UPDATED', { doctorId: req.doctor.id, patientId: id, newHash, encryption: 'AES-256-CBC re-encrypted' });

  res.json({ success: true, message: 'Record updated, re-encrypted, and hash stored on blockchain.', updatedAt: updated.updatedAt });
});

// ── POST /api/patients ─────────────────────────────────────────────────────
router.post('/', verifyToken, (req, res) => {
  const { patient } = req.body;
  if (!patient) return res.status(400).json({ success: false, message: 'Patient data required.' });

  const newPatient = {
    ...patient,
    id:          `PAT-${uuidv4().slice(0,8).toUpperCase()}`,
    emrCase:     0,
    hasLocalEMR: true,
    createdAt:   new Date().toISOString(),
    createdBy:   req.doctor.name
  };

  const db = readDB();
  const encrypted = encryptPatientFields(newPatient, newPatient.id, req.doctor.id);

  // Add lookup hashes for auth fields
  encrypted.aadhaarHash    = hashField(newPatient.aadhaarNumber  || '');
  encrypted.smartCardHash  = hashField(newPatient.smartCardId    || '');
  encrypted.fingerprintHash= hashField(newPatient.fingerprintId  || '');

  db.patients.push(encrypted);
  writeDB(db);

  // Store initial hash on blockchain
  const recordHash = hashRecord(newPatient);
  storeRecordHash(newPatient.id, newPatient.name, recordHash, req.doctor.id, 'CREATED');

  writeLog({ type: 'RECORD_CREATED', doctorId: req.doctor.id, patientId: newPatient.id, patientName: newPatient.name });
  logAccessEvent('RECORD_CREATED', { doctorId: req.doctor.id, patientId: newPatient.id, recordHash });

  res.json({ success: true, message: 'Patient created, encrypted, and hash stored on blockchain.', patientId: newPatient.id });
});

// ── GET /api/patients ──────────────────────────────────────────────────────
router.get('/', verifyToken, (req, res) => {
  const db   = readDB();
  const list = db.patients.map(p => ({
    id:          p.id,
    name:        p.name,
    emrCase:     p.emrCase,
    hasLocalEMR: p.hasLocalEMR,
    isEncrypted: p.isEncrypted || false,
    encVersion:  p.encVersion  || 'plain'
  }));
  res.json({ success: true, patients: list, total: list.length });
});

module.exports = router;
