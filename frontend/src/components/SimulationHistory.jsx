import React, { useState, useEffect } from 'react';
import { apiCall, useAuth } from '../App';

const LIFE_MODE_ICONS = {
  corporate_employee: '💼',
  startup_founder: '🚀',
  aggressive_trader: '📈',
  conservative_investor: '🛡️',
  debt_heavy: '⛓️',
};

const fmt = n => n >= 0 ? `$${n.toLocaleString(undefined, {maximumFractionDigits: 0})}` : `-$${Math.abs(n).toLocaleString(undefined, {maximumFractionDigits: 0})}`;

export default function SimulationHistory({ onSelect, onExit }) {
  const { user } = useAuth();
  const [simulations, setSimulations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSim, setSelectedSim] = useState(null);
  const [simDetails, setSimDetails] = useState(null);

  useEffect(() => {
    apiCall('/simulation/list')
      .then(d => {
        setSimulations(d.simulations || []);
        setLoading(false);
      })
      .catch(e => {
        console.error('Failed to load simulations:', e);
        setLoading(false);
      });
  }, []);

  const viewDetails = async (sim) => {
    setSelectedSim(sim);
    try {
      const details = await apiCall(`/simulation/${sim.id}/history`);
      setSimDetails(details);
    } catch (e) {
      console.error('Failed to load simulation details:', e);
    }
  };

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', padding: '40px 24px', maxWidth: 1100, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>Loading simulations...</div>
      </div>
    );
  }

  if (selectedSim && simDetails) {
    return (
      <div style={{ minHeight: '100vh', padding: '40px 24px', maxWidth: 1100, margin: '0 auto' }}>
        <button onClick={() => { setSelectedSim(null); setSimDetails(null); }}
          style={{
            background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8,
            padding: '8px 16px', cursor: 'pointer', color: 'var(--text-secondary)',
            fontFamily: 'var(--font-mono)', fontSize: '0.8rem', marginBottom: 24,
          }}>
          ← Back to List
        </button>

        <div style={{ marginBottom: 32 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
            <span style={{ fontSize: '1.8rem' }}>{LIFE_MODE_ICONS[selectedSim.life_mode] || '📊'}</span>
            <div>
              <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', fontWeight: 800, margin: 0 }}>
                {selectedSim.life_mode.replace(/_/g, ' ').toUpperCase()}
              </h1>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                {selectedSim.crisis_pack.replace(/_/g, ' ').toUpperCase()} | {selectedSim.quarters_completed} quarters | {selectedSim.is_active ? '🔴 ACTIVE' : '🟢 ENDED'}
              </div>
            </div>
          </div>
        </div>

        {/* Wealth timeline */}
        <div className="card" style={{ marginBottom: 32 }}>
          <div className="card-title" style={{ marginBottom: 20 }}>// Wealth Timeline</div>
          <div style={{ display: 'grid', gap: 12 }}>
            {simDetails.wealth_timeline?.map((q, i) => {
              const color = q.pnl >= 0 ? 'var(--green)' : 'var(--red)';
              return (
                <div key={i} style={{
                  background: 'var(--bg-2)', borderRadius: 8, padding: '12px 16px',
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  fontFamily: 'var(--font-mono)', fontSize: '0.85rem',
                }}>
                  <div style={{ color: 'var(--text-secondary)' }}>{q.label}</div>
                  <div style={{ display: 'flex', gap: 24 }}>
                    <div>
                      <span style={{ color: 'var(--text-muted)' }}>Assets: </span>
                      <span style={{ color: 'var(--accent)' }}>{fmt(q.assets)}</span>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-muted)' }}>Liabilities: </span>
                      <span style={{ color: 'var(--red)' }}>{fmt(q.liabilities)}</span>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-muted)' }}>Net Worth: </span>
                      <span style={{ color: color, fontWeight: 600 }}>{fmt(q.net_worth)}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Key metrics */}
        {simDetails.quarters?.[simDetails.quarters.length - 1] && (
          <div className="card">
            <div className="card-title" style={{ marginBottom: 16 }}>// Final Quarter Summary</div>
            <div style={{
              display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
              gap: 12,
            }}>
              {[
                { label: 'Final Net Worth', value: simDetails.quarters[simDetails.quarters.length - 1].net_worth, color: 'var(--accent)' },
                { label: 'Total Assets', value: simDetails.quarters[simDetails.quarters.length - 1].total_assets, color: 'var(--green)' },
                { label: 'Total Debt', value: -simDetails.quarters[simDetails.quarters.length - 1].total_debt, color: 'var(--red)' },
              ].map(m => (
                <div key={m.label} style={{
                  background: 'var(--bg-2)', borderRadius: 8, padding: '12px',
                  textAlign: 'center', fontFamily: 'var(--font-mono)',
                }}>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.7rem', marginBottom: 4 }}>{m.label}</div>
                  <div style={{ color: m.color, fontSize: '1.2rem', fontWeight: 700 }}>
                    {fmt(m.value)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', padding: '40px 24px', maxWidth: 1100, margin: '0 auto' }}>
      <div style={{ marginBottom: 32 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
          <div className="auth-logo" style={{ textAlign: 'left', margin: 0 }}>BANDERSNATCH</div>
          <button onClick={onExit}
            style={{
              background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8,
              padding: '8px 16px', cursor: 'pointer', color: 'var(--text-secondary)',
              fontFamily: 'var(--font-mono)', fontSize: '0.8rem',
            }}>
            Back to Setup
          </button>
        </div>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '2.5rem', fontWeight: 800, marginBottom: 8, margin: 0 }}>
          Your Simulations
        </h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          Review your past financial journeys and learn from your decisions.
        </p>
      </div>

      {simulations.length === 0 ? (
        <div style={{
          textAlign: 'center', padding: '80px 24px', color: 'var(--text-secondary)',
        }}>
          <div style={{ fontSize: '3rem', marginBottom: 16 }}>📊</div>
          <div style={{ fontSize: '1.2rem', marginBottom: 8 }}>No simulations yet</div>
          <div style={{ fontSize: '0.9rem' }}>Start your first simulation to see it here!</div>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 16 }}>
          {simulations.map(sim => (
            <button key={sim.id} onClick={() => viewDetails(sim)}
              style={{
                all: 'unset', cursor: 'pointer',
                background: 'var(--surface)', border: '1px solid var(--border)',
                borderRadius: 'var(--radius)', padding: '20px 24px',
                display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 32,
                alignItems: 'center', transition: 'var(--transition)',
                opacity: 0.9,
              }}
              onMouseEnter={e => { e.target.style.background = 'var(--surface-2)'; e.target.style.borderColor = 'var(--accent)'; e.target.style.opacity = '1'; }}
              onMouseLeave={e => { e.target.style.background = 'var(--surface)'; e.target.style.borderColor = 'var(--border)'; e.target.style.opacity = '0.9'; }}
            >
              <div style={{ textAlign: 'left' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
                  <span style={{ fontSize: '1.5rem' }}>{LIFE_MODE_ICONS[sim.life_mode] || '📊'}</span>
                  <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 600, margin: 0 }}>
                    {sim.life_mode.replace(/_/g, ' ').toUpperCase()}
                  </h3>
                </div>
                <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                  {sim.crisis_pack.replace(/_/g, ' ').toUpperCase()}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 24, fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>
                <div>
                  <div style={{ color: 'var(--text-muted)', marginBottom: 4 }}>Quarters</div>
                  <div style={{ color: 'var(--accent)', fontWeight: 700 }}>{sim.quarters_completed}</div>
                </div>
                <div>
                  <div style={{ color: 'var(--text-muted)', marginBottom: 4 }}>Start Net Worth</div>
                  <div style={{ color: 'var(--green)' }}>{fmt(sim.initial_net_worth)}</div>
                </div>
                <div>
                  <div style={{ color: 'var(--text-muted)', marginBottom: 4 }}>Status</div>
                  <div style={{ color: sim.is_active ? 'var(--gold)' : 'var(--green)' }}>
                    {sim.is_active ? '🔴 ACTIVE' : '🟢 ENDED'}
                  </div>
                </div>
              </div>

              <div style={{ color: 'var(--accent)', fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>
                View Details →
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
