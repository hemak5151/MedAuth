/**
 * EMRFlowVisualizer Component
 * Shows animated step-by-step visual of which systems are being checked
 * (HIS → CC → GC → IoT → Physician) based on the 4 flowchart cases
 */

import React, { useEffect, useState } from 'react';

const SYSTEM_CONFIG = {
  AUTH:      { label: 'Authentication',          icon: '🔐', color: '#22d3ee' },
  HIS:       { label: 'Hospital Info System',    icon: '🏥', color: '#10b981' },
  CC:        { label: 'Community Cloud',         icon: '☁️',  color: '#22d3ee' },
  GC:        { label: 'Global Cloud',            icon: '🌐', color: '#a78bfa' },
  IOT:       { label: 'IoT Bracelet',            icon: '⌚', color: '#f59e0b' },
  PC:        { label: 'Patient Controller',      icon: '💻', color: '#8a9bbf' },
  PHYSICIAN: { label: 'Physician',               icon: '👨‍⚕️', color: '#e74c3c' }
};

const STATUS_STYLE = {
  checking:   { color: '#f59e0b', bg: 'rgba(245,158,11,0.1)',  border: 'rgba(245,158,11,0.3)',  label: 'CHECKING'   },
  found:      { color: '#10b981', bg: 'rgba(16,185,129,0.1)', border: 'rgba(16,185,129,0.3)', label: 'FOUND'      },
  not_found:  { color: '#e74c3c', bg: 'rgba(231,76,60,0.1)',  border: 'rgba(231,76,60,0.3)',  label: 'NOT FOUND'  },
  creating:   { color: '#a78bfa', bg: 'rgba(167,139,250,0.1)',border: 'rgba(167,139,250,0.3)',label: 'CREATING'   },
  collecting: { color: '#22d3ee', bg: 'rgba(34,211,238,0.1)', border: 'rgba(34,211,238,0.3)', label: 'COLLECTING' },
  done:       { color: '#10b981', bg: 'rgba(16,185,129,0.1)', border: 'rgba(16,185,129,0.3)', label: 'DONE'       }
};

const CASE_INFO = {
  0: { title: 'Case 0 — New Patient',              color: '#f59e0b', desc: 'No EMR found anywhere. Creating new record in HIS.' },
  1: { title: 'Case 1 — Local EMR Found',          color: '#10b981', desc: 'EMR found in current hospital. Retrieving local records.' },
  2: { title: 'Case 2 — External EMR Only',        color: '#22d3ee', desc: 'No local EMR. Collecting records from other hospitals via Community Cloud.' },
  3: { title: 'Case 3 — Full History Available',   color: '#a78bfa', desc: 'EMR found locally and in other hospitals. Merging complete history.' }
};

const EMRFlowVisualizer = ({ steps = [], caseNumber, vitals, emrData, isLoading }) => {
  const [visibleSteps, setVisibleSteps] = useState([]);

  // Animate steps appearing one by one
  useEffect(() => {
    setVisibleSteps([]);
    if (!steps || steps.length === 0) return;
    steps.forEach((step, i) => {
      setTimeout(() => {
        setVisibleSteps(prev => [...prev, step]);
      }, i * 350);
    });
  }, [steps]);

  const caseInfo = CASE_INFO[caseNumber] || CASE_INFO[0];

  return (
    <div style={S.container}>
      {/* Case header */}
      <div style={{ ...S.caseHeader, borderColor: `${caseInfo.color}30`, background: `${caseInfo.color}08` }}>
        <div style={{ ...S.caseDot, background: caseInfo.color }} />
        <div style={S.caseContent}>
          <div style={{ ...S.caseTitle, color: caseInfo.color }}>{caseInfo.title}</div>
          <div style={S.caseDesc}>{caseInfo.desc}</div>
        </div>
        <div style={{ ...S.caseBadge, color: caseInfo.color, borderColor: `${caseInfo.color}40`, background: `${caseInfo.color}10` }}>
          CASE {caseNumber}
        </div>
      </div>

      {/* Loading state */}
      {isLoading && (
        <div style={S.loadingRow}>
          <span className="spinner" />
          <span style={S.loadingText}>Resolving EMR — checking hospital systems...</span>
        </div>
      )}

      {/* Step-by-step flow */}
      {visibleSteps.length > 0 && (
        <div style={S.stepsSection}>
          <div style={S.stepsLabel}>EMR Resolution Flow</div>
          <div style={S.stepsList}>
            {visibleSteps.map((step, i) => {
              const sys    = SYSTEM_CONFIG[step.system] || SYSTEM_CONFIG.PC;
              const status = STATUS_STYLE[step.status]  || STATUS_STYLE.done;
              return (
                <div key={step.id || i} style={S.stepRow} className="animate-slide-in">
                  {/* Connector line */}
                  {i < visibleSteps.length - 1 && <div style={S.connector} />}

                  {/* System icon */}
                  <div style={{ ...S.stepIcon, borderColor: `${sys.color}40`, background: `${sys.color}10` }}>
                    <span style={{ fontSize: '1rem' }}>{sys.icon}</span>
                  </div>

                  {/* Step content */}
                  <div style={S.stepContent}>
                    <div style={S.stepTop}>
                      <span style={{ ...S.sysLabel, color: sys.color }}>{sys.label}</span>
                      <span style={{ ...S.statusBadge, color: status.color, background: status.bg, border: `1px solid ${status.border}` }}>
                        {status.label}
                      </span>
                    </div>
                    <div style={S.stepAction}>{step.action}</div>
                    {step.detail && <div style={S.stepDetail} className="mono">{step.detail}</div>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Vitals panel */}
      {vitals && (
        <div style={S.vitalsPanel}>
          <div style={S.vitalsLabel}>⌚ IoT Vital Signs</div>
          <div style={S.vitalsGrid}>
            {[
              { label: 'Heart Rate',   value: `${vitals.heartRate} bpm`,  color: '#e74c3c', icon: '❤️' },
              { label: 'Blood Press.', value: vitals.bloodPressure,       color: '#22d3ee', icon: '🩺' },
              { label: 'SpO2',         value: `${vitals.oxygenSat}%`,     color: '#10b981', icon: '💉' },
              { label: 'Temp.',        value: `${vitals.temperature}°C`,  color: '#f59e0b', icon: '🌡️' }
            ].map(v => (
              <div key={v.label} style={S.vitalCard}>
                <span style={S.vitalIcon}>{v.icon}</span>
                <span style={{ ...S.vitalValue, color: v.color }} className="mono">{v.value}</span>
                <span style={S.vitalLabel}>{v.label}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* EMR source info */}
      {emrData && (
        <div style={S.emrSourcePanel}>
          <div style={S.emrSourceLabel}>EMR Source</div>
          <div style={S.emrSourceRow}>
            <span style={S.emrSourceTag} className="mono">{emrData.source}</span>
            {emrData.isNew && <span className="badge badge-amber">NEW RECORD</span>}
            {emrData.collectedEMRs && (
              <span className="badge badge-cyan">{emrData.collectedEMRs.length} External EMR(s) Collected</span>
            )}
            {emrData.ccHospitals && emrData.ccHospitals.map(h => (
              <span key={h} style={S.hospitalTag}>{h}</span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

const S = {
  container:    { display:'flex', flexDirection:'column', gap:'14px' },
  caseHeader:   { display:'flex', alignItems:'center', gap:'14px', padding:'14px 16px', borderRadius:'10px', border:'1px solid' },
  caseDot:      { width:'10px', height:'10px', borderRadius:'50%', flexShrink:0 },
  caseContent:  { flex:1 },
  caseTitle:    { fontSize:'0.9rem', fontWeight:800, marginBottom:'2px' },
  caseDesc:     { fontSize:'0.75rem', color:'#8a9bbf', lineHeight:1.4 },
  caseBadge:    { fontSize:'0.6rem', fontWeight:800, letterSpacing:'0.08em', padding:'4px 10px', borderRadius:'99px', border:'1px solid', flexShrink:0 },
  loadingRow:   { display:'flex', alignItems:'center', gap:'10px', padding:'12px', background:'rgba(22,29,50,0.5)', borderRadius:'8px' },
  loadingText:  { fontSize:'0.8rem', color:'#8a9bbf' },
  stepsSection: { background:'rgba(15,21,38,0.7)', border:'1px solid #1e2a45', borderRadius:'10px', padding:'16px' },
  stepsLabel:   { fontSize:'0.65rem', fontWeight:800, letterSpacing:'0.08em', color:'#4a5a7a', textTransform:'uppercase', marginBottom:'14px' },
  stepsList:    { display:'flex', flexDirection:'column', gap:'0' },
  stepRow:      { display:'flex', gap:'12px', position:'relative', paddingBottom:'12px', alignItems:'flex-start' },
  connector:    { position:'absolute', left:'19px', top:'38px', bottom:0, width:'2px', background:'#1e2a45' },
  stepIcon:     { width:'38px', height:'38px', borderRadius:'8px', border:'1px solid', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, zIndex:1, background:'#0f1526' },
  stepContent:  { flex:1, paddingTop:'4px' },
  stepTop:      { display:'flex', alignItems:'center', gap:'8px', marginBottom:'3px', flexWrap:'wrap' },
  sysLabel:     { fontSize:'0.72rem', fontWeight:800, letterSpacing:'0.04em' },
  statusBadge:  { fontSize:'0.58rem', fontWeight:800, padding:'2px 7px', borderRadius:'4px', letterSpacing:'0.06em' },
  stepAction:   { fontSize:'0.8rem', color:'#e8edf8', fontWeight:600, marginBottom:'2px' },
  stepDetail:   { fontSize:'0.68rem', color:'#4a5a7a', lineHeight:1.5 },
  vitalsPanel:  { background:'rgba(231,76,60,0.05)', border:'1px solid rgba(231,76,60,0.15)', borderRadius:'10px', padding:'14px' },
  vitalsLabel:  { fontSize:'0.65rem', fontWeight:800, letterSpacing:'0.08em', color:'#e74c3c', textTransform:'uppercase', marginBottom:'12px' },
  vitalsGrid:   { display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:'8px' },
  vitalCard:    { display:'flex', flexDirection:'column', alignItems:'center', gap:'4px', background:'rgba(22,29,50,0.6)', borderRadius:'8px', padding:'10px 6px' },
  vitalIcon:    { fontSize:'1.1rem' },
  vitalValue:   { fontSize:'0.85rem', fontWeight:800 },
  vitalLabel:   { fontSize:'0.58rem', color:'#4a5a7a', textTransform:'uppercase', letterSpacing:'0.06em', textAlign:'center' },
  emrSourcePanel:{ background:'rgba(22,29,50,0.5)', border:'1px solid #1e2a45', borderRadius:'8px', padding:'12px 14px' },
  emrSourceLabel:{ fontSize:'0.62rem', fontWeight:800, letterSpacing:'0.08em', color:'#4a5a7a', textTransform:'uppercase', marginBottom:'8px' },
  emrSourceRow: { display:'flex', alignItems:'center', gap:'8px', flexWrap:'wrap' },
  emrSourceTag: { fontSize:'0.72rem', color:'#22d3ee', background:'rgba(34,211,238,0.08)', padding:'3px 10px', borderRadius:'6px', border:'1px solid rgba(34,211,238,0.2)' },
  hospitalTag:  { fontSize:'0.68rem', color:'#a78bfa', background:'rgba(167,139,250,0.08)', padding:'2px 8px', borderRadius:'4px', border:'1px solid rgba(167,139,250,0.2)' }
};

export default EMRFlowVisualizer;
