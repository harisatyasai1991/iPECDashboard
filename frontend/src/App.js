import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from '@/components/ui/sonner';
import '@/App.css';

// Pages
import PublicDashboard from '@/pages/PublicDashboard';
import Login from '@/pages/Login';
import AdminDashboard from '@/pages/AdminDashboard';
import PhaseManagement from '@/pages/PhaseManagement';
import SubstationManagement from '@/pages/SubstationManagement';
import StageActivityConfig from '@/pages/StageActivityConfig';
import DataEntry from '@/pages/DataEntry';
import UserManagement from '@/pages/UserManagement';
import AuditTrail from '@/pages/AuditTrail';

// Auth Context
import { AuthProvider, useAuth } from '@/contexts/AuthContext';

const ProtectedRoute = ({ children }) => {
  const { user } = useAuth();
  if (!user) {
    return <Navigate to="/login" />;
  }
  return children;
};

const MasterAdminRoute = ({ children }) => {
  const { user } = useAuth();
  if (!user) {
    return <Navigate to="/login" />;
  }
  if (user.role !== 'master_admin') {
    return <Navigate to="/admin" />;
  }
  return children;
};

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="App">
          <Routes>
            <Route path="/" element={<PublicDashboard />} />
            <Route path="/login" element={<Login />} />
            <Route
              path="/admin"
              element={
                <ProtectedRoute>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/phases"
              element={
                <ProtectedRoute>
                  <PhaseManagement />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/substations"
              element={
                <ProtectedRoute>
                  <SubstationManagement />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/stages"
              element={
                <ProtectedRoute>
                  <StageActivityConfig />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/data-entry"
              element={
                <ProtectedRoute>
                  <DataEntry />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/users"
              element={
                <MasterAdminRoute>
                  <UserManagement />
                </MasterAdminRoute>
              }
            />
            <Route
              path="/admin/audit"
              element={
                <MasterAdminRoute>
                  <AuditTrail />
                </MasterAdminRoute>
              }
            />
          </Routes>
          <Toaster />
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
