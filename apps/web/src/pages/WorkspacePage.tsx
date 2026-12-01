import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { WorkspaceProvider, useWorkspace } from '../../../desktop/src/context/WorkspaceContext';
import { AuthScreen } from '../../../desktop/src/pages/AuthScreen';
import { AppShell } from '../../../desktop/src/components/AppShell';

const WebWorkspaceInner: React.FC = () => {
  const navigate = useNavigate();
  const { loadingAuth, profile } = useWorkspace();

  if (loadingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-7 h-7 animate-spin" style={{ color: 'var(--brand-primary)' }} />
      </div>
    );
  }

  return profile ? <AppShell /> : <AuthScreen onBackToWebsite={() => navigate('/')} />;
};

export const WorkspacePage: React.FC = () => {
  return (
    <WorkspaceProvider>
      <WebWorkspaceInner />
    </WorkspaceProvider>
  );
};
