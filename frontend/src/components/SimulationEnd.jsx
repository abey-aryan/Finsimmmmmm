import React, { useState, useEffect } from 'react';
import { apiCall } from '../App';

const fmt = n => Math.abs(Math.round(n || 0)).toLocaleString();

const TYPE_ICONS = {
  'Panic Seller':         '😰',
  'FOMO Buyer':           '🤑',
  'Overtrader':           '⚡',
  'Disciplined Investor': '🧘',
  'Speculative Trader':   '🎲',
  'No Data':              '📊',
};

function GaugeBar({ label, value, color, grade }) {
  const pct = Math.min(100, Math.max(0, value ?? 0));
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--text-secondary)' }}>{label}</span>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color, fontWeight: 700 }}>{pct.toFixed(0)}</span>
          {grade && <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.58rem', color, background: `${color}18`, border: `1px solid ${color}44`, borderRadius: 6, padding: '1px 5px' }}>{grade}</span>}
        </div>
      </div>
      <div style={{ height: 6, background: 'var(--bg-2)', borderRadius: 3, overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${pct}%`, background: color, borderRadius: 3, transition: 'width 1s ease' }} />
      </div>
    </div>
  );
}

export default function SimulationEnd({ simulationId, onNewSim, onRestart, onExit }) {
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab]         = useState('summary');
  const [restarting, setRestarting] = useState(false);

  useEffect(() => {
    if (!simulationId) return;
    // Try /report first (ended sim), fall back to /behavioral-analytics
    apiCall(`/simulation/${simulationId}/report`)
      .then(d => { setData(d); setLoading(false); })
      .catch(() => {
        apiCall(`/simulation/${simulationId}/behavioral-analytics`)
          .then(d => {
            // Reshape behavioral-analytics into report shape
            setData({
              personality_report: {
                personality:     d.report?.investor_name,
                description:     d.report?.description,
                strengths:       d.report?.strengths  || [],
                weaknesses:      d.report?.weaknesses || [],
                recommendations: d.report?.recommendations || [],
                panic_index:     d.report?.panic_index,
                risk_appetite:   d.report?.risk_appetite,
                discipline_score:d.report?.discipline_score,
                behavioral_stats:d.report?.behavioral_stats || {},
                score_grades:    d.report?.score_grades || {},
                type_probabilities: d.report?.type_probabilities || {},
              },
              tax_efficiency: {},
              final_stats: {
                final_net_worth: d.current_net_worth,
                total_return_pct: d.total_return_pct,
                quarters_played:  d.quarters_analyzed,
                ethical_score:    100,
              },
              is_active: false,
            });
            setLoading(false);
          })
          .catch(() => setLoading(false));
      });
  }, [simulationId]);

  const handleRestart = async () => {
    setRestarting(true);
    try {
      const res = await apiCall(`/simulation/${simulationId}/restart`, { method: 'POST' });
      onRestart?.(res.simulation_id, res.session_key, res.initial_state);
    } catch (e) {
      console.error('Restart failed', e);
      setRestarting(false);
    }
  };

  if (loading) return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-0)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 16 }}>
      <span className="spinner" style={{ width: 40, height: 40 }} />
      <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', fontSize: '0.8rem' }}>Generating your report…</span>
    </div>
  );

  if (!data) return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-0)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 16 }}>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', color: 'var(--text-primary)' }}>Could not load simulation report.</div>
      <button className="btn btn-primary" onClick={onExit}>← Back to Setup</button>
    </div>
  );

  const pr     = data.personality_report || {};
  const fs     = data.final_stats        || {};
  const tax    = data.tax_efficiency     || {};
  const bs     = pr.behavioral_stats     || {};
  const grades = pr.score_grades         || {};
  const name   = pr.ml_investor_name || pr.personality || 'Unknown';
  const desc   = pr.ml_description   || pr.description || '';
  const strengths    = pr.ml_strengths    || pr.strengths    || [];
  const weaknesses   = pr.ml_weaknesses   || pr.weaknesses   || [];
  const recs         = pr.ml_recommendations || pr.recommendations || [];
  const emoji        = TYPE_ICONS[name] || '📊';
  const returnPct    = fs.total_return_pct ?? 0;
  const returnColor  = returnPct >= 0 ? 'var(--green)' : 'var(--red)';

  const TABS = [
    { id: 'summary',  label: '🏆 Summary'   },
    { id: 'behavior', label: '🧠 Behavioral' },
    { id: 'recs',     label: '💡 What to Improve' },
  ];

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-0)', color: 'var(--text-primary)' }}>

      {/* Hero banner */}
      <div style={{
        background: 'linear-gradient(160deg,#05090f 0%,#0a1020 50%,#0d1526 100%)',
        borderBottom: '1px solid rgba(34,211,238,0.12)',
        padding: '48px 24px 40px', textAlign: 'center',
      }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--accent)', letterSpacing: '0.3em', textTransform: 'uppercase', marginBottom: 10 }}>
          Simulation Complete
        </div>
        <div style={{ fontSize: '4.5rem', marginBottom: 12 }}>{emoji}</div>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.4rem', fontWeight: 900, marginBottom: 10 }}>{name}</div>
        <div style={{ color: 'var(--text-secondary)', maxWidth: 520, margin: '0 auto 20px', lineHeight: 1.7, fontSize: '0.9rem' }}>{desc}</div>

        {/* Key stats row */}
        <div style={{ display: 'flex', gap: 16, justifyContent: 'center', flexWrap: 'wrap', marginBottom: 28 }}>
          {[
            { label: 'Final Net Worth',  val: `$${fmt(fs.final_net_worth)}`,    color: 'var(--accent)' },
            { label: 'Total Return',     val: `${returnPct >= 0 ? '+' : ''}${returnPct.toFixed(1)}%`,  color: returnColor },
            { label: 'Quarters Played', val: fs.quarters_played ?? '—',          color: 'var(--purple)' },
            { label: 'Ethical Score',   val: `${(fs.ethical_score ?? 100).toFixed(0)}/100`, color: (fs.ethical_score ?? 100) >= 80 ? 'var(--green)' : 'var(--gold)' },
          ].map(item => (
            <div key={item.label} style={{ padding: '12px 20px', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, minWidth: 130, textAlign: 'center' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.4rem', fontWeight: 800, color: item.color, marginBottom: 3 }}>{item.val}</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.56rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>{item.label}</div>
            </div>
          ))}
        </div>

        {/* Action buttons */}
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
          <button className="btn btn-primary btn-lg" onClick={onNewSim}>
            🚀 Start New Simulation
          </button>
          <button
            className="btn btn-secondary btn-lg"
            onClick={handleRestart}
            disabled={restarting}
            style={{ minWidth: 200 }}
          >
            {restarting ? <><span className="spinner" /> Restarting…</> : '🔄 Replay Same Scenario'}
          </button>
          <button className="btn btn-ghost btn-lg" onClick={onExit}>
            ← Back to Setup
          </button>
        </div>
      </div>

      {/* Tab nav */}
      <div style={{ background: 'var(--surface)', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'center', gap: 0 }}>
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} style={{
            padding: '14px 24px', border: 'none', background: 'none', cursor: 'pointer',
            fontFamily: 'var(--font-mono)', fontSize: '0.78rem', fontWeight: tab === t.id ? 700 : 400,
            color: tab === t.id ? 'var(--accent)' : 'var(--text-muted)',
            borderBottom: tab === t.id ? '2px solid var(--accent)' : '2px solid transparent',
            transition: 'all 140ms',
          }}>{t.label}</button>
        ))}
      </div>

      {/* Tab content */}
      <div style={{ maxWidth: 900, margin: '0 auto', padding: '32px 24px 64px' }}>

        {/* SUMMARY */}
        {tab === 'summary' && (
          <div className="fade-in">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
              {/* Strengths */}
              <div className="card">
                <div className="card-title" style={{ color: 'var(--green)', marginBottom: 14 }}>✅ Your Strengths</div>
                {strengths.length === 0
                  ? <div style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: '0.78rem' }}>No data yet.</div>
                  : strengths.map((s, i) => (
                    <div key={i} style={{ display: 'flex', gap: 10, padding: '9px 12px', background: 'var(--green-dim)', borderRadius: 8, marginBottom: 6 }}>
                      <span style={{ color: 'var(--green)' }}>▸</span>
                      <span style={{ fontSize: '0.84rem' }}>{s}</span>
                    </div>
                  ))}
              </div>
              {/* Weaknesses */}
              <div className="card">
                <div className="card-title" style={{ color: 'var(--red)', marginBottom: 14 }}>⚠️ Blind Spots</div>
                {weaknesses.length === 0
                  ? <div style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: '0.78rem' }}>No data yet.</div>
                  : weaknesses.map((w, i) => (
                    <div key={i} style={{ display: 'flex', gap: 10, padding: '9px 12px', background: 'var(--red-dim)', borderRadius: 8, marginBottom: 6 }}>
                      <span style={{ color: 'var(--red)' }}>▸</span>
                      <span style={{ fontSize: '0.84rem' }}>{w}</span>
                    </div>
                  ))}
              </div>
            </div>

            {/* Tax */}
            {tax?.score != null && (
              <div className="card" style={{ marginTop: 20 }}>
                <div className="card-title" style={{ marginBottom: 12 }}>🧾 Tax Efficiency</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 10 }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '2rem', fontWeight: 800, color: 'var(--purple)' }}>{tax.grade || 'N/A'}</div>
                  <div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: 'var(--text-primary)' }}>Score: {tax.score}/100</div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--text-muted)' }}>Effective rate: {((tax.effective_rate ?? 0) * 100).toFixed(1)}%</div>
                  </div>
                </div>
                {(tax.insights || []).map((t, i) => (
                  <div key={i} style={{ padding: '8px 12px', background: 'var(--purple-dim)', borderRadius: 8, marginBottom: 6, fontSize: '0.8rem', color: 'var(--text-secondary)', border: '1px solid rgba(192,132,252,0.15)' }}>
                    {t}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* BEHAVIORAL */}
        {tab === 'behavior' && (
          <div className="card fade-in">
            <div className="card-title" style={{ marginBottom: 20 }}>🧠 Behavioral Analysis</div>
            <GaugeBar label="Panic Index"        value={pr.panic_index}      color="var(--red)"    grade={grades.panic_index} />
            <GaugeBar label="Risk Appetite"      value={pr.risk_appetite}    color="var(--orange)" grade={grades.risk_appetite} />
            <GaugeBar label="Trading Discipline" value={pr.discipline_score} color="var(--green)"  grade={grades.discipline} />
            {tax?.score != null && <GaugeBar label="Tax Efficiency" value={tax.score} color="var(--purple)" grade={tax.grade} />}
            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 16, marginTop: 4 }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.62rem', color: 'var(--text-muted)', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.1em' }}>Decision Stats</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
                {[
                  { label: 'Total Decisions',   val: bs.total_decisions ?? '—',                good: false },
                  { label: 'Panic Sells',        val: bs.panic_sells ?? 0,                     warn: (bs.panic_sells ?? 0) > 2 },
                  { label: 'FOMO Buys',          val: bs.fomo_buys ?? 0,                       warn: (bs.fomo_buys ?? 0) > 2 },
                  { label: 'Disciplined Holds',  val: bs.disciplined_holds ?? 0,               good: true },
                  { label: 'Leverage Events',    val: bs.leverage_events ?? 0,                 warn: (bs.leverage_events ?? 0) > 2 },
                  { label: 'Ethical Violations', val: bs.ethical_violations ?? 0,              warn: (bs.ethical_violations ?? 0) > 0 },
                  { label: 'Crash Resilience',   val: `${bs.crash_resilience_pct ?? 0}%`,      good: true },
                ].map(item => (
                  <div key={item.label} style={{ background: 'var(--bg-2)', borderRadius: 8, padding: '12px 14px' }}>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.2rem', color: item.warn ? 'var(--red)' : item.good ? 'var(--green)' : 'var(--accent)', marginBottom: 4 }}>{item.val}</div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.58rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em' }}>{item.label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* RECOMMENDATIONS */}
        {tab === 'recs' && (
          <div className="fade-in">
            <div className="card" style={{ marginBottom: 20 }}>
              <div className="card-title" style={{ color: 'var(--accent)', marginBottom: 18 }}>💡 What To Improve Next Time</div>
              {recs.length === 0
                ? <div style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>No recommendations — impressive discipline!</div>
                : recs.map((r, i) => (
                  <div key={i} style={{ display: 'flex', gap: 16, padding: '14px 16px', background: 'var(--surface-2)', borderRadius: 12, marginBottom: 12, border: '1px solid var(--border)' }}>
                    <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem', color: 'var(--accent)', minWidth: 28, fontWeight: 800, flexShrink: 0 }}>0{i + 1}</div>
                    <div style={{ fontSize: '0.875rem', lineHeight: 1.65, color: 'var(--text-primary)' }}>{r}</div>
                  </div>
                ))}
            </div>

            {/* ML explanation */}
            <div className="card" style={{ background: 'linear-gradient(135deg,rgba(34,211,238,0.04),transparent)', borderColor: 'var(--border-accent)' }}>
              <div className="card-title" style={{ marginBottom: 12, color: 'var(--accent)' }}>🤖 How the ML Model Scored You</div>
              <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.7 }}>
                Your investor type <strong style={{ color: 'var(--text-primary)' }}>{name}</strong> was classified by analyzing {fs.quarters_played ?? 0} quarters of decisions — every buy, sell, hold, and loan action — mapped against the prevailing market sentiment at the time.
              </div>
              <div style={{ marginTop: 12, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                {[
                  { icon: '😰', label: 'Selling in crashes = Panic Seller', active: (bs.panic_sells ?? 0) >= 2 },
                  { icon: '🤑', label: 'Buying at peaks = FOMO Buyer',      active: (bs.fomo_buys ?? 0) >= 2 },
                  { icon: '🧘', label: 'Holding through storms = Disciplined', active: (bs.disciplined_holds ?? 0) >= 2 },
                  { icon: '🎲', label: 'Excessive leverage = Speculative',  active: (bs.leverage_events ?? 0) >= 2 },
                ].map(item => (
                  <div key={item.label} style={{ padding: '10px 12px', background: item.active ? 'rgba(34,211,238,0.06)' : 'var(--bg-2)', borderRadius: 8, border: `1px solid ${item.active ? 'var(--accent)44' : 'var(--border)'}`, opacity: item.active ? 1 : 0.5 }}>
                    <span style={{ fontSize: '1.2rem', marginRight: 8 }}>{item.icon}</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: item.active ? 'var(--accent)' : 'var(--text-muted)' }}>{item.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Bottom CTA */}
        <div style={{ display: 'flex', gap: 10, marginTop: 32, justifyContent: 'center', flexWrap: 'wrap' }}>
          <button className="btn btn-primary btn-lg" onClick={onNewSim}>🚀 New Simulation</button>
          <button className="btn btn-secondary btn-lg" onClick={handleRestart} disabled={restarting}>
            {restarting ? <><span className="spinner" /> Restarting…</> : '🔄 Replay Scenario'}
          </button>
          <button className="btn btn-ghost" onClick={onExit}>← Back to Setup</button>
        </div>
      </div>
    </div>
  );
}
