import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { useInventoryStore } from './store/useInventoryStore';

const queryClient = new QueryClient();

// Lazy load pages
const Dashboard = React.lazy(() => import('./pages/Dashboard'));
const Products = React.lazy(() => import('./pages/Products'));
const Orders = React.lazy(() => import('./pages/Orders'));
const Login = React.lazy(() => import('./pages/Login'));
const Racks = React.lazy(() => import('./pages/Racks'));
const Labels = React.lazy(() => import('./pages/Labels'));
const History = React.lazy(() => import('./pages/History'));
const ActivityLog = React.lazy(() => import('./pages/ActivityLog'));
const Settings = React.lazy(() => import('./pages/Settings'));

const App: React.FC = () => {
  const initialize = useInventoryStore((state) => state.initialize);

  React.useEffect(() => {
    void initialize();
  }, [initialize]);

  return (
    <QueryClientProvider client={queryClient}>
      <Router>
        <React.Suspense fallback={<div className="flex h-screen items-center justify-center"><Loader2 className="animate-spin" /></div>}>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/" element={<Dashboard />} />
            <Route path="/products" element={<Products />} />
            <Route path="/orders" element={<Orders />} />
            <Route path="/racks" element={<Racks />} />
            <Route path="/labels" element={<Labels />} />
            <Route path="/history" element={<History />} />
            <Route path="/activity" element={<ActivityLog />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </React.Suspense>
      </Router>
    </QueryClientProvider>
  );
};

export default App;
