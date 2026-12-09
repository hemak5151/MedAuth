import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './services/AuthContext';
import Navbar         from './components/Navbar';
import DoctorLogin    from './pages/DoctorLogin';
import Dashboard      from './pages/Dashboard';
import PatientAuth    from './pages/PatientAuth';
import MedicalHistory from './pages/MedicalHistory';
import Logs           from './pages/Logs';
import './styles/globals.css';

const Protected = ({ children }) => {
  const { isLoggedIn } = useAuth();
  return isLoggedIn ? children : <Navigate to="/" replace />;
};

const AppRoutes = () => {
  const { isLoggedIn } = useAuth();
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/"             element={isLoggedIn ? <Navigate to="/dashboard" replace /> : <DoctorLogin />} />
        <Route path="/dashboard"    element={<Protected><Dashboard /></Protected>} />
        <Route path="/authenticate" element={<Protected><PatientAuth /></Protected>} />
        <Route path="/patient/:id"  element={<Protected><MedicalHistory /></Protected>} />
        <Route path="/logs"         element={<Protected><Logs /></Protected>} />
        <Route path="*"             element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
};

const App = () => (
  <AuthProvider>
    <Router>
      <AppRoutes />
    </Router>
  </AuthProvider>
);

export default App;
