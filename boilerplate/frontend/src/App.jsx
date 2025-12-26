import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from '@/pages/auth/ResetPasswordPage';
import { VerifyEmailPage } from '@/pages/auth/VerifyEmailPage';
import { MagicLinkVerifyPage } from '@/pages/auth/MagicLinkVerifyPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { TwoFactorSetupPage } from '@/pages/TwoFactorSetupPage';
import { OnboardingPage } from '@/pages/OnboardingPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { ServerErrorPage } from '@/pages/ServerErrorPage';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/sonner"
import { PublicOnlyRoute } from "@/components/PublicOnlyRoute"

const Dashboard = () => (
  <DashboardLayout>
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <div className="p-6 bg-card rounded-lg border shadow-sm">
        <h3 className="text-sm font-medium text-muted-foreground">Total Revenue</h3>
        <p className="text-2xl font-bold mt-2">$45,231.89</p>
      </div>
      <div className="p-6 bg-card rounded-lg border shadow-sm">
        <h3 className="text-sm font-medium text-muted-foreground">Subscriptions</h3>
        <p className="text-2xl font-bold mt-2">+2350</p>
      </div>
    </div>
  </DashboardLayout>
);

const ProtectedRoute = () => {
    const { user } = useAuth();
    if (!user) {
        return <Navigate to="/login" replace />;
    }
    // Redirect to onboarding if user needs it
    if (user.needs_onboarding) {
        return <Navigate to="/onboarding" replace />;
    }
    return <Outlet />;
};

function App() {
  return (
    <ThemeProvider defaultTheme="dark" storageKey="vite-ui-theme">
      <AuthProvider>
          <Router>
          <Routes>
              {/* Public-Only Routes (redirect authenticated users) */}
              <Route element={<PublicOnlyRoute />}>
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              </Route>
              
              {/* Public Routes (accessible to everyone) */}
              <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
              <Route path="/verify-email/:token" element={<VerifyEmailPage />} />
              <Route path="/magic-login/:token" element={<MagicLinkVerifyPage />} />
              <Route path="/onboarding" element={<OnboardingPage />} />
              
              {/* Protected Routes */}
              <Route element={<ProtectedRoute />}>
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/settings" element={<SettingsPage />} />
                  <Route path="/two-factor-setup" element={<TwoFactorSetupPage />} />
                  <Route path="/" element={<Navigate to="/dashboard" replace />} />
              </Route>
              
              {/* Error Pages */}
              <Route path="/500" element={<ServerErrorPage />} />
              <Route path="*" element={<NotFoundPage />} />
          </Routes>
          </Router>
      </AuthProvider>
      <Toaster richColors position="top-right" />
    </ThemeProvider>
  );
}

export default App;
