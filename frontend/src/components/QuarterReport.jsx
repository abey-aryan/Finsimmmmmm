import React from 'react';

const fmt = n => n == null ? '—' : (n < 0 ? '-' : '') + '$' + Math.abs(n).toLocaleString(undefined, { maximumFractionDigits: 0 });
const fmtPct = n => (n >= 0 ? '+' : '') + (n || 0).toFixed(2) + '%';

const SENTIMENT_EMOJI = { bull: '🐂', bear: '🐻', crash: '💥', boom: '🚀', neutral: '➡️' };

export default function QuarterReport({ data, onClose }) {
  const { quarter_result, balance_sheet } = data || {};
  if (!quarter_result || !balance_sheet) return null;

  const { header, assets, liabilities, metrics, market_context, events_summary, rating, alerts } = balance_sheet;
  const { market_events = [], life_events = [], fraud_events = [] } = events_summary || {};
  const sentiment = market_context?.sentiment || 'neutral';

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
        <div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: 800, marginBottom: 4 }}>
            {SENTIMENT_EMOJI[sentiment]} {header?.period} Report
          </div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            {header?.life_mode} · {header?.user_name}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ background: `${rating?.color}22`, border: `1px solid ${rating?.color}66`, borderRadius: 10, padding: '8px 16px', textAlign: 'center' }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.6rem', fontWeight: 800, color: rating?.color }}>{rating?.grade}</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.6rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>{rating?.label}</div>
          </div>
          <button className="btn btn-ghost" onClick={onClose} style={{ fontSize: '1.2rem' }}>×</button>
        </div>
      </div>

      {/* Sentiment banner */}
      <div style={{
        padding: '12px 20px',
        borderRadius: 10,
        marginBottom: 20,
        background: sentiment === 'crash' ? 'var(--red-dim)' : sentiment === 'boom' || sentiment === 'bull' ? 'var(--green-dim)' : 'var(--surface-2)',
        border: `1px solid ${sentiment === 'crash' ? 'var(--red)' : sentiment === 'boom' || sentiment === 'bull' ? 'var(--green)' : 'var(--border)'}`,
        display: 'flex',
        alignItems: 'center',
        gap: 12,
      }}>
        <span style={{ fontSize: '1.5rem' }}>{SENTIMENT_EMOJI[sentiment]}</span>
        <div>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: '0.95rem' }}>Market: {sentiment.toUpperCase()}</div>
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.78rem' }}>
            Stocks: {fmtPct(market_context?.stock_market_return)} · Gold: {fmtPct(market_context?.gold_return)} · Inflation: {market_context?.inflation_rate}%
          </div>
        </div>
      </div>

      {/* Key numbers */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 20 }}>
        {[
          { label: 'Net Worth', val: fmt(metrics?.net_worth), color: metrics?.net_worth >= 0 ? 'var(--green)' : 'var(--red)' },
          { label: 'Quarterly P&L', val: fmt(metrics?.quarterly_pnl), sub: fmtPct(metrics?.quarterly_pnl_pct), color: metrics?.quarterly_pnl >= 0 ? 'var(--green)' : 'var(--red)' },
          { label: 'Tax Paid', val: fmt(metrics?.tax_paid), color: 'var(--red)' },
        ].map(item => (
          <div key={item.label} style={{ background: 'var(--bg-2)', borderRadius: 10, padding: '14px', textAlign: 'center' }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.2rem', color: item.color }}>{item.val}</div>
            {item.sub && <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 2 }}>{item.sub}</div>}
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.6rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginTop: 4 }}>{item.label}</div>
          </div>
        ))}
      </div>

      {/* Balance sheet summary */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
        <div style={{ background: 'var(--bg-2)', borderRadius: 10, padding: 16 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--green)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 10 }}>ASSETS</div>
          {[
            ['Cash', assets?.cash],
            ['Stocks', assets?.stocks],
            ['Gold', assets?.gold],
            ['Other', assets?.other_investments],
          ].map(([k, v]) => (
            <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '1px solid var(--border)', fontFamily: 'var(--font-mono)', fontSize: '0.78rem' }}>
              <span style={{ color: 'var(--text-muted)' }}>{k}</span>
              <span style={{ color: 'var(--text-primary)' }}>{fmt(v)}</span>
            </div>
          ))}
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', fontFamily: 'var(--font-mono)', fontSize: '0.85rem', fontWeight: 600 }}>
            <span style={{ color: 'var(--green)' }}>Total Assets</span>
            <span style={{ color: 'var(--green)' }}>{fmt(assets?.total_assets)}</span>
          </div>
        </div>

        <div style={{ background: 'var(--bg-2)', borderRadius: 10, padding: 16 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--red)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 10 }}>LIABILITIES</div>
          {[
            ['Loans', liabilities?.loans],
            ['Long-term Debt', liabilities?.long_term_debt],
          ].map(([k, v]) => (
            <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '1px solid var(--border)', fontFamily: 'var(--font-mono)', fontSize: '0.78rem' }}>
              <span style={{ color: 'var(--text-muted)' }}>{k}</span>
              <span style={{ color: 'var(--red)' }}>{fmt(v)}</span>
            </div>
          ))}
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', fontFamily: 'var(--font-mono)', fontSize: '0.85rem', fontWeight: 600 }}>
            <span style={{ color: 'var(--red)' }}>Total Liabilities</span>
            <span style={{ color: 'var(--red)' }}>{fmt(liabilities?.total_liabilities)}</span>
          </div>
        </div>
      </div>

      {/* Events */}
      {(market_events.length > 0 || life_events.length > 0 || fraud_events.length > 0) && (
        <div style={{ marginBottom: 20 }}>
          <div className="card-title" style={{ marginBottom: 12 }}>Events This Quarter</div>
          {[...market_events, ...life_events].map((ev, i) => (
            <div key={i} style={{ display: 'flex', gap: 10, padding: '10px 14px', background: 'var(--bg-2)', borderRadius: 8, marginBottom: 8, borderLeft: `3px solid ${ev.severity === 'catastrophic' ? 'var(--red)' : ev.severity?.includes('positive') ? 'var(--green)' : 'var(--border)'}` }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 500, fontSize: '0.85rem', marginBottom: 2 }}>{ev.title}</div>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>{ev.description}</div>
              </div>
              {ev.portfolio_impact != null && (
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: ev.portfolio_impact >= 0 ? 'var(--green)' : 'var(--red)', alignSelf: 'center' }}>
                  {fmtPct(ev.portfolio_impact * 100)}
                </div>
              )}
            </div>
          ))}
          {fraud_events.map((fev, i) => (
            <div key={i} style={{ padding: '12px 16px', background: 'var(--red-dim)', borderRadius: 8, borderLeft: '3px solid var(--red)', marginBottom: 8 }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--red)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 4 }}>
                Grey Zone — {fev.outcome}
              </div>
              <div style={{ fontSize: '0.85rem', fontWeight: 500, marginBottom: 4 }}>{fev.action_title}</div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.78rem' }}>{fev.narrative}</div>
              {fev.penalty > 0 && (
                <div style={{ fontFamily: 'var(--font-mono)', color: 'var(--red)', marginTop: 6, fontSize: '0.85rem' }}>
                  💸 Penalty: {fmt(fev.penalty)}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <button className="btn btn-primary w-full" onClick={onClose}>Continue Simulation →</button>
    </div>
  );
}
