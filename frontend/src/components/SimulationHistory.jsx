import React, { useState, useEffect } from 'react';
import { apiCall, useAuth } from '../App';

const MODE_ICONS = {
  corporate_employee: '💼', startup_founder: '🚀', aggressive_trader: '📈',
  conservative_investor: '🛡️', debt_heavy: '⛓️',
};

const ACTION_COLORS = {
  buy: 'var(--green)', sell: 'var(--red)', hold: 'var(--text-muted)',
  take_loan: 'var(--gold)', repay_debt: 'var(--purple)',
  buy_crypto: 'var(--purple)', sell_crypto: 'var(--red)',
  buy_bond: 'var(--accent)', buy_property: 'var(--gold)', buy_real_estate: 'var(--gold)',
  set_dca: 'var(--accent)', set_stop_loss: '#ff8c00', toggle_drip: 'var(--green)',
};

const fmt = n => {
  const abs = Math.abs(n ?? 0);
  const str = abs.toLocaleString(undefined, { maximumFractionDigits: 0 });
  return (n ?? 0) < 0 ? `-$${str}` : `$${str}`;
};

export default function SimulationHistory({ onSelect, onExit, fromDashboard }) {
  const [sims, setSims]             = useState([]);
  const [loading, setLoading]       = useState(true);
  const [selected, setSelected]     = useState(null);
  const [details, setDetails]       = useState(null);
  const [txns, setTxns]             = useState([]);
  const [detailTab, setDetailTab]   = useState('timeline');
  const [restarting, setRestarting] = useState(null);
  const [msg, setMsg]               = useState('');

  useEffect(() => {
    apiCall('/simulation/list')
      .then(d => { setSims(d.simulations || []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const openSim = async (sim) => {
    setSelected(sim);
    setDetailTab('timeline');
    setTxns([]);
    setDetails(null);
    try {
      const [hist, tlog] = await Promise.all([
        apiCall(`/simulation/${sim.id}/history`),
        apiCall(`/simulation/${sim.id}/transactions`),
      ]);
      setDetails(hist);
      setTxns(tlog.transactions || []);
    } catch (e) { console.error(e); }
  };

  const doRestart = async (sim) => {
    setRestarting(sim.id);
    setMsg('');
    try {
      const d = await apiCall(`/simulation/${sim.id}/restart`, { method: 'POST' });
      onSelect(d.simulation_id, d.session_key, d.initial_state);
    } catch (e) {
      setMsg('Restart failed — try again.');
      setRestarting(null);
    }
  };

  if (loading) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>Loading…</div>
    </div>
  );

  /* ─── DETAIL VIEW ─── */
  if (selected) {
    const TABS = [
      { id: 'timeline',     label: '📈 Timeline' },
      { id: 'transactions', label: `📋 Transactions (${txns.length})` },
      { id: 'analytics',   label: '🧠 Behavioral' },
      { id: 'summary',     label: '📊 Summary' },
    ];

    const lastQ = details?.quarters?.[details.quarters.length - 1];

    // compute behavioral stats from transaction log
    const panicSells      = txns.filter(t => t.action === 'sell' && t.notes?.includes('panic')).length;
    const buys            = txns.filter(t => t.action === 'buy' || t.action === 'buy_crypto').length;
    const sells           = txns.filter(t => t.action === 'sell' || t.action === 'sell_crypto').length;
    const loans           = txns.filter(t => t.action === 'take_loan').length;
    const repays          = txns.filter(t => t.action === 'repay_debt').length;
    const unethical       = txns.filter(t => t.is_ethical === false).length;
    const totalTrades     = buys + sells;
    const buyRatio        = totalTrades > 0 ? ((buys / totalTrades) * 100).toFixed(0) : 0;
    const cryptoTrades    = txns.filter(t => t.asset_type === 'crypto').length;
    const bondTrades      = txns.filter(t => t.asset_type === 'bonds').length;

    return (
      <div style={{ minHeight: '100vh', padding: '32px 24px', maxWidth: 1100, margin: '0 auto' }}>
        {/* back + header */}
        <button onClick={() => { setSelected(null); setDetails(null); }}
          style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8,
            padding: '7px 16px', cursor: 'pointer', color: 'var(--text-secondary)',
            fontFamily: 'var(--font-mono)', fontSize: '0.78rem', marginBottom: 24 }}>
          ← Back
        </button>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24, gap: 16, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: '2rem' }}>{MODE_ICONS[selected.life_mode] || '📊'}</span>
            <div>
              <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.7rem', fontWeight: 800, margin: 0 }}>
                {selected.life_mode.replace(/_/g, ' ').toUpperCase()}
              </h1>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.82rem', marginTop: 2 }}>
                {selected.crisis_pack.replace(/_/g, ' ').toUpperCase()} &nbsp;·&nbsp; {selected.quarters_completed} quarters &nbsp;·&nbsp;
                <span style={{ color: selected.is_active ? 'var(--gold)' : 'var(--green)' }}>
                  {selected.is_active ? '🔴 ACTIVE' : '✅ ENDED'}
                </span>
              </div>
            </div>
          </div>
          <button onClick={() => doRestart(selected)} disabled={!!restarting}
            style={{ background: 'var(--accent-dim)', border: '1px solid var(--accent)', borderRadius: 8,
              padding: '9px 18px', cursor: 'pointer', color: 'var(--accent)',
              fontFamily: 'var(--font-mono)', fontSize: '0.78rem', fontWeight: 700, whiteSpace: 'nowrap' }}>
            {restarting === selected.id ? '⏳ Starting…' : '🔄 Restart This Mode'}
          </button>
        </div>

        {/* tab strip */}
        <div style={{ display: 'flex', gap: 4, marginBottom: 20, borderBottom: '1px solid var(--border)', paddingBottom: 0 }}>
          {TABS.map(t => (
            <button key={t.id} onClick={() => setDetailTab(t.id)} style={{
              background: detailTab === t.id ? 'var(--surface-2)' : 'transparent',
              border: 'none', borderBottom: detailTab === t.id ? '2px solid var(--accent)' : '2px solid transparent',
              padding: '8px 14px', cursor: 'pointer',
              color: detailTab === t.id ? 'var(--text-primary)' : 'var(--text-muted)',
              fontFamily: 'var(--font-mono)', fontSize: '0.72rem', whiteSpace: 'nowrap',
              marginBottom: -1,
            }}>{t.label}</button>
          ))}
        </div>

        {/* ── TIMELINE ── */}
        {detailTab === 'timeline' && (
          <div className="card">
            <div className="card-title" style={{ marginBottom: 16 }}>// Wealth Timeline</div>
            {!details ? (
              <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Loading…</div>
            ) : details.wealth_timeline?.length === 0 ? (
              <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>No quarters played yet.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {details.wealth_timeline?.map((q, i) => {
                  const up = (q.pnl ?? 0) >= 0;
                  return (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                      padding: '11px 14px', background: 'var(--surface-2)', borderRadius: 8,
                      borderLeft: `3px solid ${up ? 'var(--green)' : 'var(--red)'}`,
                      fontFamily: 'var(--font-mono)', fontSize: '0.78rem' }}>
                      <span style={{ color: 'var(--text-secondary)', minWidth: 70 }}>{q.label}</span>
                      <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
                        <span><span style={{ color: 'var(--text-muted)' }}>Assets: </span><span style={{ color: 'var(--accent)' }}>{fmt(q.assets)}</span></span>
                        <span><span style={{ color: 'var(--text-muted)' }}>Liab: </span><span style={{ color: 'var(--red)' }}>{fmt(q.liabilities)}</span></span>
                        <span><span style={{ color: 'var(--text-muted)' }}>NW: </span><span style={{ color: up ? 'var(--green)' : 'var(--red)', fontWeight: 700 }}>{fmt(q.net_worth)}</span></span>
                        <span style={{ color: up ? 'var(--green)' : 'var(--red)' }}>{up ? '+' : ''}{fmt(q.pnl)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ── TRANSACTIONS ── */}
        {detailTab === 'transactions' && (
          <div className="card">
            <div className="card-title" style={{ marginBottom: 16 }}>// Transaction Ledger</div>
            {txns.length === 0 ? (
              <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>No transactions recorded yet.</div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: 'var(--font-mono)', fontSize: '0.76rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border)' }}>
                      {['Qtr', 'Action', 'Asset', 'Amount', 'Price', 'Notes', '✓'].map(h => (
                        <th key={h} style={{ padding: '7px 10px', textAlign: 'left',
                          color: 'var(--text-muted)', fontSize: '0.63rem',
                          textTransform: 'uppercase', letterSpacing: '0.08em', whiteSpace: 'nowrap' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {txns.map((t, i) => (
                      <tr key={t.id} style={{ borderBottom: '1px solid var(--border)',
                        background: i % 2 === 0 ? 'transparent' : 'var(--surface-2)' }}>
                        <td style={{ padding: '7px 10px', color: 'var(--text-muted)' }}>Q{t.quarter}</td>
                        <td style={{ padding: '7px 10px' }}>
                          <span style={{ color: ACTION_COLORS[t.action] || 'var(--text-primary)',
                            fontWeight: 700, textTransform: 'uppercase', fontSize: '0.68rem' }}>
                            {t.action.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td style={{ padding: '7px 10px', color: 'var(--text-secondary)' }}>{t.asset_type || '—'}</td>
                        <td style={{ padding: '7px 10px', color: 'var(--text-primary)' }}>{t.amount > 0 ? fmt(t.amount) : '—'}</td>
                        <td style={{ padding: '7px 10px', color: 'var(--text-secondary)' }}>{t.price ? `$${Number(t.price).toFixed(2)}` : '—'}</td>
                        <td style={{ padding: '7px 10px', color: 'var(--text-muted)',
                          maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {t.notes || '—'}
                        </td>
                        <td style={{ padding: '7px 10px', textAlign: 'center',
                          color: t.is_ethical ? 'var(--green)' : 'var(--red)' }}>
                          {t.is_ethical ? '✓' : '✗'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ── BEHAVIORAL ANALYTICS ── */}
        {detailTab === 'analytics' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Stats grid */}
            <div className="card">
              <div className="card-title" style={{ marginBottom: 16 }}>// Trading Behavior</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 10 }}>
                {[
                  { label: 'Total Trades', val: totalTrades, color: 'var(--accent)' },
                  { label: 'Buy / Sell', val: `${buys} / ${sells}`, color: 'var(--text-primary)' },
                  { label: 'Buy Ratio', val: `${buyRatio}%`, color: buys > sells ? 'var(--green)' : 'var(--red)' },
                  { label: 'Crypto Trades', val: cryptoTrades, color: 'var(--purple)' },
                  { label: 'Bond Trades', val: bondTrades, color: 'var(--accent)' },
                  { label: 'Loans Taken', val: loans, color: loans > 0 ? 'var(--gold)' : 'var(--text-muted)' },
                  { label: 'Debt Repaid', val: repays, color: repays > 0 ? 'var(--green)' : 'var(--text-muted)' },
                  { label: 'Violations', val: unethical, color: unethical > 0 ? 'var(--red)' : 'var(--green)' },
                ].map(item => (
                  <div key={item.label} style={{ background: 'var(--surface-2)', borderRadius: 8, padding: '12px', textAlign: 'center', border: '1px solid var(--border)' }}>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.1rem', fontWeight: 700, color: item.color, marginBottom: 3 }}>{item.val}</div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.60rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{item.label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Asset mix from transactions */}
            <div className="card">
              <div className="card-title" style={{ marginBottom: 14 }}>// Asset Mix by Trade Volume</div>
              {(() => {
                const byType = {};
                txns.filter(t => t.action.startsWith('buy')).forEach(t => {
                  byType[t.asset_type || 'other'] = (byType[t.asset_type || 'other'] || 0) + (t.amount || 0);
                });
                const total = Object.values(byType).reduce((a, b) => a + b, 0) || 1;
                const TYPE_COLORS = { stocks: 'var(--green)', crypto: 'var(--purple)', bonds: 'var(--accent)', real_estate: 'var(--gold)', other: 'var(--text-muted)', debt: 'var(--red)' };
                return Object.entries(byType).sort((a, b) => b[1] - a[1]).map(([type, val]) => {
                  const pct = ((val / total) * 100).toFixed(1);
                  return (
                    <div key={type} style={{ marginBottom: 10 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-mono)', fontSize: '0.74rem', marginBottom: 4 }}>
                        <span style={{ color: 'var(--text-secondary)', textTransform: 'uppercase' }}>{type}</span>
                        <span style={{ color: TYPE_COLORS[type] || 'var(--accent)' }}>{fmt(val)} ({pct}%)</span>
                      </div>
                      <div style={{ height: 6, background: 'var(--surface-3)', borderRadius: 3, overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: `${pct}%`, background: TYPE_COLORS[type] || 'var(--accent)', borderRadius: 3, transition: 'width 0.6s ease' }} />
                      </div>
                    </div>
                  );
                });
              })()}
              {txns.filter(t => t.action.startsWith('buy')).length === 0 && (
                <div style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>No buy transactions recorded.</div>
              )}
            </div>

            {/* Quarter-by-quarter P&L with sentiment */}
            {details?.quarters?.length > 0 && (
              <div className="card">
                <div className="card-title" style={{ marginBottom: 14 }}>// P&L by Quarter</div>
                {details.quarters.map((q, i) => {
                  const up = (q.quarterly_pnl ?? 0) >= 0;
                  const SENT_COLOR = { crash: 'var(--red)', bear: '#ff8c00', neutral: 'var(--text-muted)', bull: 'var(--green)', boom: 'var(--gold)' };
                  return (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border)', fontFamily: 'var(--font-mono)', fontSize: '0.76rem' }}>
                      <span style={{ color: 'var(--text-secondary)', minWidth: 55 }}>Q{q.quarter} {q.year}</span>
                      <span style={{ color: SENT_COLOR[q.sentiment] || 'var(--text-muted)', fontSize: '0.66rem', textTransform: 'uppercase', minWidth: 55 }}>{q.sentiment}</span>
                      <span style={{ color: up ? 'var(--green)' : 'var(--red)', fontWeight: 600 }}>{up ? '+' : ''}{fmt(q.quarterly_pnl)}</span>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.65rem' }}>tax: {fmt(q.tax_paid)}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ── SUMMARY ── */}
        {detailTab === 'summary' && lastQ && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="card">
              <div className="card-title" style={{ marginBottom: 16 }}>// Final State</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
                {[
                  { label: 'Net Worth',    val: lastQ.net_worth,    color: 'var(--accent)' },
                  { label: 'Total Assets', val: lastQ.total_assets, color: 'var(--green)' },
                  { label: 'Total Debt',   val: lastQ.total_debt,   color: lastQ.total_debt > 0 ? 'var(--red)' : 'var(--green)' },
                  { label: 'Cash',         val: lastQ.cash ?? 0,    color: 'var(--accent)' },
                ].map(m => (
                  <div key={m.label} style={{ background: 'var(--surface-2)', borderRadius: 8, padding: 14, textAlign: 'center', border: '1px solid var(--border)' }}>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.63rem', color: 'var(--text-muted)', marginBottom: 4, textTransform: 'uppercase' }}>{m.label}</div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.15rem', fontWeight: 700, color: m.color }}>{fmt(m.val)}</div>
                  </div>
                ))}
              </div>
            </div>
            <div className="card">
              <div className="card-title" style={{ marginBottom: 12 }}>// Start Over</div>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.82rem', marginBottom: 14 }}>
                Restart <strong style={{ color: 'var(--text-primary)' }}>{selected.life_mode.replace(/_/g, ' ')}</strong> from scratch with the same settings.
                Your history is preserved.
              </p>
              <button onClick={() => doRestart(selected)} disabled={!!restarting}
                style={{ background: 'var(--accent-dim)', border: '1px solid var(--accent)', borderRadius: 8,
                  padding: '10px 20px', cursor: 'pointer', color: 'var(--accent)',
                  fontFamily: 'var(--font-mono)', fontSize: '0.78rem', fontWeight: 700, width: '100%' }}>
                {restarting === selected.id ? '⏳ Starting…' : '🔄 Restart This Simulation Mode'}
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  /* ─── LIST VIEW ─── */
  return (
    <div style={{ minHeight: '100vh', padding: '40px 24px', maxWidth: 1100, margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 32 }}>
        <div>
          <div className="auth-logo" style={{ textAlign: 'left', margin: '0 0 8px' }}>BANDERSNATCH</div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '2.2rem', fontWeight: 800, margin: 0 }}>Your Simulations</h1>
          <p style={{ color: 'var(--text-secondary)', margin: '6px 0 0' }}>View history, replay transactions, or restart a mode.</p>
        </div>
        <button onClick={onExit}
          style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8,
            padding: '8px 18px', cursor: 'pointer', color: 'var(--text-secondary)',
            fontFamily: 'var(--font-mono)', fontSize: '0.78rem' }}>
          {fromDashboard ? "← Back to Dashboard" : "← Back to Setup"}
        </button>
      </div>

      {msg && <div style={{ background: 'rgba(255,77,109,0.1)', border: '1px solid var(--red)', borderRadius: 8, padding: '10px 16px', marginBottom: 16, color: 'var(--red)', fontFamily: 'var(--font-mono)', fontSize: '0.78rem' }}>{msg}</div>}

      {sims.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '80px 24px', color: 'var(--text-secondary)' }}>
          <div style={{ fontSize: '3rem', marginBottom: 12 }}>📊</div>
          <div style={{ fontSize: '1.1rem', marginBottom: 6 }}>No simulations yet</div>
          <div style={{ fontSize: '0.85rem' }}>Start your first simulation to see it here.</div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {sims.map(sim => (
            <div key={sim.id} className="card" style={{ display: 'grid', gridTemplateColumns: '1fr auto auto', gap: 20, alignItems: 'center', padding: '18px 22px' }}>
              {/* Info */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <span style={{ fontSize: '1.6rem' }}>{MODE_ICONS[sim.life_mode] || '📊'}</span>
                <div>
                  <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.95rem', marginBottom: 3 }}>
                    {sim.life_mode.replace(/_/g, ' ').toUpperCase()}
                  </div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                    {sim.crisis_pack.replace(/_/g, ' ')} &nbsp;·&nbsp; {sim.quarters_completed} qtrs &nbsp;·&nbsp; start {fmt(sim.initial_net_worth)} &nbsp;·&nbsp;
                    <span style={{ color: sim.is_active ? 'var(--gold)' : 'var(--text-muted)' }}>
                      {sim.is_active ? '🔴 active' : '✅ ended'}
                    </span>
                  </div>
                </div>
              </div>

              {/* View details */}
              <button onClick={() => openSim(sim)}
                style={{ background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 7,
                  padding: '7px 14px', cursor: 'pointer', color: 'var(--text-secondary)',
                  fontFamily: 'var(--font-mono)', fontSize: '0.72rem', whiteSpace: 'nowrap' }}>
                Details →
              </button>

              {/* Restart */}
              <button onClick={() => doRestart(sim)} disabled={restarting === sim.id}
                style={{ background: 'var(--accent-dim)', border: '1px solid var(--accent)', borderRadius: 7,
                  padding: '7px 14px', cursor: 'pointer', color: 'var(--accent)',
                  fontFamily: 'var(--font-mono)', fontSize: '0.72rem', fontWeight: 700, whiteSpace: 'nowrap' }}>
                {restarting === sim.id ? '⏳' : '🔄 Restart'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
