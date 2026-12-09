/**
 * EMR Service v3
 * Implements all 4 cases exactly as per flowcharts.
 *
 * Case 0 — FP read → HIS → EMR not found → send to CC → FP not found in CC
 *           → send to GC → FP not found → create new EMR metadata (FP + h_ID)
 *           → return 0 to PC → PC to HIS → HIS create new EMR
 *           → HIS send new EMR to physician → physician treating patient
 *           → physician update EMR in HIS → HIS update EMR in PC
 *
 * Case 1 — FP read → HIS → EMR found → IoT bracelet → read vital signs
 *           → send vitals to PC → send vitals to physician
 *           → CC check → FP found in CC (local only)
 *           → return 1 to PC → PC to HIS → HIS send local EMR to physician
 *           → physician treating patient → update EMR → HIS update in PC
 *
 * Case 2 — FP read → HIS → EMR not found → send to CC → FP found in CC
 *           → return 2 + list of H_IDs → PC send request to other hospitals
 *           → PC collect EMRs → send to HIS
 *           → HIS send local EMR + collected EMRs to physician
 *           → physician treating → update → HIS update PC
 *
 * Case 3 — FP read → HIS → EMR found (local) → send to GC
 *           → FP found in GC → GC send demographics to PC
 *           → return 3 + H_IDs → PC send request to other hospitals
 *           → PC collect EMRs → PC send demographics to HIS
 *           → HIS create new EMR → HIS send new EMR + collected to physician
 *           → physician treating → update → HIS update PC
 */

const { v4: uuidv4 } = require('uuid');

const delay = ms => new Promise(r => setTimeout(r, ms));

const HOSPITALS = [
  'Apollo Hospital', 'Manipal Hospital', 'Fortis Hospital',
  'Narayana Health', 'St. Johns Hospital', 'AIIMS', 'Medanta Hospital'
];

// ── System step builder ───────────────────────────────────────────────────────

function step(system, action, status, detail = '') {
  return { id: uuidv4(), system, action, status, detail, ts: new Date().toISOString() };
}

// ── IoT vitals simulation ─────────────────────────────────────────────────────

async function readIoTVitals() {
  await delay(250);
  return {
    heartRate:    Math.floor(Math.random() * 40) + 60,
    bloodPressure:`${Math.floor(Math.random() * 40) + 100}/${Math.floor(Math.random() * 20) + 70}`,
    oxygenSat:    Math.floor(Math.random() * 5) + 95,
    temperature:  (36.1 + Math.random() * 1.5).toFixed(1),
    respRate:     Math.floor(Math.random() * 8) + 14,
    timestamp:    new Date().toISOString()
  };
}

// ── Simulated network checks ──────────────────────────────────────────────────

async function checkHIS(patientId, hasLocal) {
  await delay(200);
  return { found: hasLocal, emrId: hasLocal ? `HIS-EMR-${patientId}` : null };
}

async function checkCC(patientId, otherHospitals) {
  await delay(350);
  const found = otherHospitals && otherHospitals.length > 0;
  return { found, hospitals: otherHospitals || [], hIds: (otherHospitals || []).map(h => `H-${h.replace(/\s+/g,'-')}-${patientId}`) };
}

async function checkGC(patientId, otherHospitals) {
  await delay(450);
  const found = otherHospitals && otherHospitals.length > 0;
  return { found, hospitals: otherHospitals || [], hIds: (otherHospitals || []).map(h => `GC-${h.replace(/\s+/g,'-')}-${patientId}`) };
}

async function collectEMRs(hospitals, patient) {
  await delay(500);
  return hospitals.map(h => ({
    hospital:    h,
    emrId:       `EMR-${h.replace(/\s+/g,'-')}-${patient.id}`,
    records:     (patient.previousHospitalVisits || []).filter(v => v.hospital === h),
    collectedAt: new Date().toISOString()
  }));
}

async function createNewEMR(patientId, patient) {
  await delay(300);
  return {
    emrId:     `HIS-EMR-NEW-${patientId}-${uuidv4().slice(0,8).toUpperCase()}`,
    metadata:  { fpHash: `FP_HASH_${patientId}`, hId: `H-ID-${patientId}` },
    createdAt: new Date().toISOString(),
    status:    'new'
  };
}

// ── Main EMR resolver ─────────────────────────────────────────────────────────

async function resolveEMR(patient, authMethod) {
  const steps   = [];
  const pid     = patient.id;
  const hasLocal = patient.hasLocalEMR;
  const others   = patient.otherHospitals || [];

  // ── Step 1: Read auth credential ─────────────────────────────
  steps.push(step('AUTH', `Read ${authMethod.toUpperCase()}`, 'done',
    `Patient identified via ${authMethod}`));
  await delay(150);

  // ── Step 2: Send FP/credential to HIS ────────────────────────
  steps.push(step('PC', 'Send credentials to HIS', 'checking',
    'Patient Controller forwarding identity to Hospital Information System'));
  await delay(150);

  // ── Step 3: Check HIS for EMR ────────────────────────────────
  const hisResult = await checkHIS(pid, hasLocal);
  steps.push(step('HIS', 'Check local EMR registry', hisResult.found ? 'found' : 'not_found',
    hisResult.found ? `Local EMR found: ${hisResult.emrId}` : 'No EMR in local HIS'));

  let caseNumber, emrData, vitals;

  // ── IoT always reads vitals ───────────────────────────────────
  vitals = await readIoTVitals();
  steps.push(step('IOT', 'IoT bracelet: read vital signs', 'done',
    `HR ${vitals.heartRate}bpm · BP ${vitals.bloodPressure} · SpO2 ${vitals.oxygenSat}% · Temp ${vitals.temperature}°C`));
  steps.push(step('IOT', 'Send vital signs to PC', 'done', 'Vitals received by Patient Controller'));
  steps.push(step('IOT', 'Send vital signs to physician', 'done', 'Physician notified of patient vitals'));

  if (!hisResult.found) {
    // ── No local EMR: check CC ────────────────────────────────
    steps.push(step('PC', 'Send FP to Community Cloud (CC)', 'checking',
      'Querying regional hospital network for patient records'));
    const ccResult = await checkCC(pid, others);

    if (!ccResult.found) {
      // ════════════════════════════════════════════════════════
      // CASE 0: No EMR in HIS or CC → check GC → create new
      // ════════════════════════════════════════════════════════
      caseNumber = 0;
      steps.push(step('CC', 'Check CC for patient FP', 'not_found',
        'No records found in Community Cloud'));

      steps.push(step('PC', 'Send FP to Global Cloud (GC)', 'checking',
        'Querying national hospital network'));
      const gcResult = await checkGC(pid, []);
      steps.push(step('GC', 'Check GC for patient FP', 'not_found',
        'No records found in Global Cloud'));

      steps.push(step('HIS', 'Create new EMR metadata (FP + h_ID)', 'creating',
        `No prior records anywhere. Generating new patient ID and EMR metadata`));
      const newEMR = await createNewEMR(pid, patient);
      steps.push(step('PC', 'Return 0 to PC', 'done',
        `Case 0 confirmed: brand new patient. EMR ID: ${newEMR.emrId}`));
      steps.push(step('PC', 'PC to HIS: request new EMR creation', 'done',
        'HIS instructed to create full EMR record'));
      steps.push(step('HIS', 'HIS creates new EMR', 'done',
        `New EMR created: ${newEMR.emrId}`));
      steps.push(step('HIS', 'HIS sends new EMR to physician', 'done',
        'Physician receives new blank EMR to complete'));

      emrData = { source: 'HIS_NEW', newEMR, isNew: true, vitals };

    } else {
      // ════════════════════════════════════════════════════════
      // CASE 2: No local EMR but found in CC → collect from other hospitals
      // ════════════════════════════════════════════════════════
      caseNumber = 2;
      steps.push(step('CC', 'Check CC for patient FP', 'found',
        `Records found at: ${ccResult.hospitals.join(', ')}`));
      steps.push(step('CC', `Return 2 + H_IDs to PC`, 'done',
        `Case 2: ${ccResult.hIds.length} hospital IDs returned to PC`));
      steps.push(step('PC', 'PC send request to other hospitals', 'collecting',
        `Requesting EMRs from ${ccResult.hospitals.length} hospitals`));

      const collected = await collectEMRs(ccResult.hospitals, patient);
      steps.push(step('PC', 'PC collect EMRs from other hospitals', 'done',
        `Collected ${collected.length} EMR(s) successfully`));
      steps.push(step('PC', 'PC send collected EMRs to HIS', 'done',
        'All collected records forwarded to local HIS'));
      steps.push(step('HIS', 'HIS send local EMR + collected EMRs to physician', 'done',
        'Physician receives full history from all hospitals'));

      emrData = { source: 'CC_COLLECTED', collectedEMRs: collected, ccHospitals: ccResult.hospitals, isNew: false, vitals };
    }

  } else {
    // ── Local EMR exists: check CC in parallel ─────────────────
    steps.push(step('PC', 'Send FP to CC (parallel check for other records)', 'checking',
      'Checking if patient has records at other hospitals'));
    const ccResult = await checkCC(pid, others);

    if (!ccResult.found) {
      // ════════════════════════════════════════════════════════
      // CASE 1: EMR found in HIS only (local hospital)
      // ════════════════════════════════════════════════════════
      caseNumber = 1;
      steps.push(step('CC', 'Check CC for FP', 'not_found',
        'No records at other hospitals — patient is local only'));
      steps.push(step('PC', 'Return 1 to PC', 'done',
        `Case 1: local EMR only. ID: ${hisResult.emrId}`));
      steps.push(step('PC', 'PC to HIS: retrieve local EMR', 'done',
        'HIS instructed to send local patient record'));
      steps.push(step('HIS', 'HIS send local EMR to physician', 'done',
        'Physician receives complete local EMR'));

      emrData = { source: 'HIS_LOCAL', emrId: hisResult.emrId, isNew: false, vitals };

    } else {
      // ════════════════════════════════════════════════════════
      // CASE 3: EMR in both local HIS and other hospitals (GC)
      // ════════════════════════════════════════════════════════
      caseNumber = 3;
      steps.push(step('CC', 'Check CC for FP', 'found',
        `Additional records found at: ${ccResult.hospitals.join(', ')}`));

      // Case 3 also checks GC for more hospitals
      steps.push(step('PC', 'Send FP to GC for global check', 'checking',
        'Also checking global cloud for any other hospitals'));
      const gcResult = await checkGC(pid, others);
      steps.push(step('GC', 'GC check result', gcResult.found ? 'found' : 'not_found',
        gcResult.found ? `GC records at: ${gcResult.hospitals.join(', ')}` : 'No additional GC records'));

      steps.push(step('GC', 'GC send demographics to PC', 'done',
        'Patient demographic data returned to PC'));
      steps.push(step('CC', `Return 3 + H_IDs list to PC`, 'done',
        `Case 3: ${ccResult.hIds.length} hospital IDs + local EMR`));
      steps.push(step('PC', 'PC send request to other hospitals', 'collecting',
        `Collecting EMRs from ${ccResult.hospitals.length} external hospitals`));

      const collected = await collectEMRs(ccResult.hospitals, patient);
      steps.push(step('PC', 'PC collect EMRs', 'done',
        `${collected.length} external EMR(s) collected`));
      steps.push(step('PC', 'PC send demographics + collected EMRs to HIS', 'done',
        'All data forwarded to local HIS for merging'));
      steps.push(step('HIS', 'HIS creates new merged EMR', 'done',
        'Local + external records merged into unified EMR'));
      steps.push(step('HIS', 'HIS send new EMR + collected EMRs to physician', 'done',
        'Physician receives complete merged history from all hospitals'));

      emrData = {
        source:        'HIS_AND_CC_MERGED',
        localEmrId:    hisResult.emrId,
        collectedEMRs: collected,
        ccHospitals:   ccResult.hospitals,
        isNew:         false,
        vitals
      };
    }
  }

  // ── Final steps (all cases) ───────────────────────────────────
  steps.push(step('PHYSICIAN', 'Physician treating patient', 'done',
    `Case ${caseNumber} — EMR ready. Physician begins treatment`));
  steps.push(step('PHYSICIAN', 'Physician update EMR in HIS', 'done',
    'Treatment notes, prescriptions, diagnosis added to EMR'));
  steps.push(step('HIS', 'HIS update EMR in PC', 'done',
    'Patient Controller record synced with HIS changes'));

  return { caseNumber, steps, emrData, vitals };
}

const CASE_INFO = {
  0: { title: 'Case 0 — New Patient',             color: '#f59e0b', icon: '🆕', desc: 'No EMR found in HIS, CC, or GC. New EMR created.' },
  1: { title: 'Case 1 — Local EMR Only',           color: '#10b981', icon: '🏥', desc: 'EMR found in current hospital HIS. Local record retrieved.' },
  2: { title: 'Case 2 — External EMR Only',        color: '#22d3ee', icon: '☁️',  desc: 'No local EMR. Records collected from other hospitals via CC.' },
  3: { title: 'Case 3 — Local + External Merged',  color: '#a78bfa', icon: '🔀', desc: 'EMR in local HIS and other hospitals. Full history merged.' }
};

module.exports = { resolveEMR, CASE_INFO };
