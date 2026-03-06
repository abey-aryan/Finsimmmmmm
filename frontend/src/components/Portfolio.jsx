import React from 'react';

const fmt = (n, dec = 0) => {
  if (n == null) return '—';
  return (n < 0 ? '-' : '') + '$' + Math.abs(n).toLocaleString(undefined, { maximumFractionDigits: dec, minimumFractionDigits: dec });
};
const fmtPct = n => (n >= 0 ? '+' : '') + (n || 0).toFixed(2) + '%';

function StatCard({ label, value, sub, color, icon }) {
  return (
    <div className="card" style={{ borderColor: color ? `${color}44` : 'var(--border)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
        <span style={{ fontSize: '1.4rem' }}>{icon}</span>
        {sub && <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: sub.startsWith('+') ? 'var(--green)' : sub.startsWith('-') ? 'var(--red)' : 'var(--text-muted)' }}>{sub}</span>}
      </div>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.5rem', color: color || 'var(--text-primary)', marginBottom: 4 }}>{value}</div>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.12em' }}>{label}</div>
    </div>
  );
}

function AllocationBar({ assets }) {
  if (!assets) return null;
  const total = assets.total_assets || 1;
  const bars = [
    { label: 'Cash', val: assets.cash, color: 'var(--accent)' },
    { label: 'Stocks', val: assets.stocks, color: 'var(--green)' },
    { label: 'Gold', val: assets.gold, color: 'var(--gold)' },
    { label: 'Other', val: assets.other_investments, color: 'var(--purple)' },
  ];
  return (
    <div>
      <div style={{ display: 'flex', height: 8, borderRadius: 4, overflow: 'hidden', gap: 1, marginBottom: 12 }}>
        {bars.map(b => (
          <div key={b.label} style={{ width: `${(b.val / total) * 100}%`, background: b.color, transition: 'width 0.5s ease' }} />
        ))}
      </div>
      <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
        {bars.map(b => (
          <div key={b.label} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div style={{ width: 8, height: 8, borderRadius: 2, background: b.color }} />
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
              {b.label} <span style={{ color: 'var(--text-primary)' }}>{fmt(b.val)}</span>
              <span style={{ color: 'var(--text-muted)' }}> ({((b.val / total) * 100).toFixed(1)}%)</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function AlertList({ alerts = [] }) {
  if (!alerts.length) return null;
  const typeClass = { danger: 'alert-danger', warning: 'alert-warning', success: 'alert-success', info: 'alert-info' };
  return (
    <div>
      {alerts.map((a, i) => (
        <div key={i} className={`alert ${typeClass[a.type] || 'alert-info'}`}>
          {a.icon} {a.message}
        </div>
      ))}
    </div>
  );
}

export default function Portfolio({ balanceSheet, quarterResult, wealthHistory, simulationId, onEndSimulation, processing }) {
  if (!balanceSheet) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: 400, gap: 16 }}>
        <div style={{ fontSize: '4rem' }}>🏦</div>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', fontWeight: 700 }}>Ready to Begin</div>
        <p style={{ color: 'var(--text-secondary)', textAlign: 'center', maxWidth: 360 }}>
          Go to <strong style={{ color: 'var(--accent)' }}>Decisions</strong> tab to take your first quarterly action and see your portfolio.
        </p>
      </div>
    );
  }

  const { header, assets, liabilities, metrics, market_context, events_summary, rating, alerts } = balanceSheet;

  return (
    <div className="fade-in">
      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: 700 }}>{header?.period} Balance Sheet</div>
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', fontFamily: 'var(--font-mono)' }}>{header?.life_mode} · {header?.user_name}</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            background: `${rating?.color}22`,
            border: `1px solid ${rating?.color}66`,
            borderRadius: 12,
            padding: '8px 20px',
            textAlign: 'center',
          }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.8rem', fontWeight: 800, color: rating?.color }}>{rating?.grade}</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.6rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>{rating?.label}</div>
          </div>
          <button className="btn btn-danger btn-sm" onClick={onEndSimulation} disabled={processing}>
            End Simulation
          </button>
        </div>
      </div>

      {/* ── Alerts ── */}
      <AlertList alerts={alerts} />

      {/* ── Stat cards ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
        <StatCard icon="💎" label="Net Worth" value={fmt(metrics?.net_worth)} color={metrics?.net_worth >= 0 ? 'var(--green)' : 'var(--red)'} sub={fmtPct(metrics?.quarterly_pnl_pct)} />
        <StatCard icon="📦" label="Total Assets" value={fmt(assets?.total_assets)} color="var(--accent)" />
        <StatCard icon="⛓️" label="Total Liabilities" value={fmt(liabilities?.total_liabilities)} color="var(--red)" />
        <StatCard icon="💰" label="Quarterly P&L" value={fmt(metrics?.quarterly_pnl)} color={metrics?.quarterly_pnl >= 0 ? 'var(--green)' : 'var(--red)'} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 24, marginBottom: 24 }}>
        {/* Assets breakdown */}
        <div className="card">
          <div className="card-title" style={{ marginBottom: 16 }}>Asset Allocation</div>
          <AllocationBar assets={assets} />
          <div className="separator" />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            {[
              { label: 'Cash', val: assets?.cash, icon: '💵' },
              { label: 'Stocks', val: assets?.stocks, icon: '📈' },
              { label: 'Gold', val: assets?.gold, icon: '🥇' },
              { label: 'Other', val: assets?.other_investments, icon: '🏗️' },
            ].map(item => (
              <div key={item.label} style={{ background: 'var(--bg-2)', borderRadius: 8, padding: 12 }}>
                <div style={{ fontSize: '1.2rem', marginBottom: 4 }}>{item.icon}</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1rem', color: 'var(--text-primary)' }}>{fmt(item.val)}</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginTop: 2 }}>{item.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Key metrics */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <div className="card-title" style={{ marginBottom: 12 }}>Income & Tax</div>
            {[
              { label: 'Quarterly Salary', val: metrics?.salary_income, color: 'var(--green)' },
              { label: 'Tax Paid', val: metrics?.tax_paid, color: 'var(--red)' },
              { label: 'After-Tax Income', val: metrics?.after_tax_income, color: 'var(--accent)' },
            ].map(item => (
              <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>{item.label}</span>
                <span style={{ fontFamily: 'var(--font-mono)', color: item.color, fontSize: '0.85rem' }}>{fmt(item.val)}</span>
              </div>
            ))}
          </div>

          <div className="card">
            <div className="card-title" style={{ marginBottom: 12 }}>Market Context</div>
            {[
              { label: 'Sentiment', val: market_context?.sentiment?.toUpperCase(), mono: true },
              { label: 'Stock Return', val: fmtPct(market_context?.stock_market_return), color: (market_context?.stock_market_return ?? 0) >= 0 ? 'var(--green)' : 'var(--red)' },
              { label: 'Inflation', val: `${market_context?.inflation_rate}%`, color: 'var(--gold)' },
              { label: 'Interest Rate', val: `${market_context?.interest_rate}%` },
            ].map(item => (
              <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', borderBottom: '1px solid var(--border)' }}>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>{item.label}</span>
                <span style={{ fontFamily: 'var(--font-mono)', color: item.color || 'var(--text-primary)', fontSize: '0.82rem' }}>{item.val}</span>
              </div>
            ))}
          </div>

          <div className="card">
            <div className="card-title" style={{ marginBottom: 12 }}>Ratios</div>
            {[
              { label: 'Debt-to-Asset', val: `${((metrics?.debt_to_asset_ratio ?? 0) * 100).toFixed(1)}%`, danger: (metrics?.debt_to_asset_ratio ?? 0) > 0.6 },
              { label: 'Liquidity', val: (metrics?.liquidity_ratio ?? 0).toFixed(2), good: (metrics?.liquidity_ratio ?? 0) > 1 },
            ].map(item => (
              <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>{item.label}</span>
                <span style={{ fontFamily: 'var(--font-mono)', color: item.danger ? 'var(--red)' : item.good ? 'var(--green)' : 'var(--text-primary)', fontSize: '0.85rem' }}>{item.val}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Events this quarter ── */}
      {(events_summary?.market_events?.length > 0 || events_summary?.life_events?.length > 0) && (
        <div className="card">
          <div className="card-title" style={{ marginBottom: 16 }}>Events This Quarter</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[...(events_summary?.market_events || []), ...(events_summary?.life_events || [])].map((ev, i) => (
              <div key={i} style={{
                display: 'flex',
                gap: 12,
                padding: '12px 16px',
                background: 'var(--bg-2)',
                borderRadius: 8,
                borderLeft: `3px solid ${ev.severity === 'catastrophic' ? 'var(--red)' : ev.severity === 'very_positive' ? 'var(--green)' : 'var(--border)'}`,
              }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, marginBottom: 2, fontSize: '0.9rem' }}>{ev.title}</div>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>{ev.description}</div>
                </div>
                {ev.portfolio_impact != null && (
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.85rem', color: ev.portfolio_impact >= 0 ? 'var(--green)' : 'var(--red)', whiteSpace: 'nowrap' }}>
                    {fmtPct(ev.portfolio_impact * 100)}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
