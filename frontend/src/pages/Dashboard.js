import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../services/AuthContext';
import { getAccessLogs, getPatientList } from '../services/api';

const Dashboard = () => {
  const { doctor, clearPatientAuth, encryptionInfo } = useAuth();
  const navigate   = useNavigate();
  const [logs,     setLogs]     = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading,  setLoading]  = useState(true);

  useEffect(() => {
    clearPatientAuth();
    Promise.all([fetchLogs(), fetchPatients()]).finally(() => setLoading(false));
  }, []);

  const fetchLogs     = async () => { try { const d = await getAccessLogs();   setLogs(d.logs?.slice(0,8)||[]); } catch {} };
  const fetchPatients = async () => { try { const d = await getPatientList();  setPatients(d.patients||[]); } catch {} };

  const getBadge = (type) => {
    if (type?.includes('SUCCESS'))  return { color:'#10b981', bg:'rgba(16,185,129,0.1)', label:'SUCCESS'  };
    if (type?.includes('FAILED'))   return { color:'#f59e0b', bg:'rgba(245,158,11,0.1)', label:'FAILED'   };
    if (type?.includes('BLOCKED'))  return { color:'#e74c3c', bg:'rgba(231,76,60,0.1)',  label:'BLOCKED'  };
    if (type?.includes('DECRYPT'))  return { color:'#22d3ee', bg:'rgba(34,211,238,0.1)', label:'DECRYPT'  };
    if (type?.includes('ENCRYPT'))  return { color:'#a78bfa', bg:'rgba(167,139,250,0.1)',label:'ENCRYPT'  };
    return { color:'#8a9bbf', bg:'rgba(138,155,191,0.1)', label:'EVENT' };
  };

  const caseCounts = [0,1,2,3].map(c => ({
    case: c, count: patients.filter(p => p.emrCase === c).length,
    colors: ['#f59e0b','#10b981','#22d3ee','#a78bfa'],
    labels: ['New Patient','Local EMR','External EMR','Merged EMR']
  }));

  const greeting = () => { const h = new Date().getHours(); return h<12?'Morning':h<17?'Afternoon':'Evening'; };

  return (
    <div style={S.page}>
      <div className="container">
        {/* Header */}
        <div style={S.header} className="animate-fade-up">
          <div>
            <h1 style={S.title}>Good {greeting()},<br /><span style={S.name}>{doctor?.name}</span></h1>
            <p style={S.sub}>Emergency Authentication System active. AES-256 session running.</p>
          </div>
          <button className="btn btn-emergency btn-lg" onClick={() => navigate('/authenticate')}>
            🚨 Authenticate Patient
          </button>
        </div>

        {/* Stats row */}
        <div style={S.statsRow} className="animate-fade-up">
          {[
            { label:'Total Patients',   value: patients.length || '60',   color:'#22d3ee', icon:'👥' },
            { label:'Encryption',       value:'AES-256',                   color:'#10b981', icon:'🔐' },
            { label:'Session',          value:'ACTIVE',                    color:'#e74c3c', icon:'⚡' },
            { label:'Session Expiry',   value:'~2h',                      color:'#f59e0b', icon:'⏱' }
          ].map(s => (
            <div key={s.label} style={S.statCard}>
              <div style={S.statIcon}>{s.icon}</div>
              <div style={{...S.statVal, color: s.color}}>{s.value}</div>
              <div style={S.statLabel}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* EMR case distribution */}
        <div style={S.emrRow} className="animate-fade-up">
          <div style={S.sectionHdr}>
            <h2 style={S.sectionTitle}>EMR Case Distribution</h2>
            <span style={S.sectionSub}>From {patients.length} patients in dataset</span>
          </div>
          <div style={S.caseGrid}>
            {caseCounts.map(c => (
              <div key={c.case} style={{...S.caseCard, borderColor:`${c.colors[c.case]}25`}}>
                <div style={{...S.caseNum, color: c.colors[c.case]}}>Case {c.case}</div>
                <div style={{...S.caseCount, color: c.colors[c.case]}}>{c.count}</div>
                <div style={S.caseLabel}>{c.labels[c.case]}</div>
                <div style={{...S.caseBar, background:`${c.colors[c.case]}15`}}>
                  <div style={{height:'100%', width:`${patients.length>0?(c.count/patients.length)*100:25}%`, background: c.colors[c.case], borderRadius:'2px', transition:'width 1s ease'}} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div style={S.twoCol}>
          {/* Encryption info */}
          <div style={S.panel}>
            <div style={S.sectionHdr}>
              <h2 style={S.sectionTitle}>🔐 Encryption Details</h2>
            </div>
            <div style={S.encList}>
              {[
                ['Algorithm',      'AES-256-CBC'],
                ['Key Derivation', 'SHA-256(MASTER + DoctorID)'],
                ['IV',             '16-byte random per record'],
                ['Storage',        'Encrypted at rest in db.json'],
                ['Session Key',    `Unique to ${doctor?.name}`],
                ['Token Expiry',   '2h Doctor · 30min Patient'],
                ['Failed Attempts','Blocked after 5 tries'],
                ['Audit',          'Every access logged'],
              ].map(([k,v]) => (
                <div key={k} style={S.encRow}>
                  <span style={S.encKey}>{k}</span>
                  <span style={S.encVal} className="mono">{v}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Recent activity */}
          <div style={S.panel}>
            <div style={S.sectionHdr}>
              <h2 style={S.sectionTitle}>Recent Activity</h2>
              <button style={S.viewAll} onClick={() => navigate('/logs')}>View all →</button>
            </div>
            {loading ? (
              <div style={{display:'flex',alignItems:'center',gap:'8px',color:'#8a9bbf',fontSize:'0.8rem',padding:'16px 0'}}>
                <span className="spinner" /> Loading...
              </div>
            ) : logs.length === 0 ? (
              <p style={{color:'#4a5a7a',fontSize:'0.8rem',padding:'16px 0'}}>No activity yet.</p>
            ) : (
              <div style={S.logList}>
                {logs.map((log,i) => {
                  const b = getBadge(log.type);
                  return (
                    <div key={log.id||i} style={S.logRow}>
                      <span style={{...S.logBadge, color:b.color, background:b.bg}}>{b.label}</span>
                      <div style={{flex:1,minWidth:0}}>
                        <div style={S.logType} className="mono">{log.type?.replace(/_/g,' ')}</div>
                        {(log.patientName||log.doctorName) && (
                          <div style={S.logMeta}>{log.patientName||''}{log.doctorName?` · ${log.doctorName}`:''}</div>
                        )}
                      </div>
                      <div style={S.logTime} className="mono">
                        {log.timestamp ? new Date(log.timestamp).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'}) : ''}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const S = {
  page:       { padding:'28px 0 64px', minHeight:'calc(100vh - 58px)' },
  header:     { display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:'28px', gap:'20px', flexWrap:'wrap' },
  title:      { fontSize:'1.7rem', fontWeight:800, color:'#e8edf8', lineHeight:1.2, marginBottom:'8px' },
  name:       { color:'#22d3ee' },
  sub:        { color:'#8a9bbf', fontSize:'0.85rem', maxWidth:'480px' },
  statsRow:   { display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:'12px', marginBottom:'24px' },
  statCard:   { background:'rgba(15,21,38,0.8)', border:'1px solid #1e2a45', borderRadius:'12px', padding:'16px', textAlign:'center' },
  statIcon:   { fontSize:'1.3rem', marginBottom:'8px' },
  statVal:    { fontSize:'0.95rem', fontWeight:800, marginBottom:'4px' },
  statLabel:  { fontSize:'0.62rem', color:'#4a5a7a', textTransform:'uppercase', letterSpacing:'0.06em', fontWeight:600 },
  emrRow:     { background:'rgba(15,21,38,0.8)', border:'1px solid #1e2a45', borderRadius:'12px', padding:'18px', marginBottom:'20px' },
  sectionHdr: { display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'14px' },
  sectionTitle:{ fontSize:'0.8rem', fontWeight:800, textTransform:'uppercase', letterSpacing:'0.06em', color:'#e8edf8' },
  sectionSub: { fontSize:'0.7rem', color:'#4a5a7a' },
  caseGrid:   { display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:'10px' },
  caseCard:   { background:'rgba(22,29,50,0.6)', border:'1px solid', borderRadius:'10px', padding:'14px' },
  caseNum:    { fontSize:'0.62rem', fontWeight:800, letterSpacing:'0.08em', textTransform:'uppercase', marginBottom:'4px' },
  caseCount:  { fontSize:'1.6rem', fontWeight:800, lineHeight:1, marginBottom:'4px' },
  caseLabel:  { fontSize:'0.68rem', color:'#8a9bbf', marginBottom:'10px' },
  caseBar:    { height:'4px', borderRadius:'2px', overflow:'hidden' },
  twoCol:     { display:'grid', gridTemplateColumns:'1fr 1fr', gap:'16px' },
  panel:      { background:'rgba(15,21,38,0.8)', border:'1px solid #1e2a45', borderRadius:'12px', padding:'18px' },
  encList:    { display:'flex', flexDirection:'column', gap:'8px' },
  encRow:     { display:'flex', justifyContent:'space-between', alignItems:'center', borderBottom:'1px solid #1e2a45', paddingBottom:'7px' },
  encKey:     { fontSize:'0.72rem', color:'#4a5a7a', fontWeight:600 },
  encVal:     { fontSize:'0.7rem', color:'#10b981' },
  viewAll:    { background:'none', border:'none', color:'#22d3ee', cursor:'pointer', fontFamily:"'Syne',sans-serif", fontWeight:700, fontSize:'0.75rem' },
  logList:    { display:'flex', flexDirection:'column', gap:'7px' },
  logRow:     { display:'flex', alignItems:'center', gap:'8px', padding:'7px', background:'rgba(22,29,50,0.4)', borderRadius:'6px' },
  logBadge:   { fontSize:'0.52rem', fontWeight:800, letterSpacing:'0.06em', textTransform:'uppercase', padding:'2px 6px', borderRadius:'4px', flexShrink:0 },
  logType:    { fontSize:'0.68rem', color:'#8a9bbf', textTransform:'uppercase' },
  logMeta:    { fontSize:'0.62rem', color:'#4a5a7a', marginTop:'1px' },
  logTime:    { fontSize:'0.62rem', color:'#4a5a7a', flexShrink:0 }
};

export default Dashboard;
