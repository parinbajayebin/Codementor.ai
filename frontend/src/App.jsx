import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import IngestView from './components/IngestView';
import ChatView from './components/ChatView';
import OnboardingView from './components/OnboardingView';
import Toast from './components/Toast';
import { api } from './services/api';

export default function App() {
  const [tab, setTab] = useState('ingest');
  const [online, setOnline] = useState(null);
  const [repos, setRepos] = useState([]);
  const [activeRepo, setActiveRepo] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    checkHealth();
    fetchRepos();
    const timer = setInterval(checkHealth, 15000);
    return () => clearInterval(timer);
  }, []);

  const checkHealth = async () => {
    try {
      const res = await api.healthCheck();
      setOnline(res?.status === 'healthy');
    } catch {
      setOnline(false);
    }
  };

  const fetchRepos = async () => {
    try {
      const data = await api.listRepos();
      const repositories = data.repositories;
      if (Array.isArray(repositories)) {
        setRepos(repositories);
        setActiveRepo(current => repositories.find(repo => repo.repo_id === current?.repo_id) ?? repositories[0] ?? null);
        return repositories;
      }
    } catch {
      // Keep the last successful list during a transient API failure.
    }
    return [];
  };

  const showToast = (message, type = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  return (
    <div className="app-shell">
      {/* Top Navbar */}
      <Navbar
        tab={tab}
        setTab={setTab}
        online={online}
        activeRepo={activeRepo}
        repos={repos}
        setActiveRepo={setActiveRepo}
      />

      {/* Main View Area */}
      <main className="workspace-width workspace-main">
        <div hidden={tab !== 'ingest'}>
          <IngestView
            repos={repos}
            fetchRepos={fetchRepos}
            setActiveRepo={setActiveRepo}
            setTab={setTab}
            showToast={showToast}
          />
        </div>
        {tab === 'chat' && (
          <ChatView
            key={activeRepo?.repo_id}
            activeRepo={activeRepo}
            showToast={showToast}
          />
        )}
        {tab === 'onboarding' && (
          <OnboardingView
            key={activeRepo?.repo_id}
            activeRepo={activeRepo}
            showToast={showToast}
          />
        )}
      </main>

      {/* Toast Notifications */}
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
