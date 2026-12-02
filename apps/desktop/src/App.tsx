import React from 'react';
import { Loader2 } from 'lucide-react';
import {
  ErrorBoundary,
  I18nProvider,
  LiquidBackground,
  ThemeProvider,
} from '@smarthr/shared';
import { WorkspaceProvider, useWorkspace } from './context/WorkspaceContext';
import { AuthScreen } from './pages/AuthScreen';
import { AppShell } from './components/AppShell';

const DesktopRouter: React.FC = () => {
  const { loadingAuth, profile } = useWorkspace();

  if (loadingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-7 h-7 animate-spin" style={{ color: 'var(--brand-primary)' }} />
      </div>
    );
  }

  return profile ? <AppShell /> : <AuthScreen />;
};

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <I18nProvider>
          <LiquidBackground />
          <WorkspaceProvider>
            <div className="relative z-10 min-h-screen">
              <DesktopRouter />
            </div>
          </WorkspaceProvider>
        </I18nProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
};

export default App;
