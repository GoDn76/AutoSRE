import { useState, useCallback, useEffect } from 'react';
import { Routes, Route } from 'react-router-dom';
import Sidebar from './components/layout/Sidebar';
import Navbar from './components/layout/Navbar';
import Landing from './pages/Landing';
import Dashboard from './pages/Dashboard';
import Services from './pages/Services';
import ServiceDetail from './pages/ServiceDetail';
import Incidents from './pages/Incidents';
import IncidentDetail from './pages/IncidentDetail';
import RAGMemory from './pages/RAGMemory';
import RegisterService from './pages/RegisterService';
import ExecutorStatus from './pages/ExecutorStatus';
import Metrics from './pages/Metrics';
import AI from './pages/AI';
import ChaosPanel from './pages/ChaosPanel';
import PredictiveDashboard from './pages/PredictiveDashboard';
import BusinessDashboard from './pages/BusinessDashboard';
import AiDiagnosis from './pages/AiDiagnosis';
import { getSystemMetrics } from './api/controlApi';
import { getAiHealth } from './api/aiApi';
import { useSystemStore } from './store/systemStore';
import { ThemeProvider } from './theme/ThemeContext';

export default function App() {
  const [refreshing, setRefreshing] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const { setSystemMetrics, setAiHealth, setLastRefresh } = useSystemStore();

  const globalRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const [metrics, health] = await Promise.allSettled([getSystemMetrics(), getAiHealth()]);
      if (metrics.status === 'fulfilled') setSystemMetrics(metrics.value);
      if (health.status === 'fulfilled') setAiHealth(health.value);
      else setAiHealth(null);
      setLastRefresh();
    } finally {
      setTimeout(() => setRefreshing(false), 600);
    }
  }, [setSystemMetrics, setAiHealth, setLastRefresh]);

  useEffect(() => {
    globalRefresh();
    // Poll every 10 seconds for real-time SRE metrics
    const intervalId = setInterval(globalRefresh, 10000);
    return () => clearInterval(intervalId);
  }, [globalRefresh]);

  return (
    <ThemeProvider>
      <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg-page)', transition: 'background 0.3s ease' }}>
        <Sidebar isCollapsed={isCollapsed} onToggle={() => setIsCollapsed(!isCollapsed)} />
        <div
          style={{
            marginLeft: isCollapsed ? 68 : 230,
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            transition: 'margin-left 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          }}
        >
          <Navbar onRefresh={globalRefresh} isRefreshing={refreshing} isCollapsed={isCollapsed} onToggleSidebar={() => setIsCollapsed(!isCollapsed)} />
          <main
            className="scrollbar-custom scanline-grid"
            style={{ marginTop: 56, padding: '32px 32px 48px', flex: 1, overflowY: 'auto' }}
          >
            <Routes>
              <Route path="/"                     element={<Landing />} />
              <Route path="/dashboard"            element={<Dashboard />} />
              <Route path="/services"             element={<Services />} />
              <Route path="/services/:serviceId"  element={<ServiceDetail />} />
              <Route path="/incidents"            element={<Incidents />} />
              <Route path="/incidents/:incidentId" element={<IncidentDetail />} />
              <Route path="/ai"                   element={<AI />} />
              <Route path="/metrics"              element={<Metrics />} />
              <Route path="/rag-memory"           element={<RAGMemory />} />
              <Route path="/register"             element={<RegisterService />} />
              <Route path="/executor"             element={<ExecutorStatus />} />
              <Route path="/chaos"                element={<ChaosPanel />} />
              <Route path="/predictive"           element={<PredictiveDashboard />} />
              <Route path="/business-impact"      element={<BusinessDashboard />} />
              <Route path="/ai-diagnosis"         element={<AiDiagnosis />} />
            </Routes>
          </main>
        </div>
      </div>
    </ThemeProvider>
  );
}
