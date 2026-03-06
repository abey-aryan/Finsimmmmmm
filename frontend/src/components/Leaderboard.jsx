import React, { useState, useEffect } from 'react';
import { apiCall } from '../App';

const LIFE_MODE_ICONS = {
  'Corporate Employee': '💼',
  'Startup Founder': '🚀',
  'Aggressive Trader': '📈',
  'Conservative Investor': '🛡️',
  'Debt Heavy': '⛓️',
};

const fmt = n => {
  if (n == null) return '—';
  if (Math.abs(n) >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (Math.abs(n) >= 1_000) return `$${(n / 1_000).toFixed(0)}k`;
  return `$${n.toFixed(0)}`;
};

const MEDALS = ['🥇', '🥈', '🥉'];

export default function Leaderboard() {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');

  useEffect(() => {
    apiCall(`/leaderboard${filter ? `?life_mode=${filter}` : ''}`)
      .then(d => { setEntries(d.leaderboard || []); setLoading(false); })
      .catch(() => setLoading(false));
  }, [filter]);

  const MODES = ['', 'corporate_employee', 'startup_founder', 'aggressive_trader', 'conservative_investor', 'debt_heavy'];
  const MODE_LABELS = { '': 'All Modes', corporate_employee: '💼 Corporate', startup_founder: '🚀 Startup', aggressive_trader: '📈 Trader', conservative_investor: '🛡️ Conservative', debt_heavy: '⛓️ Debt Heavy' };

  return (
    <div className="fade-in">
      {/* Header */}
      <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: 700, marginBottom: 4 }}>🏆 Global Leaderboard</div>
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Top performers ranked by composite score</div>
        </div>
        <select className="form-select" style={{ width: 'auto' }} value={filter} onChange={e => setFilter(e.target.value)}>
          {MODES.map(m => <option key={m} value={m}>{MODE_LABELS[m]}</option>)}
        </select>
      </div>

      {/* Top 3 podium */}
      {entries.length >= 3 && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.1fr 1fr', gap: 16, marginBottom: 28, alignItems: 'flex-end' }}>
          {[entries[1], entries[0], entries[2]].map((entry, podiumPos) => {
            const actualRank = podiumPos === 0 ? 2 : podiumPos === 1 ? 1 : 3;
            const heights = [180, 220, 160];
            return (
              <div key={entry.username} className="card" style={{
                textAlign: 'center',
                borderColor: actualRank === 1 ? 'var(--gold)66' : 'var(--border)',
                height: heights[podiumPos],
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                background: actualRank === 1 ? 'linear-gradient(180deg, var(--gold-dim), var(--surface))' : 'var(--surface)',
              }}>
                <div style={{ fontSize: '2rem', marginBottom: 8 }}>{MEDALS[actualRank - 1]}</div>
                <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.95rem', marginBottom: 4 }}>{entry.username}</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: 8 }}>{entry.life_mode}</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.1rem', color: 'var(--gold)' }}>{fmt(entry.net_worth)}</div>
              </div>
            );
          })}
        </div>
      )}

      {/* Full table */}
      <div className="card">
        {loading ? (
          <div style={{ textAlign: 'center', padding: 40 }}><span className="spinner" /></div>
        ) : entries.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 60, color: 'var(--text-muted)' }}>
            <div style={{ fontSize: '2rem', marginBottom: 12 }}>🏜️</div>
            No entries yet. Complete a simulation to appear here!
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                {['Rank', 'Player', 'Mode', 'Net Worth', 'Return %', 'Tax Eff.', 'Ethics', 'Score', 'Quarters'].map(h => (
                  <th key={h} style={{ padding: '10px 14px', textAlign: h === 'Rank' ? 'center' : 'right', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', fontSize: '0.65rem', fontWeight: 500 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {entries.map((entry, i) => (
                <tr key={i} style={{ borderBottom: '1px solid var(--border)', transition: 'var(--transition)' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-2)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                  <td style={{ padding: '12px 14px', textAlign: 'center', fontSize: '1.1rem' }}>{MEDALS[i] || `#${entry.rank}`}</td>
                  <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                    <div style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{entry.username}</div>
                  </td>
                  <td style={{ padding: '12px 14px', textAlign: 'right', color: 'var(--text-secondary)', fontSize: '0.75rem' }}>{entry.life_mode}</td>
                  <td style={{ padding: '12px 14px', textAlign: 'right', color: entry.net_worth >= 0 ? 'var(--green)' : 'var(--red)' }}>{fmt(entry.net_worth)}</td>
                  <td style={{ padding: '12px 14px', textAlign: 'right', color: entry.risk_adjusted_return >= 0 ? 'var(--green)' : 'var(--red)' }}>
                    {entry.risk_adjusted_return >= 0 ? '+' : ''}{(entry.risk_adjusted_return || 0).toFixed(1)}%
                  </td>
                  <td style={{ padding: '12px 14px', textAlign: 'right', color: entry.tax_efficiency_score >= 70 ? 'var(--green)' : 'var(--gold)' }}>
                    {(entry.tax_efficiency_score || 0).toFixed(0)}/100
                  </td>
                  <td style={{ padding: '12px 14px', textAlign: 'right', color: entry.ethical_score >= 80 ? 'var(--green)' : entry.ethical_score >= 50 ? 'var(--gold)' : 'var(--red)' }}>
                    {(entry.ethical_score || 0).toFixed(0)}/100
                  </td>
                  <td style={{ padding: '12px 14px', textAlign: 'right', color: 'var(--accent)', fontWeight: 600 }}>
                    {(entry.total_score || 0).toFixed(0)}
                  </td>
                  <td style={{ padding: '12px 14px', textAlign: 'right', color: 'var(--text-secondary)' }}>{entry.quarters_survived}Q</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Score explanation */}
      <div className="card" style={{ marginTop: 24 }}>
        <div className="card-title" style={{ marginBottom: 12 }}>// Score Calculation</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
          {[
            { label: 'Net Worth', weight: '40%', color: 'var(--green)', desc: 'Absolute wealth accumulated' },
            { label: 'Total Return %', weight: '30%', color: 'var(--accent)', desc: 'Growth relative to starting point' },
            { label: 'Tax Efficiency', weight: '15%', color: 'var(--purple)', desc: 'How well you minimized taxes' },
            { label: 'Ethical Score', weight: '15%', color: 'var(--gold)', desc: 'Penalty for grey-zone actions' },
          ].map(item => (
            <div key={item.label} style={{ background: 'var(--bg-2)', borderRadius: 10, padding: 14 }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.4rem', fontWeight: 600, color: item.color, marginBottom: 4 }}>{item.weight}</div>
              <div style={{ fontWeight: 600, fontSize: '0.85rem', marginBottom: 4 }}>{item.label}</div>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>{item.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
