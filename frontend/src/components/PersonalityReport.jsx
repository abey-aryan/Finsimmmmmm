import React, { useState, useEffect } from 'react';
import { apiCall } from '../App';

const TYPE_ICONS = {
  'Panic Seller':        '😰',
  'FOMO Buyer':          '🤑',
  'Overtrader':          '⚡',
  'Disciplined Investor':'🧘',
  'Speculative Trader':  '🎲',
  'No Data':             '📊',
};

function GaugeBar({ label, value, color, grade }) {
  const pct = Math.min(100, Math.max(0, value));
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--text-secondary)' }}>{label}</span>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color, fontWeight: 700 }}>{pct.toFixed(0)}</span>
          {grade && <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.60rem', color, background: `${color}18`, border: `1px solid ${color}44`, borderRadius: 6, padding: '1px 6px' }}>{grade}</span>}
        </div>
      </div>
      <div style={{ height: 6, background: 'var(--bg-2)', borderRadius: 3, overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${pct}%`, background: color, borderRadius: 3, transition: 'width 0.8s ease' }} />
      </div>
    </div>
  );
}

function TypeProbabilities({ probs }) {
  if (!probs || !Object.keys(probs).length) return null;
  const sorted = Object.entries(probs).sort((a, b) => b[1] - a[1]);
  const colors = ['var(--accent)', 'var(--green)', 'var(--purple)', 'var(--gold)', 'var(--red)'];
  return (
    <div className="card" style={{ marginBottom: 24 }}>
      <div className="card-title" style={{ marginBottom: 16 }}>ML Type Probability Distribution</div>
      {sorted.map(([name, prob], i) => (
        <div key={name} style={{ marginBottom: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{name}</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: colors[i] }}>{(prob * 100).toFixed(1)}%</span>
          </div>
          <div style={{ height: 5, background: 'var(--bg-2)', borderRadius: 3, overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${prob * 100}%`, background: colors[i], borderRadius: 3, transition: 'width 0.6s ease' }} />
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Mid-simulation profile view (fetches live behavioral analytics) ──────────
export function LiveProfile({ simulationId }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!simulationId) return;
    setLoading(true);
    apiCall(`/simulation/${simulationId}/behavioral-analytics`)
      .then(d => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, [simulationId]);

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 240, flexDirection: 'column', gap: 12 }}>
      <span className="spinner" style={{ width: 32, height: 32 }} />
      <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', fontSize: '0.78rem' }}>Analyzing your behavior…</span>
    </div>
  );

  if (!data) return (
    <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>
      No behavioral data yet — play at least one quarter.
    </div>
  );

  const r = data.report || {};
  const bs = r.behavioral_stats || {};
  const grades = r.score_grades || {};
  const name = r.investor_name || 'Unknown';
  const emoji = TYPE_ICONS[name] || '📊';

  return (
    <div className="fade-in" style={{ maxWidth: 1000, margin: '0 auto' }}>
      {/* Hero */}
      <div className="card" style={{ textAlign: 'center', padding: '40px 32px', marginBottom: 24, background: 'linear-gradient(160deg, var(--surface), var(--surface-2))', borderColor: 'var(--accent)44' }}>
        <div style={{ fontSize: '4rem', marginBottom: 12 }}>{emoji}</div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--accent)', letterSpacing: '0.3em', textTransform: 'uppercase', marginBottom: 6 }}>Your Investor Profile</div>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', fontWeight: 800, marginBottom: 12 }}>{name}</div>
        <div style={{ color: 'var(--text-secondary)', maxWidth: 520, margin: '0 auto', lineHeight: 1.7, fontSize: '0.9rem' }}>{r.description}</div>
        <div style={{ marginTop: 14, display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', background: 'var(--accent-dim)', color: 'var(--accent)', border: '1px solid var(--border-accent)', borderRadius: 20, padding: '3px 12px' }}>
            {data.quarters_analyzed} quarter{data.quarters_analyzed !== 1 ? 's' : ''} analyzed
          </span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', background: data.total_return_pct >= 0 ? 'var(--green-dim)' : 'var(--red-dim)', color: data.total_return_pct >= 0 ? 'var(--green)' : 'var(--red)', borderRadius: 20, padding: '3px 12px', border: `1px solid ${data.total_return_pct >= 0 ? 'var(--green)' : 'var(--red)'}44` }}>
            {data.total_return_pct >= 0 ? '+' : ''}{(data.total_return_pct || 0).toFixed(1)}% total return
          </span>
        </div>
      </div>

      {/* Quick stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 24 }}>
        {[
          { label: 'Net Worth', val: `$${Math.round(data.current_net_worth || 0).toLocaleString()}`, color: 'var(--accent)' },
          { label: 'Quarters Played', val: data.quarters_analyzed, color: 'var(--purple)' },
          { label: 'Total Return', val: `${(data.total_return_pct || 0) >= 0 ? '+' : ''}${(data.total_return_pct || 0).toFixed(1)}%`, color: (data.total_return_pct || 0) >= 0 ? 'var(--green)' : 'var(--red)' },
        ].map(item => (
          <div key={item.label} className="card" style={{ textAlign: 'center' }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.5rem', color: item.color, marginBottom: 4 }}>{item.val}</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.58rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>{item.label}</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginBottom: 24 }}>
        {/* Behavioral gauges */}
        <div className="card">
          <div className="card-title" style={{ marginBottom: 20 }}>🧠 Behavioral Analytics</div>
          <GaugeBar label="Panic Index"        value={r.panic_index ?? 50}      color="var(--red)"    grade={grades.panic_index} />
          <GaugeBar label="Risk Appetite"      value={r.risk_appetite ?? 50}    color="var(--orange)" grade={grades.risk_appetite} />
          <GaugeBar label="Trading Discipline" value={r.discipline_score ?? 50} color="var(--green)"  grade={grades.discipline} />
          <div style={{ borderTop: '1px solid var(--border)', paddingTop: 14, marginTop: 4 }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.62rem', color: 'var(--text-muted)', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.1em' }}>Raw Counts</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {[
                { label: 'Panic Sells',   val: bs.panic_sells ?? 0,          warn: (bs.panic_sells ?? 0) > 2 },
                { label: 'FOMO Buys',     val: bs.fomo_buys ?? 0,            warn: (bs.fomo_buys ?? 0) > 2 },
                { label: 'Disciplined Holds', val: bs.disciplined_holds ?? 0, good: true },
                { label: 'Leverage Used', val: bs.leverage_events ?? 0,      warn: (bs.leverage_events ?? 0) > 2 },
                { label: 'Violations',    val: bs.ethical_violations ?? 0,   warn: (bs.ethical_violations ?? 0) > 0 },
                { label: 'Crash Resil.', val: `${bs.crash_resilience_pct ?? 0}%`, good: true },
              ].map(item => (
                <div key={item.label} style={{ background: 'var(--bg-2)', borderRadius: 8, padding: 10 }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.1rem', color: item.warn ? 'var(--red)' : item.good ? 'var(--green)' : 'var(--accent)', marginBottom: 2 }}>{item.val}</div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.60rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em' }}>{item.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Strengths + Weaknesses */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <div className="card-title" style={{ marginBottom: 12, color: 'var(--green)' }}>✅ Strengths</div>
            {(r.strengths || []).length === 0
              ? <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', fontFamily: 'var(--font-mono)' }}>Play more quarters to unlock…</div>
              : (r.strengths || []).map((s, i) => (
                <div key={i} style={{ display: 'flex', gap: 10, padding: '9px 12px', background: 'var(--green-dim)', borderRadius: 8, marginBottom: 6 }}>
                  <span style={{ color: 'var(--green)' }}>▸</span>
                  <span style={{ fontSize: '0.84rem' }}>{s}</span>
                </div>
              ))}
          </div>
          <div className="card">
            <div className="card-title" style={{ marginBottom: 12, color: 'var(--red)' }}>⚠️ Blind Spots</div>
            {(r.weaknesses || []).length === 0
              ? <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', fontFamily: 'var(--font-mono)' }}>Play more quarters to unlock…</div>
              : (r.weaknesses || []).map((w, i) => (
                <div key={i} style={{ display: 'flex', gap: 10, padding: '9px 12px', background: 'var(--red-dim)', borderRadius: 8, marginBottom: 6 }}>
                  <span style={{ color: 'var(--red)' }}>▸</span>
                  <span style={{ fontSize: '0.84rem' }}>{w}</span>
                </div>
              ))}
          </div>
        </div>
      </div>

      {r.type_probabilities && Object.keys(r.type_probabilities).length > 0 && <TypeProbabilities probs={r.type_probabilities} />}

      {/* Recommendations */}
      {(r.recommendations || []).length > 0 && (
        <div className="card" style={{ marginBottom: 24 }}>
          <div className="card-title" style={{ marginBottom: 16, color: 'var(--accent)' }}>💡 Personalized Recommendations</div>
          {(r.recommendations || []).map((rec, i) => (
            <div key={i} style={{ display: 'flex', gap: 16, padding: '12px 14px', background: 'var(--surface-2)', borderRadius: 10, marginBottom: 10 }}>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', color: 'var(--accent)', minWidth: 28, fontWeight: 700 }}>0{i + 1}</div>
              <div style={{ fontSize: '0.875rem', lineHeight: 1.6 }}>{rec}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── End-of-simulation full report ─────────────────────────────────────────────
export default function PersonalityReport({ report, onNewSim }) {
  if (!report) return null;
  const pr = report.personality_report || report;
  const tax = report.tax_efficiency || {};
  const fs = report.final_stats || {};
  const { personality, description, strengths, weaknesses,
    recommendations, panic_index, risk_appetite, discipline_score,
    behavioral_stats, score_grades, type_probabilities } = pr;

  const mlName = pr.ml_investor_name || '';
  const mlDesc = pr.ml_description || '';
  const primaryName = mlName || personality || 'Unknown';
  const primaryDesc = mlName ? mlDesc : (description || '');
  const primaryStrengths = mlName ? (pr.ml_strengths || []) : (strengths || []);
  const primaryWeaknesses = mlName ? (pr.ml_weaknesses || []) : (weaknesses || []);
  const primaryRecs = mlName ? (pr.ml_recommendations || []) : (recommendations || []);
  const secondaryName = (mlName && personality && mlName !== personality) ? personality : null;
  const emoji = TYPE_ICONS[primaryName] || TYPE_ICONS[personality] || '📊';
  const bs = behavioral_stats || {};
  const grades = score_grades || {};
  const fmt = n => Math.round(n || 0).toLocaleString();

  return (
    <div className="fade-in" style={{ maxWidth: 960, margin: '0 auto' }}>
      <div className="card" style={{ textAlign: 'center', padding: '48px 40px', marginBottom: 24, background: 'linear-gradient(160deg, var(--surface), var(--surface-2))', borderColor: 'var(--accent)44' }}>
        <div style={{ fontSize: '5rem', marginBottom: 16 }}>{emoji}</div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--accent)', letterSpacing: '0.3em', textTransform: 'uppercase', marginBottom: 8 }}>Final Investor Personality</div>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.2rem', fontWeight: 800, marginBottom: 16 }}>{primaryName}</div>
        <div style={{ color: 'var(--text-secondary)', maxWidth: 580, margin: '0 auto', lineHeight: 1.7, fontSize: '0.95rem' }}>{primaryDesc}</div>
        {secondaryName && (
          <div style={{ marginTop: 14, padding: '6px 16px', background: 'var(--surface-2)', borderRadius: 20, display: 'inline-block', border: '1px solid var(--border)' }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--text-muted)' }}>Rule-based: </span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--text-secondary)' }}>{secondaryName}</span>
          </div>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
        {[
          { label: 'Final Net Worth', val: `$${fmt(fs?.final_net_worth)}`, color: (fs?.final_net_worth ?? 0) >= 0 ? 'var(--green)' : 'var(--red)' },
          { label: 'Total Return', val: `${(fs?.total_return_pct ?? 0) >= 0 ? '+' : ''}${(fs?.total_return_pct ?? 0).toFixed(1)}%`, color: (fs?.total_return_pct ?? 0) >= 0 ? 'var(--green)' : 'var(--red)' },
          { label: 'Ethical Score', val: `${(fs?.ethical_score ?? 100).toFixed(0)}/100`, color: (fs?.ethical_score ?? 100) >= 80 ? 'var(--green)' : 'var(--gold)' },
          { label: 'Tax Efficiency', val: tax?.grade || 'N/A', color: 'var(--purple)' },
        ].map(item => (
          <div key={item.label} className="card" style={{ textAlign: 'center' }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.5rem', color: item.color, marginBottom: 4 }}>{item.val}</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.6rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>{item.label}</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginBottom: 24 }}>
        <div className="card">
          <div className="card-title" style={{ marginBottom: 20 }}>🧠 Behavioral Analytics</div>
          <GaugeBar label="Panic Index"        value={panic_index ?? 0}      color="var(--red)"    grade={grades.panic_index} />
          <GaugeBar label="Risk Appetite"      value={risk_appetite ?? 0}    color="var(--orange)" grade={grades.risk_appetite} />
          <GaugeBar label="Trading Discipline" value={discipline_score ?? 0} color="var(--green)"  grade={grades.discipline} />
          {tax?.score != null && <GaugeBar label="Tax Efficiency" value={tax.score} color="var(--purple)" grade={tax.grade} />}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <div className="card-title" style={{ marginBottom: 12, color: 'var(--green)' }}>✅ Strengths</div>
            {primaryStrengths.map((s, i) => <div key={i} style={{ display: 'flex', gap: 10, padding: '9px 12px', background: 'var(--green-dim)', borderRadius: 8, marginBottom: 6 }}><span style={{ color: 'var(--green)' }}>▸</span><span style={{ fontSize: '0.85rem' }}>{s}</span></div>)}
          </div>
          <div className="card">
            <div className="card-title" style={{ marginBottom: 12, color: 'var(--red)' }}>⚠️ Blind Spots</div>
            {primaryWeaknesses.map((w, i) => <div key={i} style={{ display: 'flex', gap: 10, padding: '9px 12px', background: 'var(--red-dim)', borderRadius: 8, marginBottom: 6 }}><span style={{ color: 'var(--red)' }}>▸</span><span style={{ fontSize: '0.85rem' }}>{w}</span></div>)}
          </div>
        </div>
      </div>

      {type_probabilities && Object.keys(type_probabilities).length > 0 && <TypeProbabilities probs={type_probabilities} />}

      {primaryRecs.length > 0 && (
        <div className="card" style={{ marginBottom: 24 }}>
          <div className="card-title" style={{ marginBottom: 16, color: 'var(--accent)' }}>💡 Recommendations</div>
          {primaryRecs.map((r, i) => (
            <div key={i} style={{ display: 'flex', gap: 16, padding: '12px 14px', background: 'var(--surface-2)', borderRadius: 10, marginBottom: 10 }}>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', color: 'var(--accent)', minWidth: 28, fontWeight: 700 }}>0{i + 1}</div>
              <div style={{ fontSize: '0.875rem', lineHeight: 1.6 }}>{r}</div>
            </div>
          ))}
        </div>
      )}

      {onNewSim && <button className="btn btn-primary btn-lg w-full" onClick={onNewSim}>Start New Simulation →</button>}
    </div>
  );
}
