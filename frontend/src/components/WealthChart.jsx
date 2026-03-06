import React, { useState } from 'react';
import {
  AreaChart, Area, LineChart, Line, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, ReferenceLine, ComposedChart,
} from 'recharts';

const fmt = v => {
  if (Math.abs(v) >= 1_000_000) return `$${(v / 1_000_000).toFixed(1)}M`;
  if (Math.abs(v) >= 1_000) return `$${(v / 1_000).toFixed(0)}k`;
  return `$${v.toFixed(0)}`;
};

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: 'var(--surface)',
      border: '1px solid var(--border-bright)',
      borderRadius: 10,
      padding: '12px 16px',
      fontFamily: 'var(--font-mono)',
      fontSize: '0.75rem',
      boxShadow: 'var(--shadow)',
    }}>
      <div style={{ color: 'var(--accent)', marginBottom: 8, fontWeight: 600 }}>{label}</div>
      {payload.map((p, i) => (
        <div key={i} style={{ color: p.color, marginBottom: 4 }}>
          {p.name}: <span style={{ color: 'var(--text-primary)' }}>{fmt(p.value)}</span>
        </div>
      ))}
    </div>
  );
};

const CHART_VIEWS = ['Net Worth', 'Assets vs Liabilities', 'P&L', 'Combined'];

export default function WealthChart({ wealthHistory = [] }) {
  const [view, setView] = useState('Net Worth');

  if (!wealthHistory || wealthHistory.length === 0) {
    return (
      <div className="card" style={{ height: 400, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 12 }}>
        <div style={{ fontSize: '3rem' }}>📊</div>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem' }}>No Data Yet</div>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Process at least one quarter to see your wealth chart.</p>
      </div>
    );
  }

  const data = wealthHistory.map(h => ({
    ...h,
    assets: h.assets,
    liabilities: h.liabilities,
    pnl: h.pnl,
    net_worth: h.net_worth,
  }));

  const maxNW = Math.max(...data.map(d => d.net_worth));
  const minNW = Math.min(...data.map(d => d.net_worth));
  const totalReturn = wealthHistory.length > 1
    ? ((wealthHistory[wealthHistory.length - 1].net_worth - wealthHistory[0].net_worth) / Math.abs(wealthHistory[0].net_worth || 1)) * 100
    : 0;

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Summary row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
        {[
          { label: 'Quarters Played', val: wealthHistory.length, color: 'var(--accent)' },
          { label: 'Current Net Worth', val: fmt(data[data.length - 1]?.net_worth || 0), color: 'var(--green)' },
          { label: 'Peak Net Worth', val: fmt(maxNW), color: 'var(--purple)' },
          { label: 'Total Return', val: `${totalReturn >= 0 ? '+' : ''}${totalReturn.toFixed(1)}%`, color: totalReturn >= 0 ? 'var(--green)' : 'var(--red)' },
        ].map(item => (
          <div key={item.label} className="card" style={{ textAlign: 'center' }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.4rem', color: item.color, marginBottom: 4 }}>{item.val}</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>{item.label}</div>
          </div>
        ))}
      </div>

      {/* Chart selector */}
      <div style={{ display: 'flex', gap: 8 }}>
        {CHART_VIEWS.map(v => (
          <button key={v} onClick={() => setView(v)}
            style={{
              background: view === v ? 'var(--surface-3)' : 'var(--surface)',
              border: `1px solid ${view === v ? 'var(--accent)' : 'var(--border)'}`,
              borderRadius: 8, padding: '6px 16px', cursor: 'pointer',
              color: view === v ? 'var(--accent)' : 'var(--text-secondary)',
              fontFamily: 'var(--font-mono)', fontSize: '0.75rem', transition: 'var(--transition)',
            }}>
            {v}
          </button>
        ))}
      </div>

      {/* Chart */}
      <div className="card" style={{ padding: 24, height: 380 }}>
        <div className="card-title" style={{ marginBottom: 20 }}>// {view} over Time</div>
        <ResponsiveContainer width="100%" height={300}>
          {view === 'Net Worth' ? (
            <AreaChart data={data}>
              <defs>
                <linearGradient id="nwGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#00d4ff" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#00d4ff" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(99,179,237,0.06)" />
              <XAxis dataKey="quarter" tick={{ fontFamily: 'DM Mono', fontSize: 10, fill: '#4a6080' }} />
              <YAxis tickFormatter={fmt} tick={{ fontFamily: 'DM Mono', fontSize: 10, fill: '#4a6080' }} width={70} />
              <Tooltip content={<CustomTooltip />} />
              <ReferenceLine y={0} stroke="rgba(255,69,96,0.4)" strokeDasharray="4 4" />
              <Area type="monotone" dataKey="net_worth" name="Net Worth" stroke="#00d4ff" fill="url(#nwGrad)" strokeWidth={2} dot={{ r: 4, fill: '#00d4ff' }} />
            </AreaChart>
          ) : view === 'Assets vs Liabilities' ? (
            <ComposedChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(99,179,237,0.06)" />
              <XAxis dataKey="quarter" tick={{ fontFamily: 'DM Mono', fontSize: 10, fill: '#4a6080' }} />
              <YAxis tickFormatter={fmt} tick={{ fontFamily: 'DM Mono', fontSize: 10, fill: '#4a6080' }} width={70} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontFamily: 'DM Mono', fontSize: '0.72rem', color: '#8ba3c7' }} />
              <Area type="monotone" dataKey="assets" name="Total Assets" stroke="#00ff88" fill="rgba(0,255,136,0.1)" strokeWidth={2} />
              <Area type="monotone" dataKey="liabilities" name="Total Liabilities" stroke="#ff4560" fill="rgba(255,69,96,0.1)" strokeWidth={2} />
            </ComposedChart>
          ) : view === 'P&L' ? (
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(99,179,237,0.06)" />
              <XAxis dataKey="quarter" tick={{ fontFamily: 'DM Mono', fontSize: 10, fill: '#4a6080' }} />
              <YAxis tickFormatter={fmt} tick={{ fontFamily: 'DM Mono', fontSize: 10, fill: '#4a6080' }} width={70} />
              <Tooltip content={<CustomTooltip />} />
              <ReferenceLine y={0} stroke="rgba(99,179,237,0.3)" />
              <Bar dataKey="pnl" name="Quarterly P&L" radius={[4, 4, 0, 0]}
                fill="#00d4ff"
                label={false}
              />
            </BarChart>
          ) : (
            <ComposedChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(99,179,237,0.06)" />
              <XAxis dataKey="quarter" tick={{ fontFamily: 'DM Mono', fontSize: 10, fill: '#4a6080' }} />
              <YAxis tickFormatter={fmt} tick={{ fontFamily: 'DM Mono', fontSize: 10, fill: '#4a6080' }} width={70} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontFamily: 'DM Mono', fontSize: '0.72rem', color: '#8ba3c7' }} />
              <Area type="monotone" dataKey="net_worth" name="Net Worth" stroke="#00d4ff" fill="rgba(0,212,255,0.08)" strokeWidth={2} />
              <Line type="monotone" dataKey="assets" name="Assets" stroke="#00ff88" strokeWidth={1.5} dot={false} />
              <Line type="monotone" dataKey="liabilities" name="Liabilities" stroke="#ff4560" strokeWidth={1.5} dot={false} />
              <Bar dataKey="pnl" name="P&L" fill="rgba(167,139,250,0.6)" radius={[2, 2, 0, 0]} />
            </ComposedChart>
          )}
        </ResponsiveContainer>
      </div>

      {/* ── Quarter history table ── */}
      <div className="card">
        <div className="card-title" style={{ marginBottom: 16 }}>// Quarter History</div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: 'var(--font-mono)', fontSize: '0.78rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                {['Quarter', 'Net Worth', 'Assets', 'Liabilities', 'P&L'].map(h => (
                  <th key={h} style={{ padding: '8px 12px', textAlign: 'right', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', fontSize: '0.65rem', fontWeight: 500 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...data].reverse().map((row, i) => (
                <tr key={i} style={{ borderBottom: '1px solid var(--border)', transition: 'var(--transition)' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-2)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                  <td style={{ padding: '10px 12px', color: 'var(--text-secondary)' }}>{row.quarter}</td>
                  <td style={{ padding: '10px 12px', textAlign: 'right', color: row.net_worth >= 0 ? 'var(--green)' : 'var(--red)' }}>{fmt(row.net_worth)}</td>
                  <td style={{ padding: '10px 12px', textAlign: 'right', color: 'var(--accent)' }}>{fmt(row.assets)}</td>
                  <td style={{ padding: '10px 12px', textAlign: 'right', color: 'var(--red)' }}>{fmt(row.liabilities)}</td>
                  <td style={{ padding: '10px 12px', textAlign: 'right', color: row.pnl >= 0 ? 'var(--green)' : 'var(--red)' }}>{(row.pnl >= 0 ? '+' : '')}{fmt(row.pnl)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
