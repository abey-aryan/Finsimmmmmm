import React, { useState, useEffect, createContext, useContext } from 'react';

class ErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(e) { return { error: e }; }
  componentDidCatch(e, info) { console.error('App crash:', e, info); }
  render() {
    if (this.state.error) {
      return (
        <div style={{minHeight:'100vh',display:'flex',alignItems:'center',justifyContent:'center',
          background:'#02040a',color:'#e2eaf8',fontFamily:'monospace',padding:32,flexDirection:'column',gap:16}}>
          <div style={{fontSize:'2rem'}}>⚠️</div>
          <div style={{fontSize:'1.1rem',fontWeight:700}}>Something went wrong — check console</div>
          <div style={{fontSize:'0.8rem',color:'#7d9dc0',maxWidth:500,textAlign:'center'}}>
            {this.state.error?.message || 'Unknown error'}
          </div>
          <button onClick={()=>{this.setState({error:null});window.location.reload();}}
            style={{marginTop:8,padding:'8px 20px',background:'#3b9eff',color:'#fff',
              border:'none',borderRadius:8,cursor:'pointer',fontFamily:'monospace',fontSize:'0.8rem'}}>
            Reload
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
import Dashboard from './components/Dashboard';
import Login from './components/Login';
import Register from './components/Register';
import SimulationSetup from './components/SimulationSetup';
import SimulationHistory from './components/SimulationHistory';
import HowToPlay from './components/HowToPlay';
import SpectatorMode from './components/SpectatorMode';
import SimulationEnd from './components/SimulationEnd';
import './styles/global.css';
import './styles/dark-mode-enhanced.css';

export const AuthContext = createContext(null);
export function useAuth() { return useContext(AuthContext); }

export const DifficultyContext = createContext(null);
export function useDifficulty() { return useContext(DifficultyContext); }

const API = `${import.meta.env.VITE_API_URL}/api`;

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
  const [historyReturn, setHistoryReturn] = useState('setup'); // where back goes from history
  const [difficulty, setDifficulty]   = useState(null); // Difficulty configuration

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
            setView('setup'); // returning user, no active sim — skip tutorial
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

  // Fetch difficulty configuration when simulation changes
  useEffect(() => {
    if (!user || !simulationId) return;
    apiCall(`/difficulty/config?simulation_id=${simulationId}`)
      .then(config => setDifficulty(config))
      .catch(err => {
        console.error('Failed to load difficulty config:', err);
        setDifficulty(null);
      });
  }, [user, simulationId]);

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
      // Show tutorial only on very first login (no prior visit recorded)
      const hasVisited = localStorage.getItem('fb_visited');
      if (!hasVisited) {
        localStorage.setItem('fb_visited', '1');
        setView('howtoplay');
      } else {
        setView('setup');
      }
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

  const handleSimEnd = () => {
    // Simulation completed — show the end summary screen
    setView('ended');
  };

  const handleRestart = (newSimId, newKey, newInitState) => {
    persistSim(newSimId, newKey, newInitState);
    setSimulationId(newSimId);
    setSessionKey(newKey);
    setInitialState(newInitState);
    setView('dashboard');
  };

  const handleNewSim = () => {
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
    <ErrorBoundary>
    <AuthContext.Provider value={{ user, logout, theme, toggleTheme }}>
    <DifficultyContext.Provider value={difficulty}>
      <div className="app-root">
        {view === 'login'    && <Login onLogin={login} onRegister={() => setView('register')} />}
        {view === 'register' && <Register onRegister={login} onLogin={() => setView('login')} />}
        {view === 'howtoplay' && user && <HowToPlay onDone={() => setView('setup')} />}
        {view === 'history'  && user && <SimulationHistory onSelect={startSim} onExit={() => setView(historyReturn)} fromDashboard={historyReturn === 'dashboard'} />}
        {view2 === 'spectator' && <SpectatorMode onExit={() => setView2(null)} />}
        {view !== 'dashboard' && view2 !== 'spectator' && view === 'setup' && user && (
          <SimulationSetup onStart={startSim} onViewHistory={() => { setHistoryReturn('setup'); setView('history'); }} onSpectate={() => setView2('spectator')} onHowToPlay={() => setView('howtoplay')} />
        )}
        {view === 'dashboard' && view2 !== 'spectator' && user && simulationId && (
          <Dashboard
            simulationId={simulationId}
            sessionKey={sessionKey}
            initialState={initialState}
            onExit={exitSim}
            onSimulationEnd={handleSimEnd}
            onSpectate={() => setView2('spectator')}
            onHistory={() => { setHistoryReturn('dashboard'); setView('history'); }}
          />
        )}
        {view === 'ended' && simulationId && (
          <SimulationEnd
            simulationId={simulationId}
            onNewSim={handleNewSim}
            onRestart={handleRestart}
            onExit={handleNewSim}
          />
        )}
      </div>
    </DifficultyContext.Provider>
    </AuthContext.Provider>
    </ErrorBoundary>
  );
}
