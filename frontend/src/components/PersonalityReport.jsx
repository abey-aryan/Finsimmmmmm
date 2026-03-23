import React from 'react';

const fmt = n => n == null ? '—' : (n < 0 ? '-' : '') + '$' + Math.abs(n).toLocaleString(undefined, { maximumFractionDigits: 0 });

const TYPE_ICONS = {
  'Panic Seller': '😰', 'FOMO Buyer': '🤑', 'Overtrader': '📊',
  'Disciplined Investor': '🧙', 'Speculative Trader': '🎲',
  'Balanced Strategist': '⚖️', 'Shadow Operator': '🕵️',
  'Warren Buffett Disciple': '🏛️', 'Nervous Saver': '😬',
  'Reckless Risk-Taker': '💣', 'Emotional Whiplash Trader': '🎢',
};

function GaugeBar({ label, value, color, grade }) {
  const pct = Math.min(100, Math.max(0, value || 0));
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{label}</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.85rem', color }}>{typeof value === 'number' ? value.toFixed(1) : value}</span>
          {grade && <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.9rem', background: `${color}22`, border: `1px solid ${color}66`, borderRadius: 6, padding: '1px 8px', color }}>{grade}</span>}
        </div>
      </div>
      <div style={{ height: 8, background: 'var(--bg-2)', borderRadius: 4, overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${pct}%`, borderRadius: 4, background: `linear-gradient(90deg, ${color}88, ${color})`, transition: 'width 0.8s cubic-bezier(0.4,0,0.2,1)' }} />
      </div>
    </div>
  );
}

function TypeProbabilities({ probs }) {
  if (!probs || !Object.keys(probs).length) return null;
  const sorted = Object.entries(probs).sort((a, b) => b[1] - a[1]);
  const colors = ['var(--accent)','var(--green)','var(--purple)','var(--gold)','var(--red)'];
  return (
    <div className="card" style={{ marginBottom: 24 }}>
      <div className="card-title" style={{ marginBottom: 16 }}>// ML Type Probability Distribution</div>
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

export default function PersonalityReport({ report, onNewSim }) {
  if (!report) return null;
  const pr = report.personality_report || report;
  const tax = report.tax_efficiency || {};
  const fs  = report.final_stats || {};
  const { personality, description, strengths, weaknesses,
          recommendations, panic_index, risk_appetite, discipline_score,
          behavioral_stats, score_grades, type_probabilities, stats } = pr;

  // ML model name takes priority — it's based on actual action-by-action analysis
  // Fall back to rule-based personality if ML not available
  const mlName = pr.ml_investor_name || '';
  const mlDesc = pr.ml_description || '';
  const mlStrengths = pr.ml_strengths || [];
  const mlWeaknesses = pr.ml_weaknesses || [];
  const mlRecs = pr.ml_recommendations || [];

  // Single unified name: prefer ML classification (more accurate), fall back to rule-based
  const primaryName = mlName || personality || 'Unknown';
  const primaryDesc = mlName ? mlDesc : (description || '');
  const primaryStrengths = mlName ? mlStrengths : (strengths || []);
  const primaryWeaknesses = mlName ? mlWeaknesses : (weaknesses || []);
  const primaryRecs = mlName ? mlRecs : (recommendations || []);

  // Show rule-based as secondary label only when it differs
  const secondaryName = (mlName && personality && mlName !== personality) ? personality : null;

  const emoji = TYPE_ICONS[primaryName] || TYPE_ICONS[personality] || '📊';
  const bs = behavioral_stats || stats || {};
  const grades = score_grades || {};

  return (
    <div className="fade-in" style={{ maxWidth: 960, margin: '0 auto' }}>
      {/* Hero */}
      <div className="card" style={{ textAlign: 'center', padding: '48px 40px', marginBottom: 24, background: 'linear-gradient(160deg, var(--surface), var(--surface-2))', borderColor: 'var(--accent)44' }}>
        <div style={{ fontSize: '5rem', marginBottom: 16 }}>{emoji}</div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--accent)', letterSpacing: '0.3em', textTransform: 'uppercase', marginBottom: 8 }}>Your Investor Personality</div>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.2rem', fontWeight: 800, marginBottom: 16 }}>{primaryName}</div>
        <div style={{ color: 'var(--text-secondary)', maxWidth: 580, margin: '0 auto', lineHeight: 1.7, fontSize: '0.95rem' }}>{primaryDesc}</div>
        {secondaryName && (
          <div style={{ marginTop: 14, padding: '6px 16px', background: 'var(--surface-2)', borderRadius: 20, display: 'inline-block', border: '1px solid var(--border)' }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--text-muted)' }}>Rule-based profile: </span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--text-secondary)' }}>{secondaryName}</span>
          </div>
        )}
      </div>

      {/* Top stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
        {[
          { label: 'Final Net Worth',  val: fmt(fs?.final_net_worth),  color: (fs?.final_net_worth??0)>=0?'var(--green)':'var(--red)' },
          { label: 'Total Return',     val: `${(fs?.total_return_pct??0)>=0?'+':''}${(fs?.total_return_pct??0).toFixed(1)}%`, color: (fs?.total_return_pct??0)>=0?'var(--green)':'var(--red)' },
          { label: 'Ethical Score',    val: `${(fs?.ethical_score??100).toFixed(0)}/100`, color: (fs?.ethical_score??100)>=80?'var(--green)':'var(--gold)' },
          { label: 'Tax Efficiency',   val: tax?.grade || 'N/A', color: 'var(--purple)' },
        ].map(item => (
          <div key={item.label} className="card" style={{ textAlign: 'center' }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.5rem', color: item.color, marginBottom: 4 }}>{item.val}</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.6rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>{item.label}</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginBottom: 24 }}>
        {/* Gauges */}
        <div className="card">
          <div className="card-title" style={{ marginBottom: 20 }}>// Behavioral Analytics</div>
          <GaugeBar label="Panic Index"       value={panic_index??0}     color="var(--red)"    grade={grades?.panic_index} />
          <GaugeBar label="Risk Appetite"     value={risk_appetite??0}   color="var(--orange)" grade={grades?.risk_appetite} />
          <GaugeBar label="Trading Discipline"value={discipline_score??0}color="var(--green)"  grade={grades?.discipline} />
          {tax?.score != null && <GaugeBar label="Tax Efficiency" value={tax.score} color="var(--purple)" grade={tax.grade} />}
          <div className="separator" />
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.1em' }}>Raw Counts</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {[
              { label: 'Panic Sells',   val: bs?.panic_sells??0,            warn: (bs?.panic_sells??0)>2 },
              { label: 'FOMO Buys',     val: bs?.fomo_buys??0,              warn: (bs?.fomo_buys??0)>2 },
              { label: 'Disc. Holds',   val: bs?.disciplined_holds??0,       good: true },
              { label: 'Leverage',      val: bs?.leverage_events??bs?.leverage_instances??0, warn: (bs?.leverage_events??0)>2 },
              { label: 'Violations',    val: bs?.ethical_violations??0,      warn: (bs?.ethical_violations??0)>0 },
              { label: 'Crash Resist.', val: `${bs?.crash_resilience_pct??0}%`, good: true },
            ].map(item => (
              <div key={item.label} style={{ background: 'var(--bg-2)', borderRadius: 8, padding: 10 }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.1rem', color: item.warn?'var(--red)':item.good?'var(--green)':'var(--accent)', marginBottom: 2 }}>{item.val}</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.62rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em' }}>{item.label}</div>
              </div>
            ))}
          </div>
        </div>
        {/* S + W */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <div className="card-title" style={{ marginBottom: 14, color: 'var(--green)' }}>✅ Strengths</div>
            {primaryStrengths.map((s,i) => <div key={i} style={{ display:'flex', gap:10, padding:'10px 14px', background:'var(--green-dim)', borderRadius:8, marginBottom:8 }}><span style={{color:'var(--green)'}}>▸</span><span style={{fontSize:'0.85rem'}}>{s}</span></div>)}
          </div>
          <div className="card">
            <div className="card-title" style={{ marginBottom: 14, color: 'var(--red)' }}>⚠️ Blind Spots</div>
            {primaryWeaknesses.map((w,i) => <div key={i} style={{ display:'flex', gap:10, padding:'10px 14px', background:'var(--red-dim)', borderRadius:8, marginBottom:8 }}><span style={{color:'var(--red)'}}>▸</span><span style={{fontSize:'0.85rem'}}>{w}</span></div>)}
          </div>
        </div>
      </div>

      {type_probabilities && Object.keys(type_probabilities).length > 0 && <TypeProbabilities probs={type_probabilities} />}

      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card-title" style={{ marginBottom: 16, color: 'var(--accent)' }}>💡 Personalized Recommendations</div>
        {primaryRecs.map((r,i) => (
          <div key={i} style={{ display:'flex', gap:16, padding:'14px 16px', background:'var(--surface-2)', borderRadius:10, marginBottom:12 }}>
            <div style={{ fontFamily:'var(--font-display)', fontSize:'1rem', color:'var(--accent)', minWidth:28, fontWeight:700 }}>0{i+1}</div>
            <div style={{ fontSize:'0.875rem', lineHeight:1.6 }}>{r}</div>
          </div>
        ))}
      </div>

      {tax?.insights?.length > 0 && (
        <div className="card" style={{ marginBottom: 24 }}>
          <div className="card-title" style={{ marginBottom: 12 }}>// Tax Efficiency Insights</div>
          {tax.insights.map((t,i) => <div key={i} className="alert alert-info">{t}</div>)}
          <div style={{ fontFamily:'var(--font-mono)', fontSize:'0.78rem', color:'var(--text-secondary)', marginTop:8 }}>
            Effective rate: <span style={{color:'var(--text-primary)'}}>{((tax.effective_rate??0)*100).toFixed(1)}%</span>
            {' '}· Score: <span style={{color:'var(--purple)'}}>{tax.score}/100</span>
          </div>
        </div>
      )}

      <button className="btn btn-primary btn-lg w-full" onClick={onNewSim}>Start New Simulation →</button>
    </div>
  );
}
