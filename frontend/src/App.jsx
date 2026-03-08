import React, { useState, useEffect, createContext, useContext } from 'react';
import Dashboard from './components/Dashboard';
import Login from './components/Login';
import Register from './components/Register';
import SimulationSetup from './components/SimulationSetup';
import SimulationHistory from './components/SimulationHistory';
import SpectatorMode from './components/SpectatorMode';
import './styles/global.css';

export const AuthContext = createContext(null);
export function useAuth() { return useContext(AuthContext); }

const API = 'http://localhost:8000/api';

export function apiCall(endpoint, options = {}) {
  const token = localStorage.getItem('fb_token');
  return fetch(`${API}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  }).then(res => {
    if (!res.ok) return res.json().then(e => Promise.reject(e));
    return res.json();
  });
}

// Persist simulation state across refreshes
function loadPersistedSim() {
  try {
    const raw = localStorage.getItem('fb_active_sim');
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}
function persistSim(simId, sessionKey, initialState) {
  if (simId) {
    localStorage.setItem('fb_active_sim', JSON.stringify({ simId, sessionKey, initialState }));
  } else {
    localStorage.removeItem('fb_active_sim');
  }
}

export default function App() {
  const [user, setUser]               = useState(null);
  const [view, setView]               = useState('login');
  const [simulationId, setSimulationId] = useState(null);
  const [sessionKey, setSessionKey]   = useState(null);
  const [initialState, setInitialState] = useState(null);
  const [loading, setLoading]         = useState(true);
  const [theme, setTheme]             = useState('dark');
  const [view2, setView2]             = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('fb_token');
    if (token) {
      apiCall('/auth/me')
        .then(u => {
          setUser(u);
          // Restore active simulation if one was in progress
          const persisted = loadPersistedSim();
          if (persisted?.simId) {
            setSimulationId(persisted.simId);
            setSessionKey(persisted.sessionKey);
            setInitialState(persisted.initialState);
            setView('dashboard');
          } else {
            setView('setup');
          }
        })
        .catch(() => {
          localStorage.removeItem('fb_token');
          localStorage.removeItem('fb_active_sim');
          setView('login');
        })
        .finally(() => setLoading(false));
    } else {
      setView('login');
      setLoading(false);
    }
  }, []);

  const login = (token, userData) => {
    localStorage.setItem('fb_token', token);
    setUser(userData);
    const persisted = loadPersistedSim();
    if (persisted?.simId) {
      setSimulationId(persisted.simId);
      setSessionKey(persisted.sessionKey);
      setInitialState(persisted.initialState);
      setView('dashboard');
    } else {
      setView('setup');
    }
  };

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
  };

  const logout = () => {
    localStorage.removeItem('fb_token');
    localStorage.removeItem('fb_active_sim');
    setUser(null); setSimulationId(null); setInitialState(null);
    setView('login');
  };

  const startSim = (simId, key, simInitialState = null) => {
    setSimulationId(simId);
    setSessionKey(key);
    setInitialState(simInitialState);
    persistSim(simId, key, simInitialState);
    setView('dashboard');
  };

  const exitSim = () => {
    persistSim(null);
    setSimulationId(null);
    setInitialState(null);
    setView('setup');
  };

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loading-logo">
          <span className="logo-text">BANDERSNATCH</span>
          <div className="loading-bar"><div className="loading-fill" /></div>
        </div>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ user, logout, theme, toggleTheme }}>
      <div className="app-root">
        {view === 'login'    && <Login onLogin={login} onRegister={() => setView('register')} />}
        {view === 'register' && <Register onRegister={login} onLogin={() => setView('login')} />}
        {view === 'history'  && user && <SimulationHistory onSelect={startSim} onExit={() => setView('setup')} />}
        {view2 === 'spectator' && <SpectatorMode onExit={() => setView2(null)} />}
        {view !== 'dashboard' && view2 !== 'spectator' && view === 'setup' && user && (
          <SimulationSetup onStart={startSim} onViewHistory={() => setView('history')} onSpectate={() => setView2('spectator')} />
        )}
        {view === 'dashboard' && view2 !== 'spectator' && user && simulationId && (
          <Dashboard
            simulationId={simulationId}
            sessionKey={sessionKey}
            initialState={initialState}
            onExit={exitSim}
            onSpectate={() => setView2('spectator')}
            onHistory={() => setView('history')}
          />
        )}
      </div>
    </AuthContext.Provider>
  );
}
