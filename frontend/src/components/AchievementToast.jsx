import React, { useEffect, useState } from 'react';

export default function AchievementToast({ achievements, rankInfo }) {
  const [visible, setVisible] = useState([]);

  useEffect(() => {
    if (!achievements?.length) return;
    setVisible(achievements);
    const t = setTimeout(() => setVisible([]), 5000);
    return () => clearTimeout(t);
  }, [achievements]);

  if (!visible.length) return null;

  return (
    <div className="achievement-toast">
      {visible.map((ach, i) => (
        <div key={i} className="achievement-item" style={{ animationDelay: `${i * 150}ms` }}>
          <div className="achievement-icon">{ach.title?.split(' ')[0] || '🏆'}</div>
          <div className="achievement-text">
            <div className="achievement-title">{ach.title}</div>
            <div className="achievement-desc">{ach.desc}</div>
            <div className="achievement-xp">+{ach.xp} XP</div>
          </div>
        </div>
      ))}
      {rankInfo?.next_rank && visible.length > 0 && (
        <div style={{ background: 'var(--surface-2)', border: '1px solid var(--accent-dim)', borderRadius: 'var(--radius)', padding: '10px 14px' }}>
          <div className="rank-bar" style={{ background: 'transparent', border: 'none', padding: 0 }}>
            <span style={{ fontSize: '1.2rem' }}>{rankInfo.rank?.icon}</span>
            <div style={{ flex: 1 }}>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.78rem', fontWeight: 700, marginBottom: 4 }}>
                {rankInfo.rank?.name}
              </div>
              <div className="rank-progress-track">
                <div className="rank-progress-fill" style={{ width: `${rankInfo.progress_pct}%` }} />
              </div>
            </div>
            <div className="rank-xp">{rankInfo.xp_to_next} XP to {rankInfo.next_rank?.name}</div>
          </div>
        </div>
      )}
    </div>
  );
}
