import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { AppRoutes } from './routes/AppRoutes';
import { PwaInstallBanner } from './components/common/PwaInstallBanner';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <AppRoutes />
          <PwaInstallBanner />
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
};

export default App;
