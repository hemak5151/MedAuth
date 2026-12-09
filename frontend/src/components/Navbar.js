import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../services/AuthContext';
import { healthCheck } from '../services/api';

const Navbar = () => {
  const { doctor, logoutDoctor, isLoggedIn, encryptionInfo } = useAuth();
  const navigate  = useNavigate();
  const location  = useLocation();
  const [online, setOnline]   = useState(false);
  const [time, setTime]       = useState(new Date());

  useEffect(() => {
    const chk = async () => { try { await healthCheck(); setOnline(true); } catch { setOnline(false); } };
    chk(); const i = setInterval(chk, 30000); return () => clearInterval(i);
  }, []);

  useEffect(() => { const t = setInterval(() => setTime(new Date()), 1000); return () => clearInterval(t); }, []);

  const handleLogout = async () => { await logoutDoctor(); navigate('/'); };

  const navLinks = [
    { label: 'Dashboard',    path: '/dashboard' },
    { label: 'Authenticate', path: '/authenticate' },
    { label: 'Logs',         path: '/logs' }
  ];

  return (
    <nav style={S.nav}>
      <div style={S.logo} onClick={() => navigate(isLoggedIn ? '/dashboard' : '/')}>
        <div style={S.logoIcon}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path d="M22 12h-4l-3 9L9 3l-3 9H2" stroke="#22d3ee" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
        <div>
          <div style={S.logoText}>MedAuth <span style={S.v2}>v2</span></div>
          <div style={S.logoSub}>Emergency Access · AES-256</div>
        </div>
      </div>

      {isLoggedIn && (
        <div style={S.links}>
          {navLinks.map(l => (
            <button key={l.path} style={{ ...S.link, ...(location.pathname === l.path ? S.linkActive : {}) }}
              onClick={() => navigate(l.path)}>{l.label}</button>
          ))}
        </div>
      )}

      <div style={S.right}>
        {/* Encryption status */}
        {isLoggedIn && (
          <div style={S.encBadge}>
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none">
              <rect x="3" y="11" width="18" height="11" rx="2" stroke="#10b981" strokeWidth="2"/>
              <path d="M7 11V7a5 5 0 0110 0v4" stroke="#10b981" strokeWidth="2" strokeLinecap="round"/>
            </svg>
            <span style={S.encText}>AES-256 ACTIVE</span>
          </div>
        )}

        <div style={S.statusChip}>
          <span className={`status-dot ${online ? 'online' : 'offline'}`} />
          <span style={S.statusTxt} className="mono">{online ? 'ONLINE' : 'OFFLINE'}</span>
        </div>

        <div style={S.clock} className="mono">
          {time.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })}
        </div>

        {isLoggedIn && doctor && (
          <div style={S.doctorChip}>
            <div style={S.avatar}>{doctor.name?.split(' ').map(w => w[0]).join('').slice(0,2)}</div>
            <div>
              <div style={S.dName}>{doctor.name}</div>
              <div style={S.dSpec}>{doctor.specialization}</div>
            </div>
            <button style={S.logoutBtn} onClick={handleLogout} title="Logout">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
                <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              </svg>
            </button>
          </div>
        )}
      </div>
    </nav>
  );
};

const S = {
  nav:      { position:'sticky', top:0, zIndex:100, display:'flex', alignItems:'center', justifyContent:'space-between', padding:'0 24px', height:'58px', background:'rgba(10,14,26,0.92)', backdropFilter:'blur(12px)', borderBottom:'1px solid #1e2a45', gap:'16px' },
  logo:     { display:'flex', alignItems:'center', gap:'10px', cursor:'pointer', flexShrink:0 },
  logoIcon: { width:'34px', height:'34px', background:'rgba(34,211,238,0.1)', border:'1px solid rgba(34,211,238,0.2)', borderRadius:'8px', display:'flex', alignItems:'center', justifyContent:'center' },
  logoText: { fontSize:'0.95rem', fontWeight:800, color:'#e8edf8' },
  v2:       { color:'#22d3ee', fontSize:'0.8rem' },
  logoSub:  { fontSize:'0.55rem', color:'#4a5a7a', letterSpacing:'0.08em', textTransform:'uppercase', fontWeight:600 },
  links:    { display:'flex', gap:'4px' },
  link:     { background:'transparent', border:'none', color:'#8a9bbf', padding:'6px 12px', borderRadius:'6px', cursor:'pointer', fontFamily:"'Syne',sans-serif", fontWeight:700, fontSize:'0.75rem', letterSpacing:'0.04em', textTransform:'uppercase', transition:'all 0.2s' },
  linkActive:{ background:'rgba(34,211,238,0.1)', color:'#22d3ee' },
  right:    { display:'flex', alignItems:'center', gap:'10px', flexShrink:0 },
  encBadge: { display:'flex', alignItems:'center', gap:'5px', background:'rgba(16,185,129,0.08)', border:'1px solid rgba(16,185,129,0.2)', borderRadius:'99px', padding:'3px 10px' },
  encText:  { fontSize:'0.6rem', fontWeight:800, letterSpacing:'0.08em', color:'#10b981' },
  statusChip:{ display:'flex', alignItems:'center', gap:'6px', background:'rgba(15,21,38,0.8)', border:'1px solid #1e2a45', borderRadius:'99px', padding:'3px 10px' },
  statusTxt:{ fontSize:'0.6rem', fontWeight:700, color:'#8a9bbf', letterSpacing:'0.06em' },
  clock:    { fontSize:'0.72rem', color:'#4a5a7a', letterSpacing:'0.04em' },
  doctorChip:{ display:'flex', alignItems:'center', gap:'8px', background:'rgba(15,21,38,0.8)', border:'1px solid #2a3a5c', borderRadius:'8px', padding:'5px 10px' },
  avatar:   { width:'26px', height:'26px', borderRadius:'6px', background:'rgba(8,145,178,0.2)', border:'1px solid rgba(8,145,178,0.3)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'0.6rem', fontWeight:800, color:'#22d3ee', flexShrink:0 },
  dName:    { fontSize:'0.72rem', fontWeight:700, color:'#e8edf8' },
  dSpec:    { fontSize:'0.58rem', color:'#4a5a7a' },
  logoutBtn:{ background:'transparent', border:'none', color:'#4a5a7a', cursor:'pointer', padding:'2px', display:'flex', transition:'color 0.2s' }
};

export default Navbar;
