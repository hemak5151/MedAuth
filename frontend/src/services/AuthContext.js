import React, { createContext, useContext, useState, useCallback } from 'react';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [doctor, setDoctor]             = useState(() => { try { return JSON.parse(localStorage.getItem('doctorInfo')); } catch { return null; } });
  const [doctorToken, setDoctorToken]   = useState(() => localStorage.getItem('doctorToken') || null);
  const [patientToken, setPatientToken] = useState(null);
  const [patientId, setPatientId]       = useState(null);
  const [authConfidence, setAuthConfidence] = useState(null);
  const [authMethod, setAuthMethod]     = useState(null);
  const [emrCase, setEmrCase]           = useState(null);
  const [securityInfo, setSecurityInfo] = useState(null);

  const loginDoctor = useCallback((info, token, security) => {
    setDoctor(info); setDoctorToken(token); setSecurityInfo(security || null);
    localStorage.setItem('doctorToken', token);
    localStorage.setItem('doctorInfo', JSON.stringify(info));
  }, []);

  const logoutDoctor = useCallback(async () => {
    try { const { doctorLogout } = await import('./api'); await doctorLogout(); } catch {}
    setDoctor(null); setDoctorToken(null); setPatientToken(null);
    setPatientId(null); setAuthConfidence(null); setAuthMethod(null);
    setEmrCase(null); setSecurityInfo(null);
    localStorage.removeItem('doctorToken'); localStorage.removeItem('doctorInfo');
  }, []);

  const setPatientAuth = useCallback((id, token, confidence, method, emrCaseNum) => {
    setPatientId(id); setPatientToken(token);
    setAuthConfidence(confidence); setAuthMethod(method); setEmrCase(emrCaseNum);
  }, []);

  const clearPatientAuth = useCallback(() => {
    setPatientToken(null); setPatientId(null);
    setAuthConfidence(null); setAuthMethod(null); setEmrCase(null);
  }, []);

  return (
    <AuthContext.Provider value={{
      doctor, doctorToken, patientToken, patientId,
      authConfidence, authMethod, emrCase, securityInfo,
      loginDoctor, logoutDoctor, setPatientAuth, clearPatientAuth,
      isLoggedIn: !!doctor && !!doctorToken
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
};
