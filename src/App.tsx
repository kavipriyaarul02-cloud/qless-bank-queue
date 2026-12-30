import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { NetworkProvider } from './contexts/NetworkContext';
import { QueueProvider } from './contexts/QueueContext';

import { SplashScreen } from './screens/customer/SplashScreen';
import { AuthScreen } from './screens/customer/AuthScreen';
import { AreaSelectScreen } from './screens/customer/AreaSelectScreen';
import { BankSelectScreen } from './screens/customer/BankSelectScreen';
import { BranchSelectScreen } from './screens/customer/BranchSelectScreen';
import { ServiceSelectScreen } from './screens/customer/ServiceSelectScreen';
import { WaitTimeScreen } from './screens/customer/WaitTimeScreen';
import { BookingConfirmScreen } from './screens/customer/BookingConfirmScreen';
import { LiveTrackingScreen } from './screens/customer/LiveTrackingScreen';
import { CustomerDashboardScreen } from './screens/customer/CustomerDashboardScreen';

import { StaffLoginScreen } from './screens/staff/StaffLoginScreen';
import { StaffDashboardScreen } from './screens/staff/StaffDashboardScreen';
import { EmergencyManagementScreen } from './screens/staff/EmergencyManagementScreen';

import { NetworkStatusScreen } from './screens/shared/NetworkStatusScreen';

const RequireCustomer: React.FC<{ children: React.ReactElement }> = ({ children }) => {
  const { session } = useAuth();
  if (!session || session.role !== 'customer') {
    return <Navigate to="/auth" replace />;
  }
  return children;
};

const RequireStaff: React.FC<{ children: React.ReactElement }> = ({ children }) => {
  const { session } = useAuth();
  if (!session || session.role !== 'staff' || !session.branchId) {
    return <Navigate to="/staff/login" replace />;
  }
  return children;
};

export const App: React.FC = () => {
  return (
    <NetworkProvider>
      <AuthProvider>
        <QueueProvider>
          <BrowserRouter>
            <Routes>
              {/* Public / Shared */}
              <Route path="/" element={<SplashScreen />} />
              <Route path="/auth" element={<AuthScreen />} />
              <Route path="/staff/login" element={<StaffLoginScreen />} />
              <Route path="/network" element={<NetworkStatusScreen />} />

              {/* Customer Protected Flow */}
              <Route
                path="/dashboard"
                element={
                  <RequireCustomer>
                    <CustomerDashboardScreen />
                  </RequireCustomer>
                }
              />
              <Route
                path="/book/area"
                element={
                  <RequireCustomer>
                    <AreaSelectScreen />
                  </RequireCustomer>
                }
              />
              <Route
                path="/book/bank"
                element={
                  <RequireCustomer>
                    <BankSelectScreen />
                  </RequireCustomer>
                }
              />
              <Route
                path="/book/branch"
                element={
                  <RequireCustomer>
                    <BranchSelectScreen />
                  </RequireCustomer>
                }
              />
              <Route
                path="/book/service"
                element={
                  <RequireCustomer>
                    <ServiceSelectScreen />
                  </RequireCustomer>
                }
              />
              <Route
                path="/book/wait-time"
                element={
                  <RequireCustomer>
                    <WaitTimeScreen />
                  </RequireCustomer>
                }
              />
              <Route
                path="/book/confirm"
                element={
                  <RequireCustomer>
                    <BookingConfirmScreen />
                  </RequireCustomer>
                }
              />
              <Route
                path="/token"
                element={
                  <RequireCustomer>
                    <LiveTrackingScreen />
                  </RequireCustomer>
                }
              />

              {/* Staff Branch-Scoped Protected Flow */}
              <Route
                path="/staff"
                element={
                  <RequireStaff>
                    <StaffDashboardScreen />
                  </RequireStaff>
                }
              />
              <Route
                path="/staff/emergencies"
                element={
                  <RequireStaff>
                    <EmergencyManagementScreen />
                  </RequireStaff>
                }
              />

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </QueueProvider>
      </AuthProvider>
    </NetworkProvider>
  );
};

export default App;
