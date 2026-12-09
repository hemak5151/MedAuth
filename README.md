# MedAuth — Medical Emergency Authentication and Record Access System

MedAuth is a full-stack medical record access and authentication application designed to demonstrate secure patient identification, doctor authentication, encrypted medical records, and tamper-evident audit logging.

The system models an emergency medical record retrieval workflow in which patient information can be retrieved from local hospital records or simulated external hospital and cloud sources.

It combines authentication mechanisms, cryptographic techniques, record management, and a blockchain-inspired audit trail.

## Key Features

- **Doctor Authentication:** Two-stage authentication using a doctor license number, PIN and OTP.
- **Patient Authentication:** Patient identification through Aadhaar number, smart-card ID or a simulated fingerprint identifier.
- **JWT-Based Access:** Token-based authentication for protected application routes.
- **Medical Record Management:** Retrieve and update patient medical records.
- **Field-Group Encryption:** Separately encrypt medical, contact and identity information.
- **Cryptographic Hashing:** Use SHA-256 for credential-related operations and record integrity metadata.
- **Audit Logging:** Record access and other relevant operations.
- **Blockchain-Inspired Audit Trail:** Maintain hash-linked blocks with previous-block references and proof-of-work-style nonce generation.
- **EMR Resolution:** Implement four scenarios for creating, retrieving and consolidating electronic medical records.
- **Vital-Sign Simulation:** Generate sample patient vital readings to demonstrate IoT-based medical monitoring.

## Technology Stack

| Category           | Technologies                                |
| ------------------ | ------------------------------------------- |
| Frontend           | React 18, JavaScript                        |
| Routing            | React Router                                |
| HTTP Communication | Axios                                       |
| Backend            | Node.js, Express.js                         |
| Authentication     | JSON Web Tokens (JWT)                       |
| Cryptography       | Node.js Crypto module                       |
| Encryption         | AES-256-CBC                                 |
| Hashing            | SHA-256                                     |
| OTP Generation     | HMAC-SHA256-based time-window mechanism     |
| Audit Trail        | Custom JavaScript blockchain implementation |
| Data Storage       | JSON files                                  |
| Unique Identifiers | UUID                                        |

## System Architecture

MedAuth follows a client-server architecture.

### 1. Frontend Layer

The React application provides interfaces for:

- Doctor login.
- Patient authentication.
- Dashboard.
- Medical history.
- Audit logs.
- EMR workflow visualization.

### 2. Backend Layer

The Express.js backend exposes REST API endpoints for authentication, patient record operations, and audit-log retrieval.

### 3. Security Layer

The backend implements:

- PIN hashing.
- OTP verification.
- JWT authentication.
- Patient information encryption and decryption.
- Record hash generation.
- Blockchain-based audit logging.

### 4. Data Storage Layer

The current implementation uses JSON files for storing doctor information, patient records, blockchain events and access logs.

## Authentication Mechanisms

### 1. Doctor Authentication

Doctor authentication follows a two-stage process.

**Stage 1: Credential Verification**

- The doctor provides a registered license number and PIN.
- The backend hashes the supplied PIN using SHA-256 with the configured master key.
- The resulting hash is compared with the stored credential hash.

**Stage 2: OTP Verification**

- An OTP is generated using an HMAC-SHA256-based time-window mechanism.
- The time window is based on 30-second intervals.
- The supplied OTP is verified before authentication is completed.
- A JWT is issued after successful authentication.

The current OTP mechanism is a custom TOTP-like implementation and should not be considered a complete standards-compliant TOTP deployment.

### 2. Patient Authentication

The application supports three patient identification methods:

- Aadhaar number.
- Smart-card ID.
- Fingerprint identifier.

The backend uses SHA-256-based comparisons for supported identity fields.

The fingerprint option is an identifier-based simulation. It does not capture or match actual biometric fingerprint images.

## Encryption and Data Protection

### AES-256-CBC Field-Group Encryption

The encryption service separates patient information into three groups:

| Data Group           | Information                                           |
| -------------------- | ----------------------------------------------------- |
| Medical Information  | Diagnoses, allergies, medications and hospital visits |
| Contact Information  | Address, phone number, email and emergency contact    |
| Identity Information | Aadhaar, smart-card and fingerprint identifiers       |

Each group is encrypted separately using AES-256-CBC.

The implementation derives an encryption key using patient and doctor identifiers along with a master key:

`K = SHA256(MASTER_KEY || patientId || doctorId)`

A random initialization vector (IV) is generated for encryption operations.

**Security note:** AES-CBC does not provide authenticated encryption by itself. A production implementation should use an authenticated encryption mode such as AES-256-GCM and appropriate key management. The current JSON seed data must also not be treated as encrypted production storage.

## Blockchain-Inspired Audit Trail

MedAuth implements a custom blockchain-like structure using JavaScript and the Node.js Crypto module.

Each block contains:

- Block index.
- Timestamp.
- Event data.
- Previous block hash.
- Current block hash.
- Nonce.

### Block Hash Generation

The block hash is calculated using SHA-256 over the block information:

`BlockHash = SHA256(index || timestamp || data || previousHash || nonce)`

### Proof-of-Work-Style Mining

The implementation searches for a nonce that produces a hash with two leading zeroes.

This demonstrates a simplified proof-of-work mechanism.

### Chain Validation

The validation process checks:

1. Whether each block's hash matches its stored contents.
2. Whether each block correctly references the previous block's hash.
3. Whether the chain maintains the expected linkage.

**Important:** This is a locally stored blockchain simulation using JSON files. It is not a distributed blockchain network and does not implement distributed consensus.

## Electronic Medical Record (EMR) Resolution

The application implements four EMR resolution scenarios using local Hospital Information System (HIS) and simulated Community Cloud (CC) and Global Cloud (GC) sources.

| Case   | Condition                                               | System Behaviour                     |
| ------ | ------------------------------------------------------- | ------------------------------------ |
| Case 0 | No existing EMR is found                                | Create a new EMR                     |
| Case 1 | EMR exists only in the local HIS                        | Retrieve the local EMR               |
| Case 2 | No local EMR exists, but external records are available | Collect records from other hospitals |
| Case 3 | Local and external EMRs are available                   | Merge local and collected records    |

### EMR Workflow

1. The physician initiates a patient record request.
2. The patient controller checks for an existing EMR.
3. The local HIS is checked.
4. Simulated external hospital and cloud sources are checked when required.
5. The system determines which of the four cases applies.
6. The appropriate record retrieval, creation or merging operation is performed.
7. The resulting medical information is forwarded to the physician.

The external hospital and cloud operations are simulated within the current implementation; they are not live integrations with hospital information systems.

## IoT Vital-Sign Simulation

The application includes a simulated vital-sign collection function.

It generates sample readings for:

- Heart rate.
- Blood pressure.
- Oxygen saturation.
- Body temperature.
- Respiratory rate.

These readings demonstrate how vital-sign information could be incorporated into an emergency medical workflow. The current implementation does not connect to physical IoT devices or wearable sensors.

## REST API Endpoints

The backend exposes the following application endpoints:

| Method | Endpoint                  | Purpose                               |
| ------ | ------------------------- | ------------------------------------- |
| POST   | `/api/auth/get-otp`       | Generate a doctor OTP                 |
| POST   | `/api/auth/doctor-login`  | Authenticate a doctor                 |
| POST   | `/api/auth/doctor-logout` | Log out a doctor and record the event |
| POST   | `/api/auth/patient`       | Authenticate a patient                |
| GET    | `/api/patients/:id`       | Retrieve a patient record             |
| PUT    | `/api/patients/:id`       | Update a patient record               |
| GET    | `/api/patients`           | Retrieve patient-list information     |
| GET    | `/api/logs`               | Retrieve access logs                  |
| GET    | `/api/logs/blockchain`    | Retrieve blockchain information       |
| GET    | `/api/health`             | Check backend health                  |

## Project Structure

```text
medauth-v3/
├── backend/
│   ├── middleware/
│   │   └── authMiddleware.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── logs.js
│   │   └── patients.js
│   ├── services/
│   │   ├── blockchain.js
│   │   ├── emrService.js
│   │   └── encryption.js
│   ├── server.js
│   └── package.json
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── EMRFlowVisualizer.js
│   │   │   └── Navbar.js
│   │   ├── pages/
│   │   │   ├── Dashboard.js
│   │   │   ├── DoctorLogin.js
│   │   │   ├── Logs.js
│   │   │   ├── MedicalHistory.js
│   │   │   └── PatientAuth.js
│   │   ├── services/
│   │   │   ├── api.js
│   │   │   └── AuthContext.js
│   │   ├── styles/
│   │   │   └── globals.css
│   │   ├── App.js
│   │   └── index.js
│   └── package.json
├── package.json
└── README.md
```

## Installation and Execution

### Prerequisites

- Node.js.
- npm.
- A modern web browser.

### 1. Clone the Repository

```bash
git clone https://github.com/hemak5151/MedAuth.git
```

### 2. Navigate to the Project Directory

```bash
cd MedAuth
```

### 3. Install Backend Dependencies

```bash
cd backend
npm install
```

### 4. Start the Backend

```bash
npm start
```

The backend runs on the configured local server port (currently port 4000).

### 5. Open a Second Terminal and Install Frontend Dependencies

From the project root:

```bash
cd frontend
npm install
```

### 6. Start the Frontend

```bash
npm start
```

The React development server will display its local URL in the terminal, usually:

```text
http://localhost:3000
```

Keep both backend and frontend terminals running while using the application.

## Security Considerations and Limitations

This project is an academic demonstration and should not be used to store or process real patient information.

- The current data storage approach uses JSON files rather than a production database.
- Demo patient records must not be committed to a public repository.
- Secrets and encryption keys must not be hardcoded or committed.
- SHA-256 alone is not an appropriate password-storage algorithm; use a dedicated password-hashing algorithm such as Argon2id or bcrypt.
- AES-CBC requires additional integrity protection; authenticated encryption is recommended.
- The current OTP flow is designed for demonstration and requires a separate secure delivery mechanism for production.
- The blockchain is locally implemented and does not provide distributed consensus.
- External hospital and cloud interactions are simulated.
- Fingerprint authentication is simulated.
- IoT vital readings are generated programmatically.
- Record-integrity verification should compare the current record against its trusted stored hash before the record is served.
- Authorization and field-level validation must be strengthened before production use.

## Future Improvements

- Integrate a production database such as PostgreSQL.
- Adopt AES-256-GCM and secure key management.
- Implement stronger password and PIN hashing.
- Introduce secure OTP delivery and standardized TOTP.
- Integrate actual biometric authentication where legally and technically appropriate.
- Connect real IoT devices for vital-sign collection.
- Integrate authorized hospital APIs for EMR exchange.
- Strengthen record-integrity verification and audit-log protection.
- Add automated backend and frontend security tests.

## Project Objective

MedAuth demonstrates how authentication, cryptographic encryption, audit logging, and electronic medical record resolution can be combined to model a medical emergency record-access system.
