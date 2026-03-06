import React from 'react';

const fmt = n => n == null ? '—' : (n < 0 ? '-' : '') + '$' + Math.abs(n).toLocaleString(undefined, { maximumFractionDigits: 0 });

const PERSONALITY_EMOJI = {
  'Emotional Whiplash Trader': '🎢',
  'Nervous Saver': '😰',
  'Reckless Risk-Taker': '🎰',
  'Warren Buffett Disciple': '🧙',
  'Shadow Operator': '🕵️',
  'Balanced Strategist': '⚖️',
};

export default function PersonalityReport({ report, onNewSim }) {
  if (!report) return null;

  const { personality_report, tax_efficiency, final_stats } = report;
  if (!personality_report) return null;

  const { personality, description, strengths, weaknesses, recommendations, stats } = personality_report;
  const emoji = PERSONALITY_EMOJI[personality] || '📊';

  return (
    <div className="fade-in" style={{ maxWidth: 900, margin: '0 auto' }}>
      {/* ── Hero ── */}
      <div className="card" style={{ textAlign: 'center', padding: '48px 40px', marginBottom: 24, borderColor: 'var(--accent)44', background: 'linear-gradient(160deg, var(--surface) 0%, var(--surface-2) 100%)' }}>
        <div style={{ fontSize: '5rem', marginBottom: 16 }}>{emoji}</div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--accent)', letterSpacing: '0.3em', textTransform: 'uppercase', marginBottom: 8 }}>
          Your Investor Personality
        </div>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.2rem', fontWeight: 800, marginBottom: 20 }}>
          {personality}
        </div>
        <div style={{ color: 'var(--text-secondary)', maxWidth: 580, margin: '0 auto', lineHeight: 1.7, fontSize: '0.95rem' }}>
          {description}
        </div>
      </div>

      {/* ── Final stats ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
        {[
          { label: 'Final Net Worth', val: fmt(final_stats?.final_net_worth), color: final_stats?.final_net_worth >= 0 ? 'var(--green)' : 'var(--red)' },
          { label: 'Total Return', val: `${(final_stats?.total_return_pct || 0).toFixed(1)}%`, color: (final_stats?.total_return_pct || 0) >= 0 ? 'var(--green)' : 'var(--red)' },
          { label: 'Ethical Score', val: `${(final_stats?.ethical_score || 0).toFixed(0)}/100`, color: final_stats?.ethical_score >= 80 ? 'var(--green)' : final_stats?.ethical_score >= 60 ? 'var(--gold)' : 'var(--red)' },
          { label: 'Tax Efficiency', val: tax_efficiency?.grade || 'N/A', color: 'var(--purple)' },
        ].map(item => (
          <div key={item.label} className="card" style={{ textAlign: 'center' }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.6rem', color: item.color, marginBottom: 4 }}>{item.val}</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.6rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>{item.label}</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginBottom: 24 }}>
        {/* Strengths */}
        <div className="card">
          <div className="card-title" style={{ marginBottom: 16, color: 'var(--green)' }}>✅ Strengths</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {(strengths || []).map((s, i) => (
              <div key={i} style={{ display: 'flex', gap: 10, padding: '10px 14px', background: 'var(--green-dim)', borderRadius: 8 }}>
                <span style={{ color: 'var(--green)', fontSize: '1rem' }}>▸</span>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-primary)' }}>{s}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Weaknesses */}
        <div className="card">
          <div className="card-title" style={{ marginBottom: 16, color: 'var(--red)' }}>⚠️ Blind Spots</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {(weaknesses || []).map((w, i) => (
              <div key={i} style={{ display: 'flex', gap: 10, padding: '10px 14px', background: 'var(--red-dim)', borderRadius: 8 }}>
                <span style={{ color: 'var(--red)', fontSize: '1rem' }}>▸</span>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-primary)' }}>{w}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recommendations */}
      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card-title" style={{ marginBottom: 16, color: 'var(--accent)' }}>💡 Personalized Recommendations</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {(recommendations || []).map((r, i) => (
            <div key={i} style={{ display: 'flex', gap: 16, padding: '14px 16px', background: 'var(--surface-2)', borderRadius: 10 }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1rem', color: 'var(--accent)', minWidth: 24 }}>0{i + 1}</div>
              <div style={{ fontSize: '0.875rem', lineHeight: 1.6, color: 'var(--text-primary)' }}>{r}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Behavioral stats */}
      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card-title" style={{ marginBottom: 16 }}>// Behavioral Analytics</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
          {[
            { label: 'Panic Sells', val: stats?.panic_sells || 0, warn: (stats?.panic_sells || 0) > 2 },
            { label: 'FOMO Buys', val: stats?.fomo_buys || 0, warn: (stats?.fomo_buys || 0) > 2 },
            { label: 'Leverage Used', val: stats?.leverage_instances || 0, warn: (stats?.leverage_instances || 0) > 3 },
            { label: 'Ethical Violations', val: stats?.ethical_violations || 0, warn: (stats?.ethical_violations || 0) > 0 },
            { label: 'Crash Held Ratio', val: stats?.crash_held_ratio || 'N/A', good: true },
            { label: 'Quarters Played', val: stats?.total_quarters || 0 },
          ].map(item => (
            <div key={item.label} style={{ background: 'var(--bg-2)', borderRadius: 10, padding: 16, textAlign: 'center' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.5rem', color: item.warn ? 'var(--red)' : item.good ? 'var(--green)' : 'var(--accent)', marginBottom: 4 }}>
                {item.val}
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>{item.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Tax efficiency */}
      {tax_efficiency && (
        <div className="card" style={{ marginBottom: 24 }}>
          <div className="card-title" style={{ marginBottom: 16 }}>// Tax Efficiency Report</div>
          <div style={{ display: 'flex', gap: 20, alignItems: 'center', marginBottom: 16 }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '3rem', fontWeight: 800, color: 'var(--purple)' }}>{tax_efficiency.grade}</div>
            <div>
              <div style={{ fontSize: '0.9rem', marginBottom: 4 }}>Effective Tax Rate: <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>{((tax_efficiency.effective_rate || 0) * 100).toFixed(1)}%</span></div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Score: {tax_efficiency.score}/100</div>
            </div>
          </div>
          {(tax_efficiency.insights || []).map((insight, i) => (
            <div key={i} className="alert alert-info">{insight}</div>
          ))}
        </div>
      )}

      <button className="btn btn-primary btn-lg w-full" onClick={onNewSim}>
        Start New Simulation →
      </button>
    </div>
  );
}
