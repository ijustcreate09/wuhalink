import React from 'react';
import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import Layout from './components/Layout';
import TermsModal from './components/TermsModal';
import ToastContainer from './components/ToastContainer';
import PWAInstallPrompt from './components/PWAInstallPrompt';
import { UserType } from './types';

// Pages
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import CreateWaterOrder from './pages/CreateWaterOrder';
import CreateWasteOrder from './pages/CreateWasteOrder';
import Settings from './pages/Settings';
import DriverDashboard from './pages/DriverDashboard';
import Profile from './pages/Profile';
import ActiveJob from './pages/ActiveJob';
import AdminDashboard from './pages/admin/AdminDashboard';
import WoredaLeaderboard from './pages/WoredaLeaderboard';
import Unauthorized from './pages/Unauthorized';
import ProtectedRoute from './components/ProtectedRoute';
import DemoSwitcher from './components/DemoSwitcher';
import { InteractiveGuide } from './components/InteractiveGuide';
import { ErrorBoundary } from './components/ErrorBoundary';

const AppContent: React.FC = () => {
  const { user, hasAgreedToTerms } = useApp();

  if (!user) {
    return (
      <>
        <ToastContainer />
        <Login />
      </>
    );
  }

  return (
    <>
      <ToastContainer />
      {!hasAgreedToTerms && user.type !== UserType.GUEST && user.type !== UserType.ADMIN && <TermsModal />}
      <Router>
        <Routes>
          {/* Unauthorized Page */}
          <Route path="/unauthorized" element={<Unauthorized />} />

          {/* Admin Protected Routes */}
          <Route 
            path="/admin" 
            element={
              <ProtectedRoute allowedTypes={[UserType.ADMIN]}>
                <AdminDashboard />
              </ProtectedRoute>
            } 
          />

          {/* Driver Protected Routes */}
          <Route 
            path="/driver" 
            element={
              <ProtectedRoute allowedTypes={[UserType.DRIVER]}>
                <DriverDashboard />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/driver/profile" 
            element={
              <ProtectedRoute allowedTypes={[UserType.DRIVER]}>
                <Profile />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/driver/active/:orderId" 
            element={
              <ProtectedRoute allowedTypes={[UserType.DRIVER]}>
                <ActiveJob />
              </ProtectedRoute>
            } 
          />

          {/* Shared / General Profile Route */}
          <Route 
            path="/profile" 
            element={
              <ProtectedRoute allowedTypes={[UserType.ADMIN, UserType.DRIVER, UserType.STANDARD, UserType.INSTITUTION, UserType.GUEST]}>
                {user.type === UserType.DRIVER || user.type === UserType.ADMIN ? (
                  <Profile />
                ) : (
                  <Layout>
                    <Profile />
                  </Layout>
                )}
              </ProtectedRoute>
            } 
          />

          {/* Customer / Standard Protected Routes (Wrapped in Layout) */}
          <Route 
            path="/" 
            element={
              user.type === UserType.ADMIN ? (
                <Navigate to="/admin" replace />
              ) : user.type === UserType.DRIVER ? (
                <Navigate to="/driver" replace />
              ) : (
                <ProtectedRoute allowedTypes={[UserType.STANDARD, UserType.INSTITUTION, UserType.GUEST]}>
                  <Layout>
                    <Dashboard />
                  </Layout>
                </ProtectedRoute>
              )
            } 
          />
          <Route 
            path="/order-water" 
            element={
              <ProtectedRoute allowedTypes={[UserType.STANDARD, UserType.INSTITUTION, UserType.GUEST]}>
                <Layout>
                  <CreateWaterOrder />
                </Layout>
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/order-waste" 
            element={
              <ProtectedRoute allowedTypes={[UserType.STANDARD, UserType.INSTITUTION, UserType.GUEST]}>
                <Layout>
                  <CreateWasteOrder />
                </Layout>
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/settings" 
            element={
              <ProtectedRoute allowedTypes={[UserType.STANDARD, UserType.INSTITUTION, UserType.GUEST]}>
                <Layout>
                  <Settings />
                </Layout>
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/woreda-leaderboard" 
            element={
              <ProtectedRoute allowedTypes={[UserType.STANDARD, UserType.INSTITUTION, UserType.GUEST]}>
                <Layout>
                  <WoredaLeaderboard />
                </Layout>
              </ProtectedRoute>
            } 
          />

          {/* Catch-all Redirects based on user type */}
          <Route 
            path="*" 
            element={
              user.type === UserType.ADMIN ? (
                <Navigate to="/admin" replace />
              ) : user.type === UserType.DRIVER ? (
                <Navigate to="/driver" replace />
              ) : (
                <Navigate to="/" replace />
              )
            } 
          />
        </Routes>
      </Router>
    </>
  );
};

const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppContent />
        <DemoSwitcher />
        <InteractiveGuide />
        <PWAInstallPrompt />
      </AppProvider>
    </ErrorBoundary>
  );
};

export default App;