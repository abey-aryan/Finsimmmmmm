import React, { useState, useEffect } from 'react';
import { apiCall } from '../App';

export default function SpectatorMode({ onExit }) {
  const [sims, setSims] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiCall('/simulation/public').then(d => { setSims(d.simulations || []); setLoading(false); }).catch(() => setLoading(false));
    const id = setInterval(() => {
      if (selected) apiCall('/simulation/public').then(d => setSims(d.simulations || [])).catch(() => {});
    }, 10000);
    return () => clearInterval(id);
  }, [selected]);

  const fmt = n => (n ?? 0).toLocaleString(undefined, { maximumFractionDigits: 0 });
  const sentimentColor = s => s === 'crash' ? 'var(--red)' : s === 'bear' ? 'var(--orange)' : s === 'bull' ? 'var(--green)' : s === 'boom' ? 'var(--gold)' : 'var(--text-muted)';

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-0)' }}>
      <div className="spectator-banner">
        <div className="spectator-pulse" />
        <span>SPECTATOR MODE — Live simulations</span>
        <span style={{ color: 'var(--text-muted)', marginLeft: 'auto' }}>{sims.filter(s => s.is_active).length} active</span>
        <button className="btn btn-ghost btn-sm" onClick={onExit} style={{ color: 'var(--text-muted)' }}>Exit</button>
      </div>

      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '32px 24px' }}>
        <div style={{ marginBottom: 24 }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.8rem', fontWeight: 800, marginBottom: 4 }}>
            Live Simulations
          </div>
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
            Watch other players in real-time. Spectator mode — read only.
          </div>
        </div>

        {loading && <div style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: '0.78rem' }}>Loading simulations...</div>}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
          {sims.map(sim => (
            <div key={sim.id} className="card" style={{ cursor: 'pointer' }} onClick={() => setSelected(sim.id)}
              onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--border-bright)'}
              onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                <div>
                  <div style={{ fontWeight: 600, marginBottom: 2 }}>{sim.username}</div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--text-muted)' }}>
                    {sim.life_mode?.replace(/_/g, ' ')} · Q{sim.current_quarter}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  {sim.is_active && <span className="badge badge-green">LIVE</span>}
                  {sim.sentiment && <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.62rem', color: sentimentColor(sim.sentiment) }}>
                    {sim.sentiment?.toUpperCase()}
                  </span>}
                </div>
              </div>
              <div className="grid-2" style={{ gap: 8 }}>
                <div className="stat-tile">
                  <div className="stat-label">Net Worth</div>
                  <div className={`stat-value ${sim.net_worth > sim.initial_net_worth ? 'green' : 'red'}`}>
                    ${fmt(sim.net_worth)}
                  </div>
                </div>
                <div className="stat-tile">
                  <div className="stat-label">Return</div>
                  <div className={`stat-value ${sim.total_return >= 0 ? 'green' : 'red'}`}>
                    {sim.total_return >= 0 ? '+' : ''}{sim.total_return?.toFixed(1)}%
                  </div>
                </div>
              </div>
              {sim.last_action && (
                <div style={{ marginTop: 10, fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--text-muted)', borderTop: '1px solid var(--border)', paddingTop: 8 }}>
                  Last: <span style={{ color: 'var(--text-secondary)' }}>{sim.last_action}</span>
                </div>
              )}
            </div>
          ))}
          {sims.length === 0 && !loading && (
            <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: 48, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: '0.78rem' }}>
              No active public simulations right now. Start your own!
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
