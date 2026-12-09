import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getPatientRecord, updatePatientRecord } from '../services/api';
import { useAuth } from '../services/AuthContext';
import EMRFlowVisualizer from '../components/EMRFlowVisualizer';

const MedicalHistory = () => {
  const { id }        = useParams();
  const navigate      = useNavigate();
  const { patientToken, authConfidence, authMethod, doctor } = useAuth();
  const [patient,     setPatient]     = useState(null);
  const [emrData,     setEmrData]     = useState(null);
  const [loading,     setLoading]     = useState(true);
  const [error,       setError]       = useState('');
  const [activeTab,   setActiveTab]   = useState('overview');
  const [editMode,    setEditMode]    = useState(false);
  const [editNotes,   setEditNotes]   = useState('');
  const [saving,      setSaving]      = useState(false);
  const [saveMsg,     setSaveMsg]     = useState('');

  useEffect(() => {
    if (!patientToken) { navigate('/authenticate'); return; }
    fetchRecord();
  }, [id, patientToken]);

  const fetchRecord = async () => {
    try {
      const data = await getPatientRecord(id, patientToken);
      setPatient(data.patient);
      setEmrData(data.emr);
      setEditNotes(data.patient.doctorNotes || '');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load patient record.');
    } finally { setLoading(false); }
  };

  const handleSaveNotes = async () => {
    setSaving(true); setSaveMsg('');
    try {
      await updatePatientRecord(id, patientToken, { doctorNotes: editNotes, updatedAt: new Date().toISOString() });
      setPatient(prev => ({ ...prev, doctorNotes: editNotes }));
      setSaveMsg('Notes saved and re-encrypted ✓');
      setEditMode(false);
    } catch { setSaveMsg('Save failed.'); }
    finally { setSaving(false); }
  };

  const bgColor = (bg) => {
    if (!bg) return '#8a9bbf';
    return bg.includes('-') ? '#e74c3c' : '#10b981';
  };

  if (loading) return (
    <div style={S.centered}>
      <div className="spinner" style={{width:'40px',height:'40px',borderWidth:'3px'}} />
      <div style={S.loadTitle}>Loading &amp; Decrypting Patient Record...</div>
      <div style={S.loadSub} className="mono">AES-256-CBC decryption in progress</div>
    </div>
  );

  if (error) return (
    <div style={S.centered}>
      <div style={{fontSize:'3rem',marginBottom:'16px'}}>⚠️</div>
      <h2 style={{color:'#e74c3c',marginBottom:'8px'}}>Access Denied</h2>
      <p style={{color:'#8a9bbf',marginBottom:'24px'}}>{error}</p>
      <button className="btn btn-primary" onClick={() => navigate('/authenticate')}>Re-authenticate</button>
    </div>
  );

  if (!patient) return null;

  const tabs = [
    { id:'overview',    label:'Overview'      },
    { id:'emrflow',     label:'EMR Flow'      },
    { id:'diagnoses',   label:'Diagnoses'     },
    { id:'medications', label:'Medications'   },
    { id:'visits',      label:'Hospital Visits'},
    { id:'xrays',       label:'X-Ray Records' },
    { id:'notes',       label:'Doctor Notes'  }
  ];

  return (
    <div style={S.page}>
      <div className="container">
        {/* Top bar */}
        <div style={S.topBar} className="animate-fade-up">
          <button style={S.back} onClick={() => navigate('/authenticate')}>← Authenticate Another</button>
          <div style={S.accessRow} className="mono">
            <span className="status-dot online" />
            Decrypted for {doctor?.name} · {new Date().toLocaleTimeString('en-IN')} · AES-256
          </div>
        </div>

        {/* Patient identity card */}
        <div style={S.idCard} className="animate-fade-up">
          <div style={S.avatar}>
            {patient.name?.split(' ').map(w=>w[0]).join('').slice(0,2)}
          </div>
          <div style={S.patientMain}>
            <div style={S.patientName}>{patient.name}</div>
            <div style={S.patientMeta} className="mono">
              <span>{patient.id}</span><span>·</span>
              <span>{patient.gender}</span><span>·</span>
              <span>Age {patient.age}</span><span>·</span>
              <span>DOB {patient.dob}</span>
            </div>
            <div style={S.tagRow}>
              <div style={{ ...S.bloodTag, color: bgColor(patient.bloodGroup) }}>
                🩸 {patient.bloodGroup}
              </div>
              {patient.allergies?.slice(0,3).map(a => (
                <span key={a} className="badge badge-red">⚠ {a}</span>
              ))}
              {(patient.allergies?.length || 0) > 3 && (
                <span className="badge badge-amber">+{patient.allergies.length - 3} more</span>
              )}
              {patient.smokingStatus && patient.smokingStatus !== 'unknown' && (
                <span className="badge badge-amber">🚬 {patient.smokingStatus}</span>
              )}
            </div>
          </div>

          {/* Auth confidence */}
          <div style={S.confBox}>
            <div style={S.confLabel} className="mono">AUTH CONFIDENCE</div>
            <div style={{ ...S.confScore, color: authConfidence >= 90 ? '#10b981' : '#f59e0b' }}>
              {authConfidence}%
            </div>
            <div style={S.confBar}>
              <div style={{ ...S.confFill, width:`${authConfidence}%`, background: authConfidence >= 90 ? '#10b981' : '#f59e0b' }} />
            </div>
            <div style={S.confMethod} className="mono">{authMethod?.toUpperCase()}</div>
          </div>

          {/* Encryption status */}
          <div style={S.encBox}>
            <div style={S.encLabel}>🔐 ENCRYPTION</div>
            <div style={S.encValue}>AES-256-CBC</div>
            <div style={S.encSub}>Decrypted this session</div>
            <div style={S.encSub} className="mono">Key: SHA256(MASTER+DocID)</div>
          </div>

          {/* Emergency contact */}
          <div style={S.emergBox}>
            <div style={S.emergLabel}>EMERGENCY CONTACT</div>
            <div style={S.emergName}>{patient.emergencyContact?.name}</div>
            <div style={S.emergRel}>{patient.emergencyContact?.relation}</div>
            <a href={`tel:${patient.emergencyContact?.phone}`} style={S.emergPhone} className="mono">
              📞 {patient.emergencyContact?.phone}
            </a>
          </div>
        </div>

        {/* Tabs */}
        <div style={S.tabBar} className="animate-fade-up">
          {tabs.map(t => (
            <button key={t.id} style={{ ...S.tabBtn, ...(activeTab === t.id ? S.tabActive : {}) }}
              onClick={() => setActiveTab(t.id)}>
              {t.label}
              {t.id === 'emrflow' && emrData && (
                <span style={{ ...S.tabDot, background: emrData.caseInfo?.color || '#8a9bbf' }} />
              )}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div key={activeTab} className="animate-fade-in">

          {/* ── OVERVIEW ── */}
          {activeTab === 'overview' && (
            <div style={S.twoCol}>
              <div style={S.section}>
                <h3 style={S.secTitle}>Personal Information</h3>
                <div style={S.infoList}>
                  {[
                    ['Full Name',     patient.name],
                    ['Patient ID',    patient.id],
                    ['Date of Birth', patient.dob],
                    ['Age',           `${patient.age} years`],
                    ['Gender',        patient.gender],
                    ['Blood Group',   patient.bloodGroup],
                    ['Height',        patient.heightCm ? `${patient.heightCm} cm` : 'N/A'],
                    ['Weight',        patient.weightKg ? `${patient.weightKg} kg` : 'N/A'],
                    ['BMI',           patient.bmi || 'N/A'],
                    ['Smoking',       patient.smokingStatus || 'N/A'],
                    ['Alcohol Use',   patient.alcoholUse    || 'N/A'],
                    ['Insurance',     patient.insuranceId   || 'N/A'],
                    ['Email',         patient.email         || 'N/A'],
                    ['Phone',         patient.phone         || 'N/A'],
                  ].map(([l,v]) => (
                    <div key={l} style={S.infoRow}>
                      <span style={S.infoLabel}>{l}</span>
                      <span style={S.infoValue} className="mono">{v}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div style={S.section}>
                <h3 style={S.secTitle}>Known Allergies</h3>
                {patient.allergies?.length > 0 ? (
                  <div style={{display:'flex',flexDirection:'column',gap:'8px'}}>
                    {patient.allergies.map(a => (
                      <div key={a} style={S.allergyChip}>
                        <span style={{fontSize:'1rem'}}>⚠️</span>
                        <span style={S.allergyName}>{a}</span>
                        <span style={S.allergyAvoid}>AVOID</span>
                      </div>
                    ))}
                  </div>
                ) : <p style={S.empty}>No known allergies recorded.</p>}

                {/* Conditions */}
                <h3 style={{...S.secTitle,marginTop:'20px'}}>Chronic Conditions</h3>
                <div style={{display:'flex',gap:'8px',flexWrap:'wrap'}}>
                  {['diabetes','hypertension','copd','ckd','asthma'].map(c => {
                    const has = patient[`has_${c}`] === true || (patient.pastDiagnoses||[]).some(d=>d.condition.toLowerCase().includes(c));
                    return has ? <span key={c} className="badge badge-amber">{c.toUpperCase()}</span> : null;
                  })}
                  {patient.pastDiagnoses?.filter(d=>d.status==='Ongoing').length === 0 && !['diabetes','hypertension','copd','ckd','asthma'].some(c=>patient[`has_${c}`]) && (
                    <p style={S.empty}>No chronic conditions recorded.</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ── EMR FLOW ── */}
          {activeTab === 'emrflow' && (
            <EMRFlowVisualizer
              steps={emrData?.steps || []}
              caseNumber={emrData?.caseNumber ?? 0}
              vitals={emrData?.vitals}
              emrData={emrData?.emrData}
              isLoading={false}
            />
          )}

          {/* ── DIAGNOSES ── */}
          {activeTab === 'diagnoses' && (
            <div>
              {patient.pastDiagnoses?.length > 0 ? (
                <div style={S.cardGrid}>
                  {patient.pastDiagnoses.map((d,i) => (
                    <div key={i} style={S.diagCard}>
                      <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',gap:'8px',marginBottom:'6px'}}>
                        <h4 style={{fontSize:'0.9rem',fontWeight:700,color:'#e8edf8',flex:1}}>{d.condition}</h4>
                        <span className={`badge ${d.status?.includes('Resolved')?'badge-green':'badge-amber'}`}>
                          {d.status?.includes('Resolved')?'Resolved':'Ongoing'}
                        </span>
                      </div>
                      <div style={{fontSize:'0.7rem',color:'#4a5a7a',fontFamily:"'JetBrains Mono',monospace",marginBottom:'4px'}}>Since {d.diagnosedYear}</div>
                      <div style={{fontSize:'0.75rem',color:'#8a9bbf'}}>{d.status}</div>
                    </div>
                  ))}
                </div>
              ) : <p style={S.empty}>No diagnoses recorded.</p>}
            </div>
          )}

          {/* ── MEDICATIONS ── */}
          {activeTab === 'medications' && (
            <div>
              <div style={S.allergyWarn}>
                <span>⚠️</span>
                <span>Allergic to: <strong style={{color:'#e74c3c'}}>{patient.allergies?.join(', ') || 'None recorded'}</strong></span>
              </div>
              {patient.currentMedications?.length > 0 ? (
                <div style={S.cardGrid}>
                  {patient.currentMedications.map((m,i) => (
                    <div key={i} style={S.medCard}>
                      <div style={S.medNum} className="mono">{String(i+1).padStart(2,'0')}</div>
                      <div style={{flex:1}}>
                        <div style={{fontSize:'0.9rem',fontWeight:700,color:'#e8edf8',marginBottom:'6px'}}>{m.name}</div>
                        <span className="badge badge-cyan">{m.dosage}</span>
                        <div style={{fontSize:'0.7rem',color:'#4a5a7a',marginTop:'6px'}}>Prescribed by {m.prescribedBy}</div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : <p style={S.empty}>No current medications recorded.</p>}
            </div>
          )}

          {/* ── HOSPITAL VISITS ── */}
          {activeTab === 'visits' && (
            <div style={{paddingLeft:'24px'}}>
              {patient.previousHospitalVisits?.length > 0 ? patient.previousHospitalVisits.map((v,i) => (
                <div key={i} style={S.timelineItem}>
                  <div style={S.timelineDot} />
                  {i < patient.previousHospitalVisits.length-1 && <div style={S.timelineLine} />}
                  <div style={S.visitCard}>
                    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'8px',flexWrap:'wrap',gap:'8px'}}>
                      <span style={{fontFamily:"'JetBrains Mono',monospace",fontSize:'0.75rem',color:'#22d3ee'}}>
                        {v.date ? new Date(v.date).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}) : 'N/A'}
                      </span>
                      <div style={{display:'flex',gap:'6px',flexWrap:'wrap'}}>
                        {v.severity && <span className={`badge ${v.severity==='high'?'badge-red':v.severity==='moderate'?'badge-amber':'badge-green'}`}>{v.severity}</span>}
                        {v.outcome  && <span className="badge badge-cyan">{v.outcome}</span>}
                      </div>
                    </div>
                    <div style={{fontWeight:700,color:'#e8edf8',marginBottom:'4px'}}>{v.hospital}</div>
                    <div style={{fontSize:'0.85rem',color:'#8a9bbf',marginBottom:'6px'}}>{v.reason}</div>
                    {v.diagnosis  && <div style={{fontSize:'0.78rem',color:'#8a9bbf',marginBottom:'4px'}}>Diagnosis: <strong style={{color:'#e8edf8'}}>{v.diagnosis}</strong></div>}
                    {v.procedure  && v.procedure !== '' && <div style={{fontSize:'0.75rem',color:'#4a5a7a'}}>Procedure: {v.procedure}</div>}
                    {v.prescription && v.prescription !== '' && <div style={{fontSize:'0.75rem',color:'#22d3ee',marginTop:'4px'}} className="mono">Rx: {v.prescription}</div>}
                    {v.notes      && <div style={{fontSize:'0.7rem',color:'#4a5a7a',marginTop:'6px',fontStyle:'italic'}}>{v.notes}</div>}
                    <div style={{fontSize:'0.7rem',color:'#4a5a7a',marginTop:'8px'}}>👨‍⚕️ {v.doctor}</div>
                  </div>
                </div>
              )) : <p style={S.empty}>No hospital visits recorded.</p>}
            </div>
          )}

          {/* ── X-RAY RECORDS ── */}
          {activeTab === 'xrays' && (
            <div>
              {patient.xrayRecords?.length > 0 ? (
                <div style={S.cardGrid}>
                  {patient.xrayRecords.map((x,i) => (
                    <div key={i} style={S.xrayCard}>
                      <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:'12px'}}>
                        <div style={{fontSize:'2rem'}}>🩻</div>
                        <span className={`badge ${x.label==='normal'?'badge-green':'badge-red'}`}>{x.label?.toUpperCase()}</span>
                      </div>
                      <div style={{fontSize:'0.88rem',fontWeight:700,color:'#e8edf8',marginBottom:'8px'}}>{x.modality} — {x.bodyPart?.toUpperCase()}</div>
                      <div style={{display:'flex',flexDirection:'column',gap:'5px'}}>
                        {[['X-Ray ID', x.xrayId], ['View', x.viewPosition], ['Acquired', x.acquiredAt]].map(([l,v]) => (
                          <div key={l} style={{display:'flex',justifyContent:'space-between',fontSize:'0.72rem'}}>
                            <span style={{color:'#4a5a7a'}}>{l}</span>
                            <span style={{color:'#e8edf8',fontFamily:"'JetBrains Mono',monospace"}}>{v}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : <p style={S.empty}>No X-ray records found.</p>}
            </div>
          )}

          {/* ── DOCTOR NOTES ── */}
          {activeTab === 'notes' && (
            <div style={S.section}>
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'16px'}}>
                <h3 style={S.secTitle}>Doctor Notes</h3>
                {!editMode
                  ? <button className="btn btn-ghost" onClick={() => setEditMode(true)}>✏️ Edit</button>
                  : <div style={{display:'flex',gap:'8px'}}>
                      <button className="btn btn-success" onClick={handleSaveNotes} disabled={saving}>
                        {saving ? <><span className="spinner" />Saving...</> : '💾 Save & Encrypt'}
                      </button>
                      <button className="btn btn-ghost" onClick={() => { setEditMode(false); setEditNotes(patient.doctorNotes||''); }}>Cancel</button>
                    </div>
                }
              </div>
              {saveMsg && <div className={`alert ${saveMsg.includes('failed')?'alert-error':'alert-success'} animate-fade-in`} style={{marginBottom:'12px'}}>{saveMsg}</div>}
              {editMode ? (
                <textarea
                  style={S.notesTextarea}
                  value={editNotes}
                  onChange={e => setEditNotes(e.target.value)}
                  placeholder="Enter clinical notes, observations, treatment plans..."
                  rows={10}
                />
              ) : (
                <div style={S.notesDisplay}>
                  {patient.doctorNotes || <span style={{color:'#4a5a7a',fontStyle:'italic'}}>No notes yet. Click Edit to add.</span>}
                </div>
              )}
              <div style={S.notesFooter} className="mono">
                🔐 Notes are encrypted with AES-256-CBC before storage
                {patient.updatedAt && ` · Last updated: ${new Date(patient.updatedAt).toLocaleString('en-IN')}`}
                {patient.updatedBy && ` by ${patient.updatedBy}`}
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

const S = {
  page:       { padding:'24px 0 64px', minHeight:'calc(100vh - 58px)' },
  centered:   { minHeight:'calc(100vh - 58px)', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:'12px', textAlign:'center' },
  loadTitle:  { fontSize:'1.1rem', fontWeight:700, color:'#e8edf8' },
  loadSub:    { fontSize:'0.75rem', color:'#4a5a7a' },
  topBar:     { display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'18px', flexWrap:'wrap', gap:'8px' },
  back:       { background:'none', border:'none', color:'#8a9bbf', cursor:'pointer', fontFamily:"'Syne',sans-serif", fontWeight:700, fontSize:'0.78rem', padding:0 },
  accessRow:  { display:'flex', alignItems:'center', gap:'8px', fontSize:'0.68rem', color:'#4a5a7a' },
  idCard:     { display:'flex', gap:'16px', alignItems:'flex-start', flexWrap:'wrap', background:'rgba(15,21,38,0.9)', border:'1px solid #2a3a5c', borderRadius:'16px', padding:'20px', marginBottom:'20px' },
  avatar:     { width:'68px', height:'68px', borderRadius:'14px', background:'linear-gradient(135deg,#0891b2,#22d3ee)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'1.5rem', fontWeight:800, color:'#0a0e1a', flexShrink:0 },
  patientMain:{ flex:1, minWidth:'200px' },
  patientName:{ fontSize:'1.4rem', fontWeight:800, color:'#e8edf8', marginBottom:'6px' },
  patientMeta:{ display:'flex', gap:'8px', fontSize:'0.75rem', color:'#8a9bbf', marginBottom:'10px', flexWrap:'wrap', alignItems:'center' },
  tagRow:     { display:'flex', gap:'8px', flexWrap:'wrap', alignItems:'center' },
  bloodTag:   { fontWeight:800, fontSize:'0.95rem', background:'rgba(0,0,0,0.3)', padding:'3px 10px', borderRadius:'8px', border:'1px solid rgba(255,255,255,0.07)' },
  confBox:    { background:'rgba(22,29,50,0.8)', border:'1px solid #2a3a5c', borderRadius:'10px', padding:'12px', minWidth:'120px', textAlign:'center', flexShrink:0 },
  confLabel:  { fontSize:'0.52rem', fontWeight:700, letterSpacing:'0.08em', color:'#4a5a7a', marginBottom:'6px' },
  confScore:  { fontSize:'1.8rem', fontWeight:800, lineHeight:1, marginBottom:'6px' },
  confBar:    { height:'3px', background:'#1e2a45', borderRadius:'2px', marginBottom:'6px', overflow:'hidden' },
  confFill:   { height:'100%', borderRadius:'2px', transition:'width 1s ease' },
  confMethod: { fontSize:'0.58rem', color:'#8a9bbf', letterSpacing:'0.06em' },
  encBox:     { background:'rgba(16,185,129,0.06)', border:'1px solid rgba(16,185,129,0.15)', borderRadius:'10px', padding:'12px', minWidth:'140px', flexShrink:0 },
  encLabel:   { fontSize:'0.58rem', fontWeight:800, letterSpacing:'0.08em', color:'#10b981', marginBottom:'6px' },
  encValue:   { fontSize:'0.85rem', fontWeight:800, color:'#e8edf8', marginBottom:'4px' },
  encSub:     { fontSize:'0.6rem', color:'#4a5a7a', marginTop:'2px' },
  emergBox:   { background:'rgba(231,76,60,0.06)', border:'1px solid rgba(231,76,60,0.15)', borderRadius:'10px', padding:'12px', minWidth:'160px', flexShrink:0 },
  emergLabel: { fontSize:'0.55rem', fontWeight:800, letterSpacing:'0.1em', color:'#e74c3c', marginBottom:'6px' },
  emergName:  { fontWeight:700, color:'#e8edf8', marginBottom:'2px', fontSize:'0.85rem' },
  emergRel:   { fontSize:'0.72rem', color:'#8a9bbf', marginBottom:'6px' },
  emergPhone: { color:'#22d3ee', fontSize:'0.75rem', fontFamily:"'JetBrains Mono',monospace", textDecoration:'none' },
  tabBar:     { display:'flex', gap:'3px', marginBottom:'18px', background:'rgba(15,21,38,0.6)', padding:'4px', borderRadius:'10px', flexWrap:'wrap' },
  tabBtn:     { background:'transparent', border:'none', color:'#8a9bbf', padding:'7px 14px', borderRadius:'7px', cursor:'pointer', fontFamily:"'Syne',sans-serif", fontWeight:700, fontSize:'0.72rem', transition:'all 0.2s', textTransform:'uppercase', letterSpacing:'0.04em', display:'flex', alignItems:'center', gap:'6px' },
  tabActive:  { background:'rgba(8,145,178,0.15)', color:'#22d3ee' },
  tabDot:     { width:'6px', height:'6px', borderRadius:'50%' },
  twoCol:     { display:'grid', gridTemplateColumns:'1fr 1fr', gap:'18px' },
  section:    { background:'rgba(15,21,38,0.8)', border:'1px solid #1e2a45', borderRadius:'12px', padding:'18px' },
  secTitle:   { fontSize:'0.7rem', fontWeight:800, textTransform:'uppercase', letterSpacing:'0.08em', color:'#8a9bbf', marginBottom:'14px' },
  infoList:   { display:'flex', flexDirection:'column', gap:'8px' },
  infoRow:    { display:'flex', justifyContent:'space-between', alignItems:'center', borderBottom:'1px solid #1e2a45', paddingBottom:'7px' },
  infoLabel:  { fontSize:'0.72rem', color:'#4a5a7a', fontWeight:600 },
  infoValue:  { fontSize:'0.75rem', color:'#e8edf8', textAlign:'right', maxWidth:'55%', wordBreak:'break-all' },
  allergyChip:{ display:'flex', alignItems:'center', gap:'10px', background:'rgba(231,76,60,0.07)', border:'1px solid rgba(231,76,60,0.2)', borderRadius:'8px', padding:'8px 12px' },
  allergyName:{ flex:1, fontWeight:700, color:'#fca5a5', fontSize:'0.85rem' },
  allergyAvoid:{ fontSize:'0.55rem', fontWeight:800, letterSpacing:'0.1em', color:'#e74c3c', background:'rgba(231,76,60,0.15)', padding:'2px 6px', borderRadius:'4px' },
  allergyWarn:{ display:'flex', alignItems:'center', gap:'10px', background:'rgba(231,76,60,0.07)', border:'1px solid rgba(231,76,60,0.2)', borderRadius:'8px', padding:'10px 14px', marginBottom:'14px', fontSize:'0.85rem', color:'#fca5a5' },
  cardGrid:   { display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(260px,1fr))', gap:'12px' },
  diagCard:   { background:'rgba(15,21,38,0.8)', border:'1px solid #1e2a45', borderRadius:'10px', padding:'14px' },
  medCard:    { display:'flex', gap:'12px', background:'rgba(15,21,38,0.8)', border:'1px solid #1e2a45', borderRadius:'10px', padding:'14px', alignItems:'flex-start' },
  medNum:     { fontSize:'1.1rem', fontWeight:800, color:'#2a3a5c', flexShrink:0, lineHeight:1 },
  xrayCard:   { background:'rgba(15,21,38,0.8)', border:'1px solid #1e2a45', borderRadius:'10px', padding:'16px' },
  timelineItem:{ position:'relative', paddingBottom:'18px' },
  timelineDot: { position:'absolute', left:'-28px', top:'14px', width:'10px', height:'10px', borderRadius:'50%', background:'#22d3ee', border:'2px solid #0a0e1a', boxShadow:'0 0 8px rgba(34,211,238,0.4)' },
  timelineLine:{ position:'absolute', left:'-24px', top:'22px', bottom:0, width:'2px', background:'#1e2a45' },
  visitCard:  { background:'rgba(15,21,38,0.8)', border:'1px solid #1e2a45', borderRadius:'10px', padding:'14px' },
  notesTextarea:{ width:'100%', minHeight:'200px', background:'rgba(22,29,50,0.8)', border:'1px solid #2a3a5c', borderRadius:'8px', padding:'12px', color:'#e8edf8', fontFamily:"'Syne',sans-serif", fontSize:'0.875rem', lineHeight:1.6, resize:'vertical' },
  notesDisplay: { background:'rgba(22,29,50,0.4)', border:'1px solid #1e2a45', borderRadius:'8px', padding:'14px', fontSize:'0.875rem', color:'#e8edf8', lineHeight:1.7, minHeight:'120px', whiteSpace:'pre-wrap' },
  notesFooter:  { marginTop:'10px', fontSize:'0.65rem', color:'#4a5a7a' },
  empty:      { color:'#4a5a7a', fontSize:'0.875rem', fontStyle:'italic', padding:'8px 0' }
};

export default MedicalHistory;
