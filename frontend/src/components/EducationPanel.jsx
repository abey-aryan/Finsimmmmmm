import React, { useState, useEffect } from 'react';

export default function EducationPanel({ newsFeed, mentorAdvice, quizData, portfolioMetrics, quarterResult, onQuizAnswer, quizAnswer: externalAnswer }) {
  const [tab, setTab] = useState('news');
  const [localAnswer, setLocalAnswer] = useState(null);
  const [quizRevealed, setQuizRevealed] = useState(false);
  // Use external lifted state if provided, otherwise local
  const quizAnswer = externalAnswer ?? localAnswer;
  const setQuizAnswer = (ans) => { setLocalAnswer(ans); if (onQuizAnswer) onQuizAnswer(ans); };
  // Reset when new quiz arrives (new quarter)
  useEffect(() => { setLocalAnswer(null); setQuizRevealed(false); }, [quizData?.q]);

  const fmt = n => (n ?? 0).toLocaleString(undefined, { maximumFractionDigits: 2 });
  const fmtPct = n => `${n >= 0 ? '+' : ''}${(n ?? 0).toFixed(2)}%`;

  const tabs = [
    { id: 'news', label: '📰 News' },
    { id: 'mentor', label: '🤖 Advisor' },
    { id: 'metrics', label: '📊 Analytics' },
    { id: 'quiz', label: '🎓 Quiz' },
    { id: 'explain', label: '💡 Explain' },
  ];

  return (
    <div className="card fade-in" style={{ minHeight: 400 }}>
      <div className="card-title">// Education & Analysis</div>
      <div className="asset-tabs" style={{ marginBottom: 16 }}>
        {tabs.map(t => <button key={t.id} className={`asset-tab ${tab === t.id ? 'active' : ''}`} onClick={() => setTab(t.id)}>{t.label}</button>)}
      </div>

      {/* ── News feed ── */}
      {tab === 'news' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
          {(newsFeed || []).map((item, i) => (
            <div key={i} className="news-item">
              {item.is_educational && <span className="badge badge-purple" style={{ marginBottom: 4, display: 'inline-block' }}>Learn</span>}
              <div className="news-headline">{item.headline}</div>
              {item.explanation && <div className="news-explanation">{item.explanation}</div>}
            </div>
          ))}
          {(!newsFeed || newsFeed.length === 0) && <div style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>Process a quarter to generate news.</div>}
        </div>
      )}

      {/* ── AI Mentor ── */}
      {tab === 'mentor' && mentorAdvice && (
        <div className="mentor-card fade-in">
          <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', marginBottom: 14 }}>
            <div style={{ fontSize: '2rem', flexShrink: 0 }}>🤖</div>
            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, marginBottom: 2 }}>
                AI Financial Advisor
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <span className={`badge ${mentorAdvice.priority === 'high' ? 'badge-red' : mentorAdvice.priority === 'medium' ? 'badge-gold' : 'badge-accent'}`}>
                  {mentorAdvice.priority?.toUpperCase()} PRIORITY
                </span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--accent)', textTransform: 'uppercase' }}>
                  Recommended: {mentorAdvice.action?.replace(/_/g, ' ')}
                </span>
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {(mentorAdvice.reasoning || []).map((r, i) => (
              <div key={i} style={{ display: 'flex', gap: 8, padding: '8px 12px', background: 'var(--surface-2)', borderRadius: 'var(--radius)', fontSize: '0.80rem', color: 'var(--text-primary)', lineHeight: 1.5, border: '1px solid var(--border)' }}>
                <span style={{ color: 'var(--accent)', flexShrink: 0 }}>→</span>
                <span>{r}</span>
              </div>
            ))}
          </div>
          {mentorAdvice.rebalancing?.length > 0 && (
            <div style={{ marginTop: 14 }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.62rem', color: 'var(--text-secondary)', marginBottom: 8 }}>REBALANCING SUGGESTIONS</div>
              {mentorAdvice.rebalancing.map((s, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 10px', background: 'var(--surface-2)', borderRadius: 'var(--radius-sm)', marginBottom: 4, fontSize: '0.76rem', border: '1px solid var(--border)' }}>
                  <span style={{ color: s.action === 'increase' ? 'var(--green)' : 'var(--red)', textTransform: 'uppercase', fontWeight: 600, marginRight: 8 }}>{s.action}</span>
                  <span style={{ color: 'var(--text-primary)', flex: 1 }}>{s.asset}</span>
                  <span style={{ color: 'var(--text-secondary)' }}>{s.current_pct}% → {s.target_pct}%</span>
                </div>
              ))}
            </div>
          )}
          {mentorAdvice.tax_opportunities?.length > 0 && (
            <div style={{ marginTop: 12, padding: '10px 14px', background: 'var(--surface-2)', borderRadius: 'var(--radius)', border: '1px solid var(--border)' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.62rem', color: 'var(--gold)', marginBottom: 4 }}>TAX OPPORTUNITY</div>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-primary)' }}>
                {mentorAdvice.tax_opportunities[0]?.explanation}
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--green)', marginTop: 6 }}>
                Estimated tax saved: ~${fmt(mentorAdvice.tax_opportunities[0]?.estimated_tax_saved)}
              </div>
            </div>
          )}
        </div>
      )}
      {tab === 'mentor' && !mentorAdvice && <div style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>Process a quarter to get advisor recommendations.</div>}

      {/* ── Analytics ── */}
      {tab === 'metrics' && portfolioMetrics && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="grid-2" style={{ gap: 10 }}>
            {[
              { label: 'Sharpe Ratio', val: portfolioMetrics.sharpe?.toFixed(3), tip: 'Return per unit of risk. Above 1.0 is excellent. Warren Buffett averages ~0.76.', color: portfolioMetrics.sharpe > 1 ? 'green' : portfolioMetrics.sharpe > 0 ? 'accent' : 'red' },
              { label: 'Max Drawdown', val: `${portfolioMetrics.max_drawdown?.toFixed(1)}%`, tip: 'Largest peak-to-trough loss. Lower is better for risk management.', color: portfolioMetrics.max_drawdown < 10 ? 'green' : portfolioMetrics.max_drawdown < 25 ? 'gold' : 'red' },
              { label: 'Volatility (Ann.)', val: `${portfolioMetrics.volatility?.toFixed(1)}%`, tip: 'Annualized standard deviation of quarterly returns. S&P 500 averages ~15%.', color: 'accent' },
              { label: 'Alpha vs S&P', val: `${portfolioMetrics.benchmark_alpha >= 0 ? '+' : ''}${portfolioMetrics.benchmark_alpha?.toFixed(2)}%`, tip: 'Your excess return vs S&P 500 benchmark. Positive means outperforming.', color: portfolioMetrics.benchmark_alpha > 0 ? 'green' : 'red' },
              { label: 'Avg Q Return', val: `${portfolioMetrics.avg_quarterly_return >= 0 ? '+' : ''}${portfolioMetrics.avg_quarterly_return?.toFixed(2)}%`, tip: 'Average quarterly portfolio return.', color: portfolioMetrics.avg_quarterly_return > 0 ? 'green' : 'red' },
              { label: 'Total Return', val: `${portfolioMetrics.total_return_pct >= 0 ? '+' : ''}${portfolioMetrics.total_return_pct?.toFixed(1)}%`, tip: 'Overall portfolio return since start.', color: portfolioMetrics.total_return_pct > 0 ? 'green' : 'red' },
            ].map(m => (
              <div key={m.label} className="stat-tile" data-tooltip={m.tip} style={{ cursor: 'help' }}>
                <div className="stat-label">{m.label}</div>
                <div className={`stat-value ${m.color}`}>{m.val ?? '—'}</div>
              </div>
            ))}
          </div>
        </div>
      )}
      {tab === 'metrics' && !portfolioMetrics && <div style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>Analytics appear after the first quarter.</div>}

      {/* ── Quiz ── */}
      {tab === 'quiz' && quizData && (
        <div className="quiz-card fade-in">
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.62rem', color: 'var(--purple)', marginBottom: 10, letterSpacing: '0.1em' }}>
            🎓 FINANCIAL LITERACY QUIZ
          </div>
          <div style={{ fontWeight: 600, fontSize: '0.88rem', lineHeight: 1.5, marginBottom: 14 }}>{quizData.q}</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {quizData.options?.map((opt, i) => (
              <button key={i} onClick={() => { if (!quizRevealed) { setQuizAnswer(i); setQuizRevealed(true); } }}
                className={`quiz-option ${quizRevealed ? (i === quizData.answer ? 'correct' : i === quizAnswer ? 'wrong' : '') : ''}`}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', marginRight: 8, color: 'var(--text-muted)' }}>{String.fromCharCode(65 + i)}.</span>
                {opt}
              </button>
            ))}
          </div>
          {quizRevealed && (
            <div style={{ marginTop: 12, padding: '10px 14px', background: 'var(--surface-2)', borderRadius: 'var(--radius)', fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              <span style={{ color: quizAnswer === quizData.answer ? 'var(--green)' : 'var(--red)', fontWeight: 700, marginRight: 6 }}>
                {quizAnswer === quizData.answer ? '✓ Correct!' : '✗ Not quite —'}
              </span>
              {quizData.explanation}
            </div>
          )}
        </div>
      )}
      {tab === 'quiz' && !quizData && (
        <div style={{ textAlign: 'center', padding: 24 }}>
          <div style={{ fontSize: '2rem', marginBottom: 8 }}>🎓</div>
          <div style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>A quiz question will appear at the start of some quarters.</div>
        </div>
      )}

      {/* ── Explain what happened ── */}
      {tab === 'explain' && quarterResult && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ background: 'var(--surface-2)', borderRadius: 'var(--radius)', padding: 14 }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.62rem', color: 'var(--text-muted)', marginBottom: 8 }}>WHAT DROVE YOUR P&L THIS QUARTER</div>
            {[
              { label: 'Salary', val: quarterResult.salary_received, show: true },
              { label: 'Tax paid', val: -quarterResult.tax_paid, show: true },
              { label: 'Market P&L', val: quarterResult.quarterly_pnl - quarterResult.salary_received + quarterResult.tax_paid, show: true },
              { label: 'Life events', val: (quarterResult.life_events || []).reduce((s, e) => s + (e.financial_impact || 0), 0), show: true },
            ].filter(i => i.show && i.val !== 0).map(item => (
              <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', borderBottom: '1px solid var(--border)', fontFamily: 'var(--font-mono)', fontSize: '0.75rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>{item.label}</span>
                <span style={{ color: item.val >= 0 ? 'var(--green)' : 'var(--red)', fontWeight: 600 }}>
                  {item.val >= 0 ? '+' : ''}${Math.round(item.val).toLocaleString()}
                </span>
              </div>
            ))}
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0 0', fontFamily: 'var(--font-mono)', fontSize: '0.82rem', fontWeight: 700 }}>
              <span style={{ color: 'var(--text-primary)' }}>Net quarter P&L</span>
              <span style={{ color: quarterResult.quarterly_pnl >= 0 ? 'var(--green)' : 'var(--red)' }}>
                {quarterResult.quarterly_pnl >= 0 ? '+' : ''}${Math.round(quarterResult.quarterly_pnl).toLocaleString()}
              </span>
            </div>
          </div>
          <div style={{ background: 'var(--accent-dim)', borderRadius: 'var(--radius)', padding: 14, border: '1px solid var(--accent-dim)' }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.62rem', color: 'var(--accent)', marginBottom: 8 }}>MARKET CONTEXT</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              Market was <strong style={{ color: 'var(--text-primary)' }}>{quarterResult.market_conditions?.sentiment}</strong>
              {' '}with inflation at <strong style={{ color: 'var(--gold)' }}>{((quarterResult.market_conditions?.inflation_rate || 0) * 100).toFixed(1)}%</strong>
              {' '}and interest rates at <strong style={{ color: 'var(--accent)' }}>{((quarterResult.market_conditions?.interest_rate || 0) * 100).toFixed(1)}%</strong>.
              {' '}
              {quarterResult.market_conditions?.inflation_rate > 0.06 ? 'High inflation eroded cash holdings this quarter. Consider assets that outpace inflation: equities, real estate, commodities.' : ''}
              {quarterResult.market_conditions?.sentiment === 'crash' ? ' In a crash, holding through the panic gives the best long-run outcomes. Every crash in history has fully recovered.' : ''}
              {quarterResult.market_conditions?.sentiment === 'boom' ? ' Euphoric markets carry hidden risk. This is when professional investors reduce risk exposure, not increase it.' : ''}
            </div>
          </div>
        </div>
      )}
      {tab === 'explain' && !quarterResult && <div style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>Process your first quarter to see an explanation.</div>}
    </div>
  );
}
