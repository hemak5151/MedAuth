# 🏥 MedAuth v3 — Maximum Security Medical Emergency System

## What's New in v3

### 🔐 Authentication Upgrades
- **SHA-256 PIN hashing** — PINs never stored in plaintext
- **TOTP 2-Factor Authentication** — time-based OTP (30-second window)
- **Per-record AES-256-CBC keys** — each patient record has its own unique encryption key derived from `SHA-256(MASTER_KEY + patientId + doctorId)`
- **Field-level encryption** — medical data, contact info, and identity credentials encrypted as separate payloads

### ⛓️ Blockchain Audit Trail
- **Pure JavaScript blockchain** — no external libraries needed
- **Tamper detection** — every block's hash is verified. Any manual edit to blockchain.json is detected immediately
- **Record integrity** — SHA-256 hash of each patient record stored on chain. Hash verified before serving record
- **Proof-of-work** — lightweight mining (2 leading zeros) for each block
- **Full chain validation** — every block's hash and previousHash linkage verified

### 🏥 EMR Cases (All 4 flowcharts implemented)
- **Case 0** — No EMR in HIS, CC, or GC → Create new EMR metadata (FP + h_ID) → HIS creates new EMR → physician receives
- **Case 1** — EMR in local HIS only → Return 1 to PC → HIS sends local EMR to physician
- **Case 2** — No local EMR but found in CC → Return 2 + H_IDs → Collect from other hospitals → HIS forwards to physician
- **Case 3** — EMR in local HIS + other hospitals via GC → Return 3 + H_IDs → Merge local + collected → physician receives merged

---

## Setup Instructions

### Step 1 — Install Backend
```powershell
cd backend
npm install
```

### Step 2 — Install Frontend (new terminal)
```powershell
cd frontend
npm install
```

### Step 3 — Start Backend
```powershell
cd backend
npm run dev
```
Expected output:
```
✅  Running on http://localhost:5000
🔐  AES-256-CBC per-record field-level encryption
🔑  SHA-256 PIN hashing + TOTP 2FA
⛓️   Blockchain audit trail initialized
```

### Step 4 — Start Frontend (new terminal)
```powershell
cd frontend
npm start
```
Browser opens at **http://localhost:3000**

---

## Demo Login (2-Step Process)

### Step 1 — Enter credentials then click "Next — Get OTP"
| Doctor | License Number | PIN |
|--------|---------------|-----|
| Dr. Reginald Tyler    | `KMC-2010-2929` | `1000` |
| Dr. Tina Harris       | `KMC-2011-5664` | `1001` |
| Dr. Nicholas Sheppard | `KMC-2012-7534` | `1002` |
| Dr. Kyle Morrison     | `KMC-2013-8901` | `1003` |

### Step 2 — OTP is shown on screen (demo mode)
Click **"Use this OTP"** to auto-fill, then click **"Access Emergency System"**

---

## Patient Authentication

### Fingerprint (simulated)
`FP-001` to `FP-060`

### Aadhaar Number
`9928-7873-4611`, `6498-4985-3702`, `5553-3870-8397`

### Smart Card
`SMC-A10B22`, `SMC-B11C33`, `SMC-C12D44`

---

## Security Architecture

```
Doctor Login
  ├── PIN → SHA-256 hash comparison (never plaintext)
  ├── OTP → TOTP verified (30s window, HMAC-SHA256)
  └── JWT issued (2h expiry, env secret)
           │
           ▼
Patient Authentication
  ├── Aadhaar/SmartCard/FP → SHA-256 hash lookup
  └── Patient JWT issued (30min expiry)
           │
           ▼
Record Access (both tokens required)
  ├── Field-level AES-256-CBC decryption
  │     ├── Medical payload (diagnoses, meds, allergies, visits)
  │     ├── Contact payload (emergency contact, address)
  │     └── Identity payload (Aadhaar, SmartCard, FP)
  ├── Blockchain integrity verification
  ├── EMR resolution (Case 0/1/2/3)
  └── IoT vital signs simulation
           │
           ▼
Record Save/Update
  ├── Re-encrypt all field payloads
  ├── New record hash computed
  └── Hash stored on blockchain
           │
           ▼
Blockchain
  ├── SHA-256 hash per block
  ├── previousHash chain linkage
  ├── Proof-of-work (2 leading zeros)
  └── Full chain validation on every access
```

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/get-otp` | Generate TOTP for doctor |
| POST | `/api/auth/doctor-login` | Login with PIN + OTP |
| POST | `/api/auth/doctor-logout` | Logout + blockchain log |
| POST | `/api/auth/patient` | Authenticate patient |
| GET  | `/api/patients/:id` | Decrypt record + EMR resolution |
| PUT  | `/api/patients/:id` | Update + re-encrypt + blockchain |
| GET  | `/api/patients` | Patient list (metadata only) |
| GET  | `/api/logs` | Access audit logs |
| GET  | `/api/logs/blockchain` | Blockchain chain + stats |
| GET  | `/api/health` | System health |

---

## Project Structure
```
medauth-v3/
├── backend/
│   ├── data/
│   │   ├── db.json              ← 60 patients (field-level encrypted), 20 doctors (hashed PINs)
│   │   ├── access_logs.json     ← Access audit log
│   │   └── blockchain.json      ← Blockchain (auto-created)
│   ├── middleware/
│   │   └── authMiddleware.js    ← JWT verification
│   ├── routes/
│   │   ├── auth.js              ← Login (PIN hash + TOTP) + patient auth
│   │   ├── patients.js          ← Field-level encrypt/decrypt + blockchain
│   │   └── logs.js              ← Logs + blockchain viewer
│   ├── services/
│   │   ├── encryption.js        ← AES-256-CBC + field-level + TOTP + hashing
│   │   ├── blockchain.js        ← Pure JS blockchain + tamper detection
│   │   └── emrService.js        ← All 4 EMR cases (exact flowchart logic)
│   └── server.js
├── frontend/
│   └── src/
│       ├── pages/
│       │   ├── DoctorLogin.js   ← 2-step: credentials + OTP
│       │   ├── Dashboard.js     ← Stats + encryption info
│       │   ├── PatientAuth.js   ← 3 auth methods
│       │   ├── MedicalHistory.js← Full record + EMR flow
│       │   └── Logs.js          ← Access logs + blockchain viewer
│       ├── components/
│       │   ├── Navbar.js
│       │   └── EMRFlowVisualizer.js ← Animated step-by-step flow
│       └── services/
│           ├── api.js
│           └── AuthContext.js
└── README.md
```
