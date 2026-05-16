import React, { useState } from 'react';

const fmt = n => Math.abs(Math.round(n || 0)).toLocaleString();
const fmtS = n => (n >= 0 ? '+' : '-') + '$' + fmt(n);

const SENT_META = {
  crash:   { icon: '📉', color: 'var(--red)',    bg: 'rgba(248,113,113,0.08)',  label: 'MARKET CRASH'   },
  bear:    { icon: '🐻', color: '#fb923c',        bg: 'rgba(251,146,60,0.08)',   label: 'BEAR MARKET'    },
  neutral: { icon: '📊', color: 'var(--text-muted)', bg: 'rgba(100,116,139,0.08)', label: 'NEUTRAL'     },
  bull:    { icon: '🐂', color: 'var(--green)',   bg: 'rgba(52,211,153,0.08)',   label: 'BULL MARKET'    },
  boom:    { icon: '🚀', color: '#00ffaa',        bg: 'rgba(0,255,170,0.08)',    label: 'MARKET BOOM'    },
};

const SECTIONS = ['overview', 'pnl', 'events', 'market', 'advisor'];
const SECTION_LABELS = { overview: '📊 Overview', pnl: '💰 P&L', events: '⚡ Events', market: '🌍 Market', advisor: '🤖 Advisor' };

export default function QuarterSummary({ quarterResult, onClose }) {
  const [section, setSection] = useState('overview');
  if (!quarterResult) return null;

  const qr  = quarterResult;
  const mc  = qr.market_conditions || {};
  const pf  = qr.portfolio || {};
  const lifeEvents  = qr.life_events  || [];
  const fraudEvents = (qr.fraud_events || []).filter(f => f.detected);
  const newsItems   = (qr.news_feed   || []).slice(0, 5);
  const pnl         = qr.quarterly_pnl    ?? 0;
  const salary      = qr.salary_received  ?? 0;
  const tax         = qr.tax_paid         ?? 0;
  const marketPnl   = pnl - salary + tax;
  const sentiment   = mc.sentiment || 'neutral';
  const s           = SENT_META[sentiment] || SENT_META.neutral;

  // visible sections (skip if empty)
  const hasEvents  = lifeEvents.length > 0 || fraudEvents.length > 0;
  const hasAdvisor = !!qr.mentor_advice;
  const visibleSections = SECTIONS.filter(id => {
    if (id === 'events')  return hasEvents;
    if (id === 'advisor') return hasAdvisor;
    return true;
  });

  return (
    /* Backdrop — clicking it closes */
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 10000,
        background: 'rgba(0,0,0,0.80)', backdropFilter: 'blur(10px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: 16,
        animation: 'fadeIn 200ms ease',
      }}
    >
      {/* Modal — stop propagation so clicking inside doesn't close */}
      <div
        onClick={e => e.stopPropagation()}
        style={{
          width: '100%', maxWidth: 660,
          background: 'var(--surface)',
          border: '1px solid var(--border-bright)',
          borderRadius: 20,
          boxShadow: '0 32px 80px rgba(0,0,0,0.7)',
          animation: 'slide-up 300ms cubic-bezier(0.34,1.56,0.64,1)',
          display: 'flex', flexDirection: 'column',
          maxHeight: '90vh',
          overflow: 'hidden',
        }}
      >
        {/* ── Fixed header ─────────────────────────────── */}
        <div style={{
          padding: '22px 28px 16px',
          background: `linear-gradient(135deg, ${s.bg}, transparent)`,
          borderBottom: '1px solid var(--border)',
          flexShrink: 0,
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.58rem', color: 'var(--text-muted)', letterSpacing: '0.2em', marginBottom: 4 }}>QUARTER COMPLETE</div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.8rem', fontWeight: 800 }}>Q{qr.quarter} · {qr.year}</div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 12px', background: s.bg, border: `1px solid ${s.color}33`, borderRadius: 10 }}>
                <span style={{ fontSize: '1.1rem' }}>{s.icon}</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', fontWeight: 700, color: s.color }}>{s.label}</span>
              </div>
              <button onClick={onClose} style={{ background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 8, width: 32, height: 32, cursor: 'pointer', color: 'var(--text-muted)', fontSize: '1.1rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>×</button>
            </div>
          </div>

          {/* Section nav */}
          <div style={{ display: 'flex', gap: 4, marginTop: 14, overflowX: 'auto' }}>
            {visibleSections.map(id => (
              <button key={id} onClick={() => setSection(id)} style={{
                padding: '5px 12px', borderRadius: 20, border: 'none', cursor: 'pointer', whiteSpace: 'nowrap', flexShrink: 0,
                background: section === id ? 'var(--accent)' : 'var(--surface-2)',
                color: section === id ? '#0a0e27' : 'var(--text-muted)',
                fontFamily: 'var(--font-mono)', fontSize: '0.62rem', fontWeight: section === id ? 700 : 400,
                transition: 'all 140ms',
              }}>{SECTION_LABELS[id]}</button>
            ))}
          </div>
        </div>

        {/* ── Scrollable body ───────────────────────────── */}
        <div style={{ overflowY: 'auto', flex: 1, padding: '20px 28px' }}>

          {/* OVERVIEW */}
          {section === 'overview' && (
            <div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10, marginBottom: 16 }}>
                {[
                  { label: 'Net Worth',    val: `$${fmt(qr.net_worth)}`,             color: qr.net_worth >= 0 ? 'var(--green)' : 'var(--red)' },
                  { label: 'Quarter P&L', val: fmtS(pnl),                            color: pnl >= 0 ? 'var(--green)' : 'var(--red)' },
                  { label: 'Salary',       val: `+$${fmt(salary)}`,                  color: 'var(--accent)' },
                  { label: 'Tax Paid',     val: `-$${fmt(tax)}`,                      color: 'var(--gold)' },
                  { label: 'Cash',         val: `$${fmt(qr.cash)}`,                  color: 'var(--text-primary)' },
                  { label: 'Total Assets', val: `$${fmt(qr.total_assets)}`,           color: 'var(--accent)' },
                ].map(item => (
                  <div key={item.label} style={{ textAlign: 'center', padding: '12px 8px', background: 'var(--bg-2)', borderRadius: 10, border: '1px solid var(--border)' }}>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.05rem', fontWeight: 700, color: item.color, marginBottom: 3 }}>{item.val}</div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.56rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>{item.label}</div>
                  </div>
                ))}
              </div>
              {/* Stock movers */}
              {Object.keys(mc.stock_price_changes || {}).length > 0 && (
                <div style={{ background: 'var(--bg-2)', borderRadius: 10, padding: '12px 14px', border: '1px solid var(--border)' }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.58rem', color: 'var(--text-muted)', letterSpacing: '0.15em', marginBottom: 10 }}>TOP MOVERS</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {Object.entries(mc.stock_price_changes).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 8).map(([ticker, chg]) => (
                      <span key={ticker} style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', padding: '3px 8px', borderRadius: 6, background: chg >= 0 ? 'var(--green-dim)' : 'var(--red-dim)', color: chg >= 0 ? 'var(--green)' : 'var(--red)', border: `1px solid ${chg >= 0 ? 'var(--green)' : 'var(--red)'}33` }}>
                        {ticker} {chg >= 0 ? '▲' : '▼'}{Math.abs(chg * 100).toFixed(1)}%
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* P&L BREAKDOWN */}
          {section === 'pnl' && (
            <div>
              <div style={{ background: 'var(--bg-2)', borderRadius: 12, padding: '16px 18px', border: '1px solid var(--border)', marginBottom: 14 }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.58rem', color: 'var(--text-muted)', letterSpacing: '0.15em', marginBottom: 12 }}>P&L BREAKDOWN</div>
                {[
                  { label: 'Salary Income',  val: salary },
                  { label: 'Tax Paid',        val: -tax },
                  { label: 'Market P&L',     val: marketPnl },
                  ...lifeEvents.map(e => ({ label: e.title || 'Life Event', val: e.financial_impact || 0 })),
                ].filter(i => i.val !== 0).map((item, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', borderBottom: '1px solid var(--border)', fontFamily: 'var(--font-mono)', fontSize: '0.78rem' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>{item.label}</span>
                    <span style={{ color: item.val >= 0 ? 'var(--green)' : 'var(--red)', fontWeight: 600 }}>
                      {item.val >= 0 ? '+' : '-'}${fmt(item.val)}
                    </span>
                  </div>
                ))}
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0 0', fontFamily: 'var(--font-mono)', fontSize: '0.9rem', fontWeight: 800, borderTop: '2px solid var(--border-bright)', marginTop: 4 }}>
                  <span>Net Quarter P&L</span>
                  <span style={{ color: pnl >= 0 ? 'var(--green)' : 'var(--red)' }}>{fmtS(pnl)}</span>
                </div>
              </div>
            </div>
          )}

          {/* EVENTS */}
          {section === 'events' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {lifeEvents.map((ev, i) => (
                <div key={i} style={{ padding: '14px 16px', background: 'var(--gold-dim)', borderRadius: 10, border: '1px solid rgba(251,191,36,0.15)' }}>
                  <div style={{ fontWeight: 600, fontSize: '0.88rem', marginBottom: 4 }}>⚡ {ev.title}</div>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.76rem', marginBottom: 6, lineHeight: 1.5 }}>{ev.description}</div>
                  {ev.financial_impact !== 0 && (
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', fontWeight: 700, color: ev.financial_impact < 0 ? 'var(--red)' : 'var(--green)' }}>
                      {ev.financial_impact >= 0 ? '+' : '-'}${fmt(ev.financial_impact)}
                    </div>
                  )}
                </div>
              ))}
              {fraudEvents.map((f, i) => (
                <div key={i} style={{ padding: '12px 14px', background: 'var(--red-dim)', borderRadius: 10, border: '1px solid rgba(248,113,113,0.2)' }}>
                  <span style={{ fontWeight: 700, color: 'var(--red)', fontSize: '0.84rem' }}>🚨 {f.action_title}</span>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.76rem', marginTop: 4 }}>{f.narrative || f.outcome}</div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.76rem', color: 'var(--red)', fontWeight: 700, marginTop: 6 }}>Penalty: -${fmt(f.penalty)}</div>
                </div>
              ))}
              {!hasEvents && <div style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>No events this quarter.</div>}
            </div>
          )}

          {/* MARKET */}
          {section === 'market' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ background: 'var(--accent-dim)', borderRadius: 12, padding: '14px 18px', border: '1px solid var(--border-accent)' }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.58rem', color: 'var(--accent)', letterSpacing: '0.15em', marginBottom: 8 }}>MARKET CONTEXT</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, marginBottom: 12 }}>
                  {[
                    { label: 'Sentiment', val: sentiment.toUpperCase(), color: s.color },
                    { label: 'Inflation', val: `${((mc.inflation_rate || 0) * 100).toFixed(1)}%`, color: (mc.inflation_rate || 0) > 0.06 ? 'var(--red)' : 'var(--gold)' },
                    { label: 'Interest Rate', val: `${((mc.interest_rate || 0) * 100).toFixed(1)}%`, color: 'var(--accent)' },
                  ].map(item => (
                    <div key={item.label} style={{ background: 'var(--bg-2)', borderRadius: 8, padding: '10px 12px', textAlign: 'center' }}>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.9rem', fontWeight: 700, color: item.color }}>{item.val}</div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.56rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginTop: 2 }}>{item.label}</div>
                    </div>
                  ))}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.7 }}>
                  {sentiment === 'crash' && 'Historically, holding through crashes yields the best long-term returns. Every market crash in history has fully recovered.'}
                  {sentiment === 'boom' && 'Euphoric markets carry hidden risk. Professional investors quietly reduce risk exposure when everyone else is greedy.'}
                  {sentiment === 'bear' && 'Bear markets are opportunities in disguise. Quality assets at discounted prices reward patient investors.'}
                  {sentiment === 'bull' && 'Bull markets reward the invested. Stay diversified and avoid overconfidence — corrections can arrive fast.'}
                  {sentiment === 'neutral' && 'Neutral conditions are ideal for rebalancing. Review your allocation and trim any overweight positions.'}
                  {(mc.inflation_rate || 0) > 0.06 && ' High inflation erodes cash — consider gold, equities, or TIPS as hedges.'}
                </div>
              </div>
              {/* News highlights */}
              {newsItems.length > 0 && (
                <div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.58rem', color: 'var(--text-muted)', letterSpacing: '0.15em', marginBottom: 8 }}>HEADLINES</div>
                  {newsItems.map((n, i) => (
                    <div key={i} style={{ padding: '8px 12px', borderLeft: '2px solid var(--accent)', background: 'var(--bg-2)', borderRadius: '0 8px 8px 0', marginBottom: 6, fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                      {n.headline}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* AI ADVISOR */}
          {section === 'advisor' && qr.mentor_advice && (
            <div style={{ background: 'var(--purple-dim)', borderRadius: 12, padding: '18px 20px', border: '1px solid rgba(192,132,252,0.15)' }}>
              <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', marginBottom: 14 }}>
                <span style={{ fontSize: '1.8rem' }}>🤖</span>
                <div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.58rem', color: 'var(--purple)', marginBottom: 4, letterSpacing: '0.12em' }}>AI FINANCIAL ADVISOR</div>
                  <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.95rem' }}>
                    Recommended: <span style={{ color: 'var(--accent)' }}>{qr.mentor_advice.action?.replace(/_/g, ' ')}</span>
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {(qr.mentor_advice.reasoning || []).map((r, i) => (
                  <div key={i} style={{ display: 'flex', gap: 8, padding: '8px 12px', background: 'rgba(192,132,252,0.08)', borderRadius: 8, fontSize: '0.8rem', lineHeight: 1.5 }}>
                    <span style={{ color: 'var(--purple)', flexShrink: 0 }}>→</span>
                    <span style={{ color: 'var(--text-secondary)' }}>{r}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ── Fixed footer ──────────────────────────────── */}
        <div style={{ padding: '14px 28px', borderTop: '1px solid var(--border)', flexShrink: 0, display: 'flex', gap: 8 }}>
          {/* Previous/Next navigation */}
          {visibleSections.indexOf(section) > 0 && (
            <button onClick={() => setSection(visibleSections[visibleSections.indexOf(section) - 1])}
              style={{ padding: '10px 16px', borderRadius: 10, border: '1px solid var(--border)', background: 'var(--surface-2)', color: 'var(--text-secondary)', cursor: 'pointer', fontFamily: 'var(--font-mono)', fontSize: '0.7rem' }}>
              ← Back
            </button>
          )}
          {visibleSections.indexOf(section) < visibleSections.length - 1 ? (
            <button onClick={() => setSection(visibleSections[visibleSections.indexOf(section) + 1])}
              style={{ flex: 1, padding: '12px', borderRadius: 10, background: 'var(--accent)', border: 'none', color: '#0a0e27', fontFamily: 'var(--font-display)', fontSize: '0.9rem', fontWeight: 700, cursor: 'pointer' }}>
              Next: {SECTION_LABELS[visibleSections[visibleSections.indexOf(section) + 1]]} →
            </button>
          ) : (
            <button onClick={onClose}
              style={{ flex: 1, padding: '12px', borderRadius: 10, background: 'var(--accent)', border: 'none', color: '#0a0e27', fontFamily: 'var(--font-display)', fontSize: '0.9rem', fontWeight: 700, cursor: 'pointer' }}>
              Continue Trading →
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
