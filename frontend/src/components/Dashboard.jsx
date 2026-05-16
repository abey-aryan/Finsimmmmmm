import React, { useState, useEffect, useRef } from 'react';
import { apiCall, useAuth } from '../App';
import Portfolio from './Portfolio';
import DecisionPanel from './DecisionPanel';
import TradePanel from './TradePanel';
import WealthChart from './WealthChart';
import PersonalityReport, { LiveProfile } from './PersonalityReport';
import Leaderboard from './Leaderboard';
import EducationPanel from './EducationPanel';
import QuarterSummary from './QuarterSummary';

const fmt = n => Math.abs(Math.round(n || 0)).toLocaleString();
const fmtS = n => (n >= 0 ? '+' : '-') + '$' + fmt(n);

// ── Live scrolling stock ticker ──────────────────────────────────────────────
function StockTicker({ livePf, qr }) {
  const prices = livePf?.stock_prices ?? qr?.market_conditions?.stock_price_changes ?? {};
  const changes = qr?.market_conditions?.stock_price_changes ?? {};
  const universe = livePf?.stock_universe ?? {};

  const items = Object.entries(livePf?.stock_prices ?? {}).map(([ticker, price]) => ({
    ticker, price,
    change: changes[ticker] ?? null,
  }));

  // Also add crypto
  Object.entries(livePf?.crypto_prices ?? {}).forEach(([sym, price]) => {
    items.push({ ticker: sym, price, change: null, isCrypto: true });
  });

  if (items.length === 0) return null;

  // Duplicate for seamless loop
  const doubled = [...items, ...items, ...items];

  return (
    <div style={{
      background: 'rgba(0,0,0,0.4)', borderBottom: '1px solid rgba(255,255,255,0.06)',
      overflow: 'hidden', height: 30, display: 'flex', alignItems: 'center',
    }}>
      <div style={{
        display: 'flex', gap: 0, alignItems: 'center',
        animation: 'tickerScroll 60s linear infinite',
        whiteSpace: 'nowrap',
      }}>
        {doubled.map((item, i) => {
          const up = item.change == null ? null : item.change >= 0;
          return (
            <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '0 18px', borderRight: '1px solid rgba(255,255,255,0.06)', height: 30, fontFamily: 'var(--font-mono)', fontSize: '0.65rem' }}>
              <span style={{ color: item.isCrypto ? '#f7931a' : 'var(--text-secondary)', fontWeight: 600 }}>{item.ticker}</span>
              <span style={{ color: 'var(--text-primary)' }}>${item.price >= 1 ? item.price.toFixed(2) : item.price.toFixed(4)}</span>
              {item.change != null && (
                <span style={{ color: up ? 'var(--green)' : 'var(--red)', fontSize: '0.60rem' }}>
                  {up ? '▲' : '▼'}{Math.abs(item.change).toFixed(2)}%
                </span>
              )}
            </span>
          );
        })}
      </div>
    </div>
  );
}

function buildQ0(ip = {}) {
  return {
    quarter: 0,
    year: ip.year || new Date().getFullYear(),
    net_worth:    (ip.cash || 0) + (ip.stocks || 0) + (ip.gold || 0) - (ip.debt || 0),
    cash:         ip.cash  || 0,
    stocks_value: ip.stocks || 0,
    gold_value:   ip.gold  || 0,
    total_assets: (ip.cash || 0) + (ip.stocks || 0) + (ip.gold || 0),
    total_debt:   ip.debt  || 0,
    quarterly_pnl: 0, salary_received: ip.salary || 0, tax_paid: 0,
    life_events: [], market_events: [], fraud_events: [], scam_events: [],
    achievements_earned: [], rank_info: null, quiz: null, mentor_advice: null,
    news_feed: [], portfolio_metrics: {},
    market_conditions: { sentiment: 'neutral', inflation_rate: 0.03, interest_rate: 0.05, stock_price_changes: {} },
    portfolio: ip,
  };
}

const SENT_COLOR = { crash: '#f87171', bear: '#fb923c', neutral: '#64748b', bull: '#34d399', boom: '#00ffaa' };

const TABS = [
  { id: 'Portfolio',   icon: '📊', label: 'Portfolio' },
  { id: 'Decisions',   icon: '⚡', label: 'Decisions' },
  { id: 'Trade',       icon: '🔄', label: 'Trade' },
  { id: 'Chart',       icon: '📈', label: 'Chart' },
  { id: 'Profile',     icon: '🧬', label: 'Profile' },
  { id: 'Leaderboard', icon: '🏆', label: 'Leaderboard' },
  { id: 'Education',   icon: '🎓', label: 'Education' },
];

export default function Dashboard({ simulationId, onExit, onSimulationEnd, initialState }) {
  const { user } = useAuth();

  const [qr,      setQr]      = useState(null);
  const [bs,      setBs]      = useState(null);
  const [hist,    setHist]    = useState([]);
  const [livePf,  setLivePf]  = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);
  const [tab,     setTab]     = useState('Portfolio');
  const [processing, setProc] = useState(false);
  const [notif,   setNotif]   = useState(null);

  // Quarter summary modal
  const [summaryQr, setSummaryQr] = useState(null);

  // Pending actions (stop-loss auto-fills these)
  const [pendingActions,  setPendingActions]  = useState([]);
  const [stopLossOrders,  setStopLossOrders]  = useState({});

  const notify = (msg, type = 'info') => {
    setNotif({ msg, type });
    setTimeout(() => setNotif(null), 4000);
  };

  // ── Resume / Q0 bootstrap ─────────────────────────────────────────────────
  useEffect(() => {
    if (!simulationId) return;
    setLoading(true);
    setError(null);
    apiCall(`/simulation/${simulationId}/resume`)
      .then(d => {
        if (d.quarter_result) {
          setQr(d.quarter_result);
          setBs(d.balance_sheet);
          setHist(d.wealth_history || []);
        } else {
          setQr(buildQ0(initialState?.initial_portfolio));
        }
        setLoading(false);
      })
      .catch(() => {
        setQr(buildQ0(initialState?.initial_portfolio));
        setLoading(false);
      });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [simulationId]);

  // ── Live portfolio poll (after Q1+) ───────────────────────────────────────
  useEffect(() => {
    if (!simulationId || !qr || qr.quarter === 0) return;
    const poll = () => apiCall(`/simulation/${simulationId}/stocks`).then(setLivePf).catch(() => {});
    poll();
    const id = setInterval(poll, 10000);
    return () => clearInterval(id);
  }, [simulationId, qr?.quarter]);

  // ── Stop-loss auto-trigger ────────────────────────────────────────────────
  const pf = livePf || qr?.portfolio || initialState?.initial_portfolio;
  useEffect(() => {
    if (!livePf?.stock_prices) return;
    Object.entries(stopLossOrders).forEach(([ticker, { trigger }]) => {
      const cur = livePf.stock_prices[ticker] || 0;
      if (cur > 0 && cur <= trigger) {
        notify(`🛑 Stop-loss triggered: ${ticker} @ $${cur.toFixed(2)}`, 'warning');
        setPendingActions(prev => [...prev, {
          action: 'sell', asset_type: 'stocks', ticker,
          shares: pf?.stock_holdings?.[ticker]?.shares || livePf?.holdings?.[ticker]?.shares || 0,
        }]);
        setStopLossOrders(prev => { const c = { ...prev }; delete c[ticker]; return c; });
      }
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [livePf]);

  // ── Process Quarter ───────────────────────────────────────────────────────
  // DecisionPanel calls: onProcessQuarter(actions[], lifeEventResponses{}, fraudAction)
  const processQuarter = async (actions = [], lifeEventResponses = {}, fraudAction = null) => {
    const toSend = actions.length > 0 ? actions : [{ action: 'hold', asset_type: 'stocks', amount: 0 }];
    setProc(true);
    setError(null);
    try {
      const res = await apiCall('/simulation/process-quarter', {
        method: 'POST',
        body: JSON.stringify({
          simulation_id: simulationId,
          actions: toSend,
          life_event_responses: lifeEventResponses || {},
          fraud_action: fraudAction?.action_id ? fraudAction : null,
          grey_zone_action: null,
          scam_response: null,
          quiz_answer: null,
        }),
      });
      if (res.quarter_result) {
        setQr(res.quarter_result);
        setBs(res.balance_sheet);
        if (res.wealth_history) setHist(res.wealth_history);
        setPendingActions([]);
        // Show quarter summary modal
        setSummaryQr(res.quarter_result);
      }
      if (res.simulation_ended || res.is_complete) {
        notify('🎉 Simulation Complete!', 'success');
        setTimeout(() => {
          // Navigate to the dedicated end-of-simulation summary page
          if (onSimulationEnd) onSimulationEnd();
          else onExit?.();
        }, 1800);
      }
    } catch (err) {
      const msg = err?.detail || err?.message || 'Failed to process quarter';
      setError(msg);
      notify(`❌ ${msg}`, 'danger');
    }
    setProc(false);
  };

  const sentiment  = qr?.market_conditions?.sentiment || 'neutral';
  const sentColor  = SENT_COLOR[sentiment] || '#64748b';

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-0)', color: 'var(--text-primary)', fontFamily: 'var(--font-body)' }}>

      {/* ══ QUARTER SUMMARY MODAL ════════════════════════════════════════════ */}
      {summaryQr && <QuarterSummary quarterResult={summaryQr} onClose={() => setSummaryQr(null)} />}

      {/* ══ TOAST ════════════════════════════════════════════════════════════ */}
      {notif && (
        <div style={{
          position: 'fixed', top: 72, right: 20, zIndex: 9999,
          padding: '10px 18px', borderRadius: 10,
          background: notif.type === 'danger'  ? 'rgba(248,113,113,0.95)'
            : notif.type === 'success' ? 'rgba(52,211,153,0.95)'
            : notif.type === 'warning' ? 'rgba(251,191,36,0.95)'
            : 'rgba(34,211,238,0.95)',
          color: '#0a0e27', fontFamily: 'var(--font-mono)', fontSize: '0.8rem', fontWeight: 700,
          boxShadow: '0 8px 32px rgba(0,0,0,0.4)', animation: 'fadeIn 0.2s ease',
        }}>{notif.msg}</div>
      )}

      {/* ══ HEADER ═══════════════════════════════════════════════════════════ */}
      <header style={{
        position: 'sticky', top: 0, zIndex: 100,
        background: 'linear-gradient(135deg,#05090f 0%,#0a1120 60%,#0d1526 100%)',
        borderBottom: '1px solid rgba(34,211,238,0.10)',
        boxShadow: '0 4px 24px rgba(0,0,0,0.6)',
      }}>
        {/* Top bar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '0 24px', height: 54 }}>
          {/* Brand */}
          <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 900, fontSize: '0.82rem', letterSpacing: '0.22em', color: 'var(--accent)' }}>BANDERSNATCH</span>

          {/* Quarter + sentiment */}
          {qr && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '3px 10px', borderRadius: 20, background: 'rgba(34,211,238,0.06)', border: '1px solid rgba(34,211,238,0.14)' }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                {qr.quarter === 0 ? 'PRE-GAME' : `Q${qr.quarter} · ${qr.year}`}
              </span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.62rem', fontWeight: 700, color: sentColor, background: `${sentColor}18`, padding: '1px 7px', borderRadius: 10, border: `1px solid ${sentColor}33` }}>
                {sentiment.toUpperCase()}
              </span>
            </div>
          )}

          {/* Net worth */}
          {qr && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.58rem', color: 'var(--text-muted)' }}>NET WORTH</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.88rem', fontWeight: 800, color: 'var(--accent)' }}>${fmt(qr.net_worth)}</span>
              {qr.quarterly_pnl !== 0 && (
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.60rem', fontWeight: 700, color: qr.quarterly_pnl >= 0 ? 'var(--green)' : 'var(--red)', background: qr.quarterly_pnl >= 0 ? 'var(--green-dim)' : 'var(--red-dim)', padding: '1px 7px', borderRadius: 8 }}>
                  {fmtS(qr.quarterly_pnl)}
                </span>
              )}
            </div>
          )}

          {/* Processing */}
          {processing && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span className="spinner" />
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.66rem', color: 'var(--gold)' }}>Processing…</span>
            </div>
          )}

          <div style={{ flex: 1 }} />

          {user?.name && (
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--text-muted)' }}>{user.name}</span>
          )}

          <button onClick={onExit} style={{
            padding: '5px 14px', borderRadius: 8, cursor: 'pointer',
            background: 'rgba(248,113,113,0.10)', border: '1px solid rgba(248,113,113,0.30)',
            color: 'var(--red)', fontFamily: 'var(--font-mono)', fontSize: '0.68rem', fontWeight: 700,
          }}
            onMouseEnter={e => { e.currentTarget.style.background = 'rgba(248,113,113,0.22)'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'rgba(248,113,113,0.10)'; }}
          >⏹ Exit</button>
        </div>

        {/* Live scrolling price ticker */}
        <StockTicker livePf={livePf} qr={qr} />

        {/* Tab bar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 0, padding: '0 18px', borderTop: '1px solid rgba(255,255,255,0.04)', overflowX: 'auto' }}>
          {TABS.map(t => {
            const active = tab === t.id;
            const badge = t.id === 'Decisions' && pendingActions.length > 0 ? pendingActions.length : 0;
            return (
              <button key={t.id} onClick={() => setTab(t.id)} style={{
                padding: '10px 16px', cursor: 'pointer', whiteSpace: 'nowrap', flexShrink: 0,
                background: 'none', border: 'none',
                borderBottom: active ? '2px solid var(--accent)' : '2px solid transparent',
                color: active ? 'var(--accent)' : 'var(--text-muted)',
                fontFamily: 'var(--font-mono)', fontSize: '0.70rem', fontWeight: active ? 700 : 400,
                transition: 'all 140ms', position: 'relative',
              }}>
                {t.icon} {t.label}
                {badge > 0 && (
                  <span style={{ marginLeft: 5, fontFamily: 'var(--font-mono)', fontSize: '0.55rem', background: 'var(--accent)', color: '#0a0e27', borderRadius: 99, padding: '1px 5px', fontWeight: 800 }}>{badge}</span>
                )}
              </button>
            );
          })}
        </div>
      </header>

      {/* ══ BODY ═════════════════════════════════════════════════════════════ */}
      <main style={{ padding: '24px 24px 60px', maxWidth: 1400, margin: '0 auto' }}>

        {/* Loading */}
        {loading && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 300, flexDirection: 'column', gap: 16 }}>
            <span className="spinner" style={{ width: 36, height: 36 }} />
            <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', fontSize: '0.78rem' }}>Loading simulation…</span>
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div style={{ padding: '14px 18px', background: 'rgba(248,113,113,0.08)', border: '1px solid rgba(248,113,113,0.25)', borderRadius: 10, marginBottom: 20, color: 'var(--red)', fontFamily: 'var(--font-mono)', fontSize: '0.82rem' }}>
            ⚠️ {error}
          </div>
        )}

        {/* Q0 welcome banner */}
        {!loading && qr?.quarter === 0 && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: 16, padding: '18px 24px', marginBottom: 24,
            borderRadius: 12, background: 'linear-gradient(135deg,rgba(34,211,238,0.07),rgba(34,211,238,0.03))',
            border: '1px solid rgba(34,211,238,0.2)',
          }}>
            <span style={{ fontSize: '2rem' }}>🚀</span>
            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, color: 'var(--accent)', marginBottom: 3 }}>
                Simulation Ready — Quarter 1 not started yet
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                Go to <strong style={{ color: 'var(--text-primary)' }}>⚡ Decisions</strong> → queue your actions → hit <em>Process Quarter</em> to begin.
              </div>
            </div>
            <button onClick={() => setTab('Decisions')} className="btn btn-primary" style={{ marginLeft: 'auto', padding: '8px 16px', fontSize: '0.72rem' }}>
              Go to Decisions →
            </button>
          </div>
        )}

        {/* ── Tab content ────────────────────────────────────────────────── */}
        {!loading && qr && (
          <>
            {tab === 'Portfolio' && (
              <Portfolio balanceSheet={bs} quarterResult={qr} wealthHistory={hist} />
            )}

            {tab === 'Decisions' && (
              <DecisionPanel
                simulationId={simulationId}
                quarterResult={qr}
                initialState={initialState}
                pendingLifeEvents={qr?.life_events || []}
                onProcessQuarter={processQuarter}
                pendingActions={pendingActions}
                onClearQueue={() => setPendingActions([])}
                onRemoveFromQueue={i => setPendingActions(prev => prev.filter((_, idx) => idx !== i))}
                processing={processing}
                liveStocks={livePf}
              />
            )}

            {tab === 'Trade' && (
              <TradePanel
                simulationId={simulationId}
                livePf={livePf}
                qr={qr}
                initialState={initialState}
                stopLossOrders={stopLossOrders}
                setStopLossOrders={setStopLossOrders}
                notify={notify}
                onProcessQuarter={processQuarter}
                processing={processing}
                sharedQueue={pendingActions}
                onAddToQueue={action => setPendingActions(prev => [...prev, action])}
                onRemoveFromQueue={i => setPendingActions(prev => prev.filter((_, idx) => idx !== i))}
                onClearQueue={() => setPendingActions([])}
              />
            )}

            {tab === 'Chart' && <WealthChart wealthHistory={hist} />}

            {tab === 'Profile' && <LiveProfile simulationId={simulationId} />}

            {tab === 'Leaderboard' && <Leaderboard />}

            {tab === 'Education' && (
              <EducationPanel
                newsFeed={qr?.news_feed || []}
                mentorAdvice={qr?.mentor_advice}
                quizData={qr?.quiz}
                portfolioMetrics={qr?.portfolio_metrics}
                quarterResult={qr}
                onQuizAnswer={() => {}}
                quizAnswer={null}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}