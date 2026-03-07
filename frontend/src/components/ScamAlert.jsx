import React, { useState } from 'react';

export default function ScamAlert({ scamEvent, onRespond }) {
  const [chosen, setChosen] = useState(null);
  const [revealed, setRevealed] = useState(false);

  if (!scamEvent) return null;

  const handleChoose = (choiceId) => {
    setChosen(choiceId);
    setRevealed(true);
    onRespond({ scam_id: scamEvent.id, choice_id: choiceId });
  };

  const choice = scamEvent.choices?.find(c => c.id === chosen);

  return (
    <div className="scam-alert fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
        <div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.62rem', color: 'var(--red)', letterSpacing: '0.15em', textTransform: 'uppercase', marginBottom: 4 }}>
            ⚠️ Financial Threat Detected
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)' }}>
            {scamEvent.title}
          </div>
        </div>
        <span className="badge badge-red">{scamEvent.category?.replace(/_/g, ' ')}</span>
      </div>

      <div style={{ color: 'var(--text-secondary)', fontSize: '0.82rem', lineHeight: 1.6, marginBottom: 14 }}>
        {scamEvent.description}
      </div>

      {!revealed && (
        <>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12 }}>
            {scamEvent.choices?.map(c => (
              <button key={c.id} onClick={() => handleChoose(c.id)} style={{
                padding: '10px 14px', borderRadius: 'var(--radius)', border: '1px solid var(--border)',
                background: 'var(--surface-2)', cursor: 'pointer', textAlign: 'left', transition: 'all var(--transition)',
                color: 'var(--text-primary)', fontSize: '0.82rem',
              }}
              onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--accent)'}
              onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
              >
                {c.label}
              </button>
            ))}
          </div>

          <details style={{ marginTop: 8 }}>
            <summary style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--text-muted)', cursor: 'pointer', letterSpacing: '0.08em' }}>
              🚩 View red flags before deciding
            </summary>
            <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 4 }}>
              {scamEvent.red_flags?.map((flag, i) => (
                <div key={i} style={{ display: 'flex', gap: 8, fontSize: '0.75rem', color: 'var(--text-secondary)', padding: '4px 0', borderBottom: '1px solid var(--border)' }}>
                  <span style={{ color: 'var(--red)', flexShrink: 0 }}>🚩</span>
                  <span>{flag}</span>
                </div>
              ))}
            </div>
          </details>
        </>
      )}

      {revealed && choice && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{
            padding: '12px 16px', borderRadius: 'var(--radius)',
            background: choice.is_scam ? 'var(--red-dim)' : 'var(--green-dim)',
            border: `1px solid ${choice.is_scam ? 'var(--red)' : 'var(--green)'}`,
          }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', fontWeight: 700, color: choice.is_scam ? 'var(--red)' : 'var(--green)', marginBottom: 4 }}>
              {choice.is_scam ? '💸 You fell for it' : '🛡️ Good call — you avoided it'}
            </div>
            <div style={{ fontSize: '0.80rem', color: 'var(--text-secondary)' }}>{choice.consequence}</div>
            {choice.impact < 0 && (
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.85rem', color: 'var(--red)', fontWeight: 700, marginTop: 6 }}>
                Lost: ${Math.abs(choice.impact).toLocaleString()}
              </div>
            )}
          </div>

          <div style={{ padding: '12px 16px', borderRadius: 'var(--radius)', background: 'var(--surface-2)', border: '1px solid var(--border)' }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.62rem', color: 'var(--accent)', marginBottom: 6, letterSpacing: '0.1em' }}>HOW THIS SCAM WORKS</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 8 }}>{scamEvent.how_it_works}</div>
            {scamEvent.real_world && (
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--text-muted)', paddingTop: 8, borderTop: '1px solid var(--border)' }}>
                📰 Real world: {scamEvent.real_world}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
