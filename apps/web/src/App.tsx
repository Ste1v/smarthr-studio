import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary, I18nProvider, ThemeProvider } from '@smarthr/shared';
import { Navbar } from './components/Navbar';
import { LandingPage } from './pages/LandingPage';
import { JobBoardPage } from './pages/JobBoardPage';
import { ApplyPage } from './pages/ApplyPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <I18nProvider>
          <BrowserRouter>
            <div className="min-h-screen flex flex-col">
              <Navbar />
              <div className="flex-1">
                <Routes>
                  <Route path="/" element={<LandingPage />} />
                  <Route path="/jobs" element={<JobBoardPage />} />
                  <Route path="/apply/:companySlug" element={<ApplyPage />} />
                  <Route path="/apply/:companySlug/:jobId" element={<ApplyPage />} />
                  <Route path="/reset-password" element={<ResetPasswordPage />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </div>
            </div>
          </BrowserRouter>
        </I18nProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
};

export default App;
