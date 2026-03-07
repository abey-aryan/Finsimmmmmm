import React, { useState, useEffect } from 'react';
import { apiCall, useAuth } from '../App';

const LIFE_MODE_ICONS = {
  corporate_employee: '💼',
  startup_founder: '🚀',
  aggressive_trader: '📈',
  conservative_investor: '🛡️',
  debt_heavy: '⛓️',
};

const CRISIS_ICONS = {
  normal: '🌐',
  financial_crisis: '💥',
  hyperinflation: '💸',
  tech_boom: '🤖',
  war_economy: '⚔️',
};

const fmt = n => n >= 0 ? `$${n.toLocaleString()}` : `-$${Math.abs(n).toLocaleString()}`;

export default function SimulationSetup({ onStart, onViewHistory, onSpectate }) {
  const { user, logout, theme, toggleTheme } = useAuth();
  const [lifeModes, setLifeModes] = useState({});
  const [crisisPacks, setCrisisPacks] = useState({});
  const [selectedMode, setSelectedMode] = useState('corporate_employee');
  const [selectedCrisis, setSelectedCrisis] = useState('normal');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      apiCall('/simulation/life-modes'),
      apiCall('/simulation/crisis-packs'),
    ]).then(([modes, packs]) => {
      setLifeModes(modes);
      setCrisisPacks(packs);
    });
  }, []);

  const handleStart = async () => {
    setLoading(true); setError('');
    try {
      const data = await apiCall('/simulation/start', {
        method: 'POST',
        body: JSON.stringify({ life_mode: selectedMode, crisis_pack: selectedCrisis }),
      });
      onStart(data.simulation_id, data.session_key, data.initial_state);
    } catch (e) {
      console.error('Start simulation error:', e);
      setError(e.detail || e.message || JSON.stringify(e) || 'Failed to start simulation.');
      setLoading(false);
    }
  };

  const selected = lifeModes[selectedMode] || {};
  const crisis = crisisPacks[selectedCrisis] || {};

  return (
    <div style={{ minHeight: '100vh', padding: '40px 24px', maxWidth: 1100, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: 48 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
          <div className="auth-logo" style={{ textAlign: 'left', margin: 0 }}>BANDERSNATCH</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
              Welcome, <span style={{ color: 'var(--accent)' }}>{user?.name}</span>
            </div>
            <button onClick={toggleTheme} className="theme-toggle" title="Toggle theme">
              <div className="theme-toggle-thumb">{theme==='dark'?'🌙':'☀️'}</div>
            </button>
            {onSpectate && <button onClick={onSpectate} style={{
              background: 'transparent', border: '1px solid var(--border)', borderRadius: 8,
              padding: '6px 12px', cursor: 'pointer', color: 'var(--purple)',
              fontFamily: 'var(--font-mono)', fontSize: '0.72rem',
            }}>👁 Spectate</button>}
            <button onClick={logout} style={{
              background: 'transparent', border: '1px solid var(--border)', borderRadius: 8,
              padding: '6px 12px', cursor: 'pointer', color: 'var(--text-muted)',
              fontFamily: 'var(--font-mono)', fontSize: '0.72rem',
            }}>Sign out</button>
            <button onClick={onViewHistory} style={{
              background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8,
              padding: '6px 12px', cursor: 'pointer', color: 'var(--text-secondary)',
              fontFamily: 'var(--font-mono)', fontSize: '0.75rem', transition: 'var(--transition)',
            }}
            onMouseEnter={e => { e.target.style.borderColor = 'var(--accent)'; e.target.style.color = 'var(--accent)'; }}
            onMouseLeave={e => { e.target.style.borderColor = 'var(--border)'; e.target.style.color = 'var(--text-secondary)'; }}>
              📊 View History
            </button>
          </div>
        </div>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '2.5rem', fontWeight: 800, marginBottom: 8 }}>
          Choose Your Life
        </h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          Every financial path has a different starting position. Choose wisely — consequences are real.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 32 }}>
        {/* Left — life modes */}
        <div>
          <div className="card-title" style={{ marginBottom: 16 }}>// Select Life Mode</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {Object.entries(lifeModes).map(([key, cfg]) => (
              <button
                key={key}
                onClick={() => setSelectedMode(key)}
                style={{
                  background: selectedMode === key ? 'var(--surface-3)' : 'var(--surface)',
                  border: `1px solid ${selectedMode === key ? 'var(--accent)' : 'var(--border)'}`,
                  borderRadius: 'var(--radius)',
                  padding: '16px 20px',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 16,
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'var(--transition)',
                  boxShadow: selectedMode === key ? 'var(--shadow-accent)' : 'none',
                }}
              >
                <span style={{ fontSize: '1.8rem', lineHeight: 1 }}>{LIFE_MODE_ICONS[key]}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontFamily: 'var(--font-display)', fontWeight: 600, color: selectedMode === key ? 'var(--accent)' : 'var(--text-primary)', marginBottom: 4 }}>
                    {key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}
                  </div>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', lineHeight: 1.5 }}>{cfg.description}</div>
                  <div style={{ display: 'flex', gap: 12, marginTop: 10, flexWrap: 'wrap' }}>
                    {[
                      ['Cash', cfg.cash],
                      ['Stocks', cfg.stocks],
                      ['Gold', cfg.gold],
                      ['Debt', cfg.debt],
                    ].map(([label, val]) => (
                      <span key={label} style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: label === 'Debt' ? 'var(--red)' : 'var(--text-secondary)' }}>
                        {label}: <span style={{ color: label === 'Debt' ? 'var(--red)' : 'var(--text-primary)' }}>{fmt(val)}</span>
                      </span>
                    ))}
                  </div>
                </div>
                {selectedMode === key && (
                  <span style={{ color: 'var(--accent)', fontSize: '1.2rem' }}>✓</span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Right — crisis packs + preview */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div>
            <div className="card-title" style={{ marginBottom: 16 }}>// Select Economic Environment</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {Object.entries(crisisPacks).map(([key, cfg]) => (
                <button
                  key={key}
                  onClick={() => setSelectedCrisis(key)}
                  style={{
                    background: selectedCrisis === key ? 'var(--surface-3)' : 'var(--surface)',
                    border: `1px solid ${selectedCrisis === key ? 'var(--gold)' : 'var(--border)'}`,
                    borderRadius: 'var(--radius)',
                    padding: '14px 18px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 14,
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'var(--transition)',
                  }}
                >
                  <span style={{ fontSize: '1.5rem' }}>{CRISIS_ICONS[key]}</span>
                  <div>
                    <div style={{ fontFamily: 'var(--font-display)', fontWeight: 600, color: selectedCrisis === key ? 'var(--gold)' : 'var(--text-primary)', fontSize: '0.9rem' }}>
                      {key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}
                    </div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: 2 }}>{cfg.description}</div>
                  </div>
                  {selectedCrisis === key && <span style={{ color: 'var(--gold)', marginLeft: 'auto' }}>✓</span>}
                </button>
              ))}
            </div>
          </div>

          {/* Preview card */}
          {selected.salary && (
            <div className="card" style={{ borderColor: 'var(--border-bright)' }}>
              <div className="card-title" style={{ marginBottom: 16 }}>// Simulation Preview</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
                {[
                  { label: 'Annual Salary', value: fmt(selected.salary), color: 'var(--green)' },
                  { label: 'Starting Cash', value: fmt(selected.cash), color: 'var(--accent)' },
                  { label: 'Stock Portfolio', value: fmt(selected.stocks), color: 'var(--purple)' },
                  { label: 'Starting Debt', value: fmt(selected.debt), color: 'var(--red)' },
                ].map(item => (
                  <div key={item.label} style={{ background: 'var(--bg-2)', borderRadius: 8, padding: 12 }}>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--text-muted)', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.1em' }}>{item.label}</div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.1rem', color: item.color }}>{item.value}</div>
                  </div>
                ))}
              </div>
              <div style={{ background: 'var(--bg-2)', borderRadius: 8, padding: 12, marginBottom: 20 }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--text-muted)', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.1em' }}>Economic Environment</div>
                <div style={{ color: 'var(--gold)', fontSize: '0.85rem' }}>{crisis.description}</div>
              </div>

              {error && (
                <div style={{
                  background: 'var(--red-dim)',
                  border: '1px solid var(--red)',
                  borderRadius: 8,
                  padding: '12px 16px',
                  marginBottom: 12,
                  color: 'var(--red)',
                  fontSize: '0.85rem',
                  fontFamily: 'var(--font-mono)',
                }}>
                  {error}
                </div>
              )}

              <button className="btn btn-primary btn-lg w-full" onClick={handleStart} disabled={loading}>
                {loading ? <><span className="spinner" /> Initializing…</> : `Launch Simulation →`}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
