/**
 * Encryption Service v3
 * - Per-record unique AES-256-CBC keys (not shared across patients)
 * - Field-level encryption (allergies, diagnoses, medications separate)
 * - PIN hashing with SHA-256 + master salt
 * - Session key derivation per doctor
 * - All using Node.js built-in crypto — no extra packages
 */

const crypto = require('crypto');

const MASTER_KEY   = process.env.ENCRYPTION_KEY || 'medauth_aes256_secret_key_32bytes!';
const ALGORITHM    = 'aes-256-cbc';
const IV_LENGTH    = 16;
const KEY_LENGTH   = 32;

// ── Key Derivation ────────────────────────────────────────────────────────────

/**
 * Derives a unique encryption key for each patient record.
 * Key = SHA-256(MASTER_KEY + patientId + doctorId)
 * Even if doctorId changes, patientId ensures key uniqueness per record.
 */
function deriveRecordKey(patientId, doctorId) {
  return crypto.createHash('sha256')
    .update(MASTER_KEY + patientId + doctorId)
    .digest();
}

/**
 * Derives a session key for encrypting session metadata.
 * Key = SHA-256(MASTER_KEY + doctorId + timestamp_hour)
 * Changes every hour for extra security.
 */
function deriveSessionKey(doctorId) {
  const hourSlot = Math.floor(Date.now() / 3600000).toString();
  return crypto.createHash('sha256')
    .update(MASTER_KEY + doctorId + hourSlot)
    .digest();
}

// ── Core AES-256-CBC ──────────────────────────────────────────────────────────

function aesEncrypt(data, key) {
  const iv       = crypto.randomBytes(IV_LENGTH);
  const cipher   = crypto.createCipheriv(ALGORITHM, key, iv);
  const plain    = typeof data === 'string' ? data : JSON.stringify(data);
  const encrypted = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  return iv.toString('hex') + ':' + encrypted.toString('hex');
}

function aesDecrypt(encStr, key) {
  const [ivHex, encHex] = encStr.split(':');
  const iv        = Buffer.from(ivHex,  'hex');
  const encrypted = Buffer.from(encHex, 'hex');
  const decipher  = crypto.createDecipheriv(ALGORITHM, key, iv);
  const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
  const str = decrypted.toString('utf8');
  try { return JSON.parse(str); } catch { return str; }
}

// ── Field-Level Encryption ────────────────────────────────────────────────────

/**
 * Encrypts sensitive patient fields individually.
 * Each sensitive field group uses the same per-record key but
 * a different IV (since aesEncrypt generates random IV each time).
 *
 * Fields encrypted separately:
 *   - medicalPayload: diagnoses, medications, allergies, visits, xrays
 *   - contactPayload: emergency contact, address, email, phone
 *   - identityPayload: aadhaar, smartcard, fingerprint IDs
 *
 * Fields kept plaintext (needed for search/lookup):
 *   - id, patient_id, name, age, gender, bloodGroup, emrCase, hasLocalEMR
 */
function encryptPatientFields(patient, patientId, doctorId) {
  const recordKey = deriveRecordKey(patientId, doctorId);

  // Group 1: Medical data (most sensitive)
  const medicalPayload = {
    allergies:              patient.allergies              || [],
    pastDiagnoses:          patient.pastDiagnoses          || [],
    currentMedications:     patient.currentMedications     || [],
    previousHospitalVisits: patient.previousHospitalVisits || [],
    xrayRecords:            patient.xrayRecords            || [],
    smokingStatus:          patient.smokingStatus,
    alcoholUse:             patient.alcoholUse,
    bmi:                    patient.bmi,
    heightCm:               patient.heightCm,
    weightKg:               patient.weightKg,
    doctorNotes:            patient.doctorNotes            || ''
  };

  // Group 2: Contact info (personal, moderately sensitive)
  const contactPayload = {
    emergencyContact: patient.emergencyContact || {},
    address:          patient.address          || '',
    email:            patient.email            || '',
    phone:            patient.phone            || ''
  };

  // Group 3: Identity credentials (auth only, never shown)
  const identityPayload = {
    aadhaarNumber: patient.aadhaarNumber,
    smartCardId:   patient.smartCardId,
    fingerprintId: patient.fingerprintId
  };

  return {
    // Plaintext fields for lookup
    id:             patient.id,
    patient_id:     patient.patient_id,
    name:           patient.name,
    age:            patient.age,
    dob:            patient.dob,
    gender:         patient.gender,
    bloodGroup:     patient.bloodGroup,
    emrCase:        patient.emrCase,
    hasLocalEMR:    patient.hasLocalEMR,
    otherHospitals: patient.otherHospitals || [],
    insuranceId:    patient.insuranceId,
    organizationId: patient.organizationId,
    // Lookup fields for auth (hashed for comparison)
    aadhaarHash:    hashField(patient.aadhaarNumber  || ''),
    smartCardHash:  hashField(patient.smartCardId    || ''),
    fingerprintHash:hashField(patient.fingerprintId  || ''),
    // Encrypted payloads
    encMedical:     aesEncrypt(medicalPayload, recordKey),
    encContact:     aesEncrypt(contactPayload, recordKey),
    encIdentity:    aesEncrypt(identityPayload, recordKey),
    // Metadata
    isEncrypted:    true,
    encVersion:     'v3-field-level',
    encAlgorithm:   'AES-256-CBC',
    encryptedAt:    new Date().toISOString(),
    encryptedBy:    doctorId,
    // Record hash for blockchain integrity
    recordHash:     hashRecord(patient)
  };
}

/**
 * Decrypts all field-level payloads and returns full patient object.
 */
function decryptPatientFields(stored, patientId, doctorId) {
  if (!stored.isEncrypted) return stored; // legacy plaintext record

  const recordKey = deriveRecordKey(patientId, doctorId);

  try {
    const medical  = aesDecrypt(stored.encMedical,  recordKey);
    const contact  = aesDecrypt(stored.encContact,  recordKey);
    const identity = aesDecrypt(stored.encIdentity, recordKey);

    return {
      // Plaintext
      id:             stored.id,
      patient_id:     stored.patient_id,
      name:           stored.name,
      age:            stored.age,
      dob:            stored.dob,
      gender:         stored.gender,
      bloodGroup:     stored.bloodGroup,
      emrCase:        stored.emrCase,
      hasLocalEMR:    stored.hasLocalEMR,
      otherHospitals: stored.otherHospitals,
      insuranceId:    stored.insuranceId,
      organizationId: stored.organizationId,
      // Decrypted medical
      ...medical,
      // Decrypted contact
      ...contact,
      // Decrypted identity
      ...identity
    };
  } catch (err) {
    throw new Error('Decryption failed: ' + err.message);
  }
}

// ── Hashing ───────────────────────────────────────────────────────────────────

/** Hash a PIN for storage (SHA-256 + master salt) */
function hashPin(pin) {
  return crypto.createHash('sha256').update(pin + MASTER_KEY).digest('hex');
}

/** Hash an auth field (Aadhaar, SmartCard, FP) for lookup without decryption */
function hashField(value) {
  return crypto.createHash('sha256').update(value + MASTER_KEY).digest('hex');
}

/** Create a SHA-256 hash of a full patient record for blockchain integrity */
function hashRecord(patient) {
  const str = JSON.stringify(patient, Object.keys(patient).sort());
  return crypto.createHash('sha256').update(str).digest('hex');
}

/** Verify record integrity against stored hash */
function verifyRecordHash(patient, storedHash) {
  // Reconstruct original patient without encryption metadata
  const { encMedical, encContact, encIdentity, isEncrypted,
          encVersion, encAlgorithm, encryptedAt, encryptedBy,
          recordHash, aadhaarHash, smartCardHash, fingerprintHash, ...original } = patient;
  const currentHash = crypto.createHash('sha256')
    .update(JSON.stringify(original, Object.keys(original).sort()))
    .digest('hex');
  return currentHash === storedHash;
}

// ── OTP Simulation ────────────────────────────────────────────────────────────

/**
 * Generates a time-based 6-digit OTP (TOTP-like simulation).
 * In production: use speakeasy or otplib.
 * For demo: OTP changes every 30 seconds, based on doctorId + master key.
 */
function generateTOTP(doctorId) {
  const timeSlot = Math.floor(Date.now() / 30000).toString();
  const hash = crypto.createHmac('sha256', MASTER_KEY + doctorId)
    .update(timeSlot)
    .digest('hex');
  const otp = parseInt(hash.slice(0, 8), 16) % 1000000;
  return String(otp).padStart(6, '0');
}

/** Verify OTP — also accepts previous 30s window for clock skew */
function verifyTOTP(doctorId, submittedOTP) {
  const now  = Math.floor(Date.now() / 30000);
  const slots = [now, now - 1, now + 1];
  return slots.some(slot => {
    const hash = crypto.createHmac('sha256', MASTER_KEY + doctorId)
      .update(slot.toString())
      .digest('hex');
    const expected = String(parseInt(hash.slice(0, 8), 16) % 1000000).padStart(6, '0');
    return expected === submittedOTP;
  });
}

module.exports = {
  encryptPatientFields,
  decryptPatientFields,
  hashPin,
  hashField,
  hashRecord,
  verifyRecordHash,
  generateTOTP,
  verifyTOTP,
  aesEncrypt,
  aesDecrypt,
  deriveSessionKey
};
