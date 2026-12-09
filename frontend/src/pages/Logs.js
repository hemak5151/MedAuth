import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getBlockchain, getAccessLogs } from '../services/api';

const Logs = () => {
  const [logs,       setLogs]       = useState([]);
  const [chain,      setChain]      = useState([]);
  const [stats,      setStats]      = useState(null);
  const [validation, setValidation] = useState(null);
  const [loading,    setLoading]    = useState(true);
  const [activeTab,  setActiveTab]  = useState('logs');
  const [logFilter,  setLogFilter]  = useState('ALL');
  const navigate = useNavigate();

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [logData, chainData] = await Promise.all([getAccessLogs(), getBlockchain()]);
      setLogs(logData.logs || []);
      setChain(chainData.chain || []);
      setStats(chainData.stats || null);
      setValidation(chainData.validation || null);
    } catch {}
    finally { setLoading(false); }
  };

  const LOG_FILTERS = ['ALL','SUCCESS','FAILED','BLOCKED','ACCESSED','UPDATED','CREATED'];
  const filteredLogs = logFilter === 'ALL' ? logs : logs.filter(l => l.type?.includes(logFilter));

  const getBadge = (type) => {
    if (type?.includes('SUCCESS') || type?.includes('ACCESSED') || type?.includes('CREATED')) return { color:'#10b981', bg:'rgba(16,185,129,0.1)', label:'OK' };
    if (type?.includes('FAILED'))   return { color:'#f59e0b', bg:'rgba(245,158,11,0.1)',  label:'FAIL'    };
    if (type?.includes('BLOCKED'))  return { color:'#e74c3c', bg:'rgba(231,76,60,0.1)',   label:'BLOCKED' };
    if (type?.includes('UPDATED'))  return { color:'#a78bfa', bg:'rgba(167,139,250,0.1)', label:'UPDATE'  };
    if (type?.includes('SESSION'))  return { color:'#22d3ee', bg:'rgba(34,211,238,0.1)',  label:'SESSION' };
    return { color:'#8a9bbf', bg:'rgba(138,155,191,0.1)', label:'EVENT' };
  };

  const getBlockBadge = (type) => {
    if (type === 'GENESIS')           return { color:'#f59e0b', label:'GENESIS'   };
    if (type?.includes('INTEGRITY'))  return { color:'#a78bfa', label:'INTEGRITY' };
    if (type?.includes('SESSION'))    return { color:'#22d3ee', label:'SESSION'   };
    if (type?.includes('AUTH'))       return { color:'#10b981', label:'AUTH'      };
    if (type?.includes('RECORD'))     return { color:'#10b981', label:'RECORD'    };
    return { color:'#8a9bbf', label:'EVENT' };
  };

  return (
    <div style={S.page}>
      <div className="container">
        <div style={S.header}>
          <div>
            <button style={S.back} onClick={() => navigate('/dashboard')}>← Dashboard</button>
            <h1 style={S.title}>Audit & Blockchain</h1>
            <p style={S.sub}>Tamper-proof access logs and blockchain integrity chain.</p>
          </div>
          <button className="btn btn-ghost" onClick={fetchAll}>↻ Refresh</button>
        </div>

        {/* Blockchain stats */}
        {stats && (
          <div style={S.statsRow}>
            {[
              { label:'Total Blocks',    value: stats.totalBlocks,      color:'#22d3ee' },
              { label:'Chain Integrity', value: validation?.valid ? '✓ VALID' : '⚠ TAMPERED', color: validation?.valid ? '#10b981' : '#e74c3c' },
              { label:'Integrity Events',value: stats.integrityEvents,  color:'#a78bfa' },
              { label:'Access Events',   value: stats.accessEvents,     color:'#10b981' },
              { label:'Auth Events',     value: stats.authEvents,       color:'#f59e0b' }
            ].map(s => (
              <div key={s.label} style={S.statCard}>
                <div style={{ ...S.statVal, color: s.color }}>{s.value}</div>
                <div style={S.statLabel}>{s.label}</div>
              </div>
            ))}
          </div>
        )}

        {/* Tamper alert */}
        {validation && !validation.valid && (
          <div className="alert alert-error animate-fade-in" style={{marginBottom:'16px',fontSize:'0.875rem'}}>
            ⚠️ BLOCKCHAIN TAMPER DETECTED at block {validation.tamperedBlock}! Audit chain has been compromised. {validation.errors?.join('. ')}
          </div>
        )}

        {/* Tabs */}
        <div style={S.tabBar}>
          {['logs', 'blockchain'].map(t => (
            <button key={t} style={{ ...S.tabBtn, ...(activeTab === t ? S.tabActive : {}) }}
              onClick={() => setActiveTab(t)}>
              {t === 'logs' ? '📋 Access Logs' : '⛓️ Blockchain'}
            </button>
          ))}
        </div>

        {loading ? (
          <div style={S.loading}><span className="spinner" /> Loading...</div>
        ) : activeTab === 'logs' ? (
          <>
            {/* Log filters */}
            <div style={S.filterBar}>
              {LOG_FILTERS.map(f => (
                <button key={f} style={{ ...S.filterBtn, ...(logFilter === f ? S.filterActive : {}) }}
                  onClick={() => setLogFilter(f)}>{f}</button>
              ))}
              <span style={S.count} className="mono">{filteredLogs.length} records</span>
            </div>

            {filteredLogs.length === 0 ? (
              <div style={S.empty}>No entries. Authenticate a patient to generate logs.</div>
            ) : (
              <div style={S.table}>
                <div style={S.thead}>
                  <span>Time</span><span>Event</span><span>Patient</span><span>Doctor</span><span>Method</span><span>Case</span><span>Integrity</span>
                </div>
                {filteredLogs.map((log, i) => {
                  const b = getBadge(log.type);
                  return (
                    <div key={log.id || i} style={S.trow}>
                      <span style={S.mono}>{log.timestamp ? new Date(log.timestamp).toLocaleString('en-IN', { day:'2-digit', month:'short', hour:'2-digit', minute:'2-digit' }) : '—'}</span>
                      <span style={{display:'flex',flexDirection:'column',gap:'2px'}}>
                        <span style={{...S.typeBadge, color:b.color, background:b.bg}}>{b.label}</span>
                        <span style={S.typeText} className="mono">{log.type?.replace(/_/g,' ')}</span>
                      </span>
                      <span style={S.cellVal}>{log.patientName || '—'}</span>
                      <span style={S.cellVal}>{log.doctorName  || '—'}</span>
                      <span style={S.mono}>{(log.method || log.authMethod || '—').toUpperCase()}</span>
                      <span style={{ ...S.mono, color: ['#f59e0b','#10b981','#22d3ee','#a78bfa'][log.emrCase] || '#8a9bbf' }}>
                        {log.emrCase !== undefined ? `Case ${log.emrCase}` : '—'}
                      </span>
                      <span style={{ ...S.mono, color: log.integrityStatus === 'verified' ? '#10b981' : log.integrityStatus === 'chain_tampered' ? '#e74c3c' : '#4a5a7a', fontSize:'0.62rem' }}>
                        {log.integrityStatus || '—'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        ) : (
          /* Blockchain view */
          <div>
            {chain.length === 0 ? (
              <div style={S.empty}>No blocks yet. Login and access a patient record to generate blocks.</div>
            ) : (
              <div style={S.chainList}>
                {chain.map((block, i) => {
                  const bb = getBlockBadge(block.data?.type);
                  return (
                    <div key={block.index} style={S.blockCard}>
                      <div style={S.blockHeader}>
                        <div style={S.blockIndex} className="mono">#{block.index}</div>
                        <span style={{ ...S.blockTypeBadge, color: bb.color, borderColor: `${bb.color}30`, background: `${bb.color}10` }}>{bb.label}</span>
                        <div style={S.blockTime} className="mono">
                          {block.timestamp ? new Date(block.timestamp).toLocaleString('en-IN', { day:'2-digit', month:'short', hour:'2-digit', minute:'2-digit', second:'2-digit' }) : ''}
                        </div>
                      </div>

                      <div style={S.blockHashes}>
                        <div style={S.hashRow}>
                          <span style={S.hashLabel}>Hash</span>
                          <span style={S.hashVal} className="mono">{block.hash?.slice(0, 32)}...</span>
                        </div>
                        <div style={S.hashRow}>
                          <span style={S.hashLabel}>Prev</span>
                          <span style={{ ...S.hashVal, color:'#4a5a7a' }} className="mono">
                            {block.previousHash?.slice(0, 32)}...
                          </span>
                        </div>
                      </div>

                      {block.data && (
                        <div style={S.blockData}>
                          {block.data.patientName && <span style={S.blockDataChip}>Patient: {block.data.patientName}</span>}
                          {block.data.doctorName  && <span style={S.blockDataChip}>Doctor: {block.data.doctorName}</span>}
                          {block.data.action      && <span style={S.blockDataChip}>Action: {block.data.action}</span>}
                          {block.data.emrCase !== undefined && <span style={{ ...S.blockDataChip, color: ['#f59e0b','#10b981','#22d3ee','#a78bfa'][block.data.emrCase] }}>Case {block.data.emrCase}</span>}
                          {block.data.recordHash  && <span style={{ ...S.blockDataChip, color:'#a78bfa' }} className="mono">Hash: {block.data.recordHash?.slice(0,16)}...</span>}
                          {block.data.message     && <span style={S.blockDataChip}>{block.data.message}</span>}
                        </div>
                      )}

                      <div style={S.blockNonce} className="mono">nonce: {block.nonce}</div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

const S = {
  page:          { padding:'28px 0 64px' },
  header:        { display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:'20px', flexWrap:'wrap', gap:'14px' },
  back:          { background:'none', border:'none', color:'#8a9bbf', cursor:'pointer', fontFamily:"'Syne',sans-serif", fontWeight:700, fontSize:'0.78rem', padding:0, marginBottom:'8px', display:'block' },
  title:         { fontSize:'1.5rem', fontWeight:800, color:'#e8edf8', marginBottom:'4px' },
  sub:           { color:'#8a9bbf', fontSize:'0.85rem' },
  statsRow:      { display:'grid', gridTemplateColumns:'repeat(5,1fr)', gap:'10px', marginBottom:'16px' },
  statCard:      { background:'rgba(15,21,38,0.8)', border:'1px solid #1e2a45', borderRadius:'10px', padding:'14px', textAlign:'center' },
  statVal:       { fontSize:'1rem', fontWeight:800, marginBottom:'4px' },
  statLabel:     { fontSize:'0.6rem', color:'#4a5a7a', textTransform:'uppercase', letterSpacing:'0.06em', fontWeight:600 },
  tabBar:        { display:'flex', gap:'4px', marginBottom:'16px', background:'rgba(15,21,38,0.6)', padding:'4px', borderRadius:'10px', width:'fit-content' },
  tabBtn:        { background:'transparent', border:'none', color:'#8a9bbf', padding:'7px 16px', borderRadius:'7px', cursor:'pointer', fontFamily:"'Syne',sans-serif", fontWeight:700, fontSize:'0.78rem', transition:'all 0.2s' },
  tabActive:     { background:'rgba(8,145,178,0.15)', color:'#22d3ee' },
  filterBar:     { display:'flex', gap:'5px', alignItems:'center', marginBottom:'12px', flexWrap:'wrap' },
  filterBtn:     { background:'rgba(22,29,50,0.6)', border:'1px solid #2a3a5c', borderRadius:'6px', color:'#8a9bbf', padding:'4px 10px', cursor:'pointer', fontFamily:"'Syne',sans-serif", fontWeight:700, fontSize:'0.62rem', letterSpacing:'0.06em', textTransform:'uppercase', transition:'all 0.2s' },
  filterActive:  { background:'rgba(34,211,238,0.1)', color:'#22d3ee', borderColor:'rgba(34,211,238,0.3)' },
  count:         { marginLeft:'auto', fontSize:'0.68rem', color:'#4a5a7a' },
  loading:       { display:'flex', alignItems:'center', gap:'8px', color:'#8a9bbf', padding:'28px 0' },
  empty:         { color:'#4a5a7a', padding:'28px 0', textAlign:'center', fontSize:'0.85rem' },
  table:         { background:'rgba(15,21,38,0.8)', border:'1px solid #1e2a45', borderRadius:'12px', overflow:'auto' },
  thead:         { display:'grid', gridTemplateColumns:'130px 1fr 120px 140px 80px 70px 100px', gap:'8px', padding:'10px 14px', background:'rgba(22,29,50,0.8)', fontSize:'0.6rem', fontWeight:700, color:'#4a5a7a', textTransform:'uppercase', letterSpacing:'0.08em', minWidth:'780px' },
  trow:          { display:'grid', gridTemplateColumns:'130px 1fr 120px 140px 80px 70px 100px', gap:'8px', padding:'10px 14px', borderTop:'1px solid #1e2a45', alignItems:'center', minWidth:'780px' },
  mono:          { fontFamily:"'JetBrains Mono',monospace", fontSize:'0.68rem', color:'#8a9bbf' },
  cellVal:       { color:'#e8edf8', fontWeight:600, fontSize:'0.78rem' },
  typeBadge:     { fontSize:'0.52rem', fontWeight:800, padding:'1px 5px', borderRadius:'4px', letterSpacing:'0.04em', display:'inline-block' },
  typeText:      { fontSize:'0.6rem', color:'#4a5a7a' },
  chainList:     { display:'flex', flexDirection:'column', gap:'10px' },
  blockCard:     { background:'rgba(15,21,38,0.8)', border:'1px solid #1e2a45', borderRadius:'12px', padding:'16px' },
  blockHeader:   { display:'flex', alignItems:'center', gap:'10px', marginBottom:'10px', flexWrap:'wrap' },
  blockIndex:    { fontSize:'0.8rem', fontWeight:800, color:'#22d3ee', minWidth:'36px' },
  blockTypeBadge:{ fontSize:'0.6rem', fontWeight:800, padding:'2px 8px', borderRadius:'4px', border:'1px solid', letterSpacing:'0.06em' },
  blockTime:     { fontSize:'0.68rem', color:'#4a5a7a', marginLeft:'auto' },
  blockHashes:   { display:'flex', flexDirection:'column', gap:'5px', marginBottom:'10px', background:'rgba(22,29,50,0.5)', borderRadius:'6px', padding:'10px' },
  hashRow:       { display:'flex', alignItems:'center', gap:'10px' },
  hashLabel:     { fontSize:'0.6rem', fontWeight:700, color:'#4a5a7a', textTransform:'uppercase', letterSpacing:'0.06em', minWidth:'30px' },
  hashVal:       { fontSize:'0.68rem', color:'#10b981' },
  blockData:     { display:'flex', gap:'6px', flexWrap:'wrap', marginBottom:'8px' },
  blockDataChip: { fontSize:'0.68rem', color:'#8a9bbf', background:'rgba(22,29,50,0.6)', border:'1px solid #2a3a5c', borderRadius:'4px', padding:'2px 8px' },
  blockNonce:    { fontSize:'0.6rem', color:'#4a5a7a' }
};

export default Logs;
