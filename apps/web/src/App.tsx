import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import {
  ErrorBoundary,
  I18nProvider,
  LiquidBackground,
  LiquidSplashIntro,
  ThemeProvider,
} from '@smarthr/shared';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { LandingPage } from './pages/LandingPage';
import { JobBoardPage } from './pages/JobBoardPage';
import { ApplyPage } from './pages/ApplyPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { EmailConfirmedPage } from './pages/EmailConfirmedPage';
import { LegalPage } from './pages/LegalPage';

const WorkspacePage = lazy(() =>
  import('./pages/WorkspacePage').then((m) => ({ default: m.WorkspacePage }))
);

const AuthCallbackRedirector: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const rawHash = window.location.hash.startsWith('#')
      ? window.location.hash.slice(1)
      : window.location.hash;
    const hashParams = new URLSearchParams(rawHash);
    const searchParams = new URLSearchParams(window.location.search);

    const callbackType = (
      hashParams.get('type') ||
      searchParams.get('type') ||
      ''
    ).toLowerCase();
    const hasRecovery = callbackType === 'recovery';

    if (hasRecovery && location.pathname !== '/reset-password') {
      navigate(`/reset-password${window.location.search}${window.location.hash}`, {
        replace: true,
      });
      return;
    }

    const errorCode = (hashParams.get('error_code') || searchParams.get('error_code') || '').toLowerCase();
    const error = (hashParams.get('error') || searchParams.get('error') || '').toLowerCase();
    const hasConfirmPayload =
      ['signup', 'email', 'email_change'].includes(callbackType) ||
      hashParams.has('access_token') ||
      searchParams.has('token_hash') ||
      hashParams.has('token_hash') ||
      searchParams.has('code') ||
      errorCode === 'otp_expired' ||
      error === 'access_denied';

    if (
      hasConfirmPayload &&
      location.pathname !== '/email-confirmed' &&
      location.pathname !== '/reset-password'
    ) {
      navigate(`/email-confirmed${window.location.search}${window.location.hash}`, {
        replace: true,
      });
    }
  }, [location.pathname, location.search, location.hash, navigate]);

  return null;
};

const AppLayout: React.FC = () => {
  const location = useLocation();
  const isWorkspace = location.pathname.startsWith('/app');

  return (
    <div className="relative z-10 min-h-screen flex flex-col">
      {!isWorkspace && <LiquidSplashIntro />}
      {!isWorkspace && <Navbar />}
      <div className="flex-1">
        <Suspense
          fallback={
            <div className="min-h-[60vh] flex items-center justify-center">
              <Loader2 className="w-7 h-7 animate-spin" style={{ color: 'var(--brand-primary)' }} />
            </div>
          }
        >
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/jobs" element={<JobBoardPage />} />
            <Route path="/apply/:companySlug" element={<ApplyPage />} />
            <Route path="/apply/:companySlug/:jobId" element={<ApplyPage />} />
            <Route path="/privacy" element={<LegalPage docType="privacy" />} />
            <Route path="/terms" element={<LegalPage docType="terms" />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/email-confirmed" element={<EmailConfirmedPage />} />
            <Route path="/app/*" element={<WorkspacePage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </div>
      {!isWorkspace && <Footer />}
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <I18nProvider>
          <BrowserRouter>
            <LiquidBackground />
            <AuthCallbackRedirector />
            <AppLayout />
          </BrowserRouter>
        </I18nProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
};

export default App;
