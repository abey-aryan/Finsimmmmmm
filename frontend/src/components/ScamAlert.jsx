import React, { useState } from 'react';

export default function ScamAlert({ scamEvent, onRespond }) {
  const [chosen, setChosen]   = useState(null);
  const [revealed, setRevealed] = useState(false);
  const [showFlags, setShowFlags] = useState(false);

  if (!scamEvent) return null;

  const handleChoose = (choiceId) => {
    setChosen(choiceId);
    setRevealed(true);
    onRespond({ scam_id: scamEvent.id, choice_id: choiceId });
  };

  const choice = scamEvent.choices?.find(c => c.id === chosen);

  return (
    <div style={{
      background: 'rgba(10,14,20,0.92)',
      backdropFilter: 'blur(24px)',
      WebkitBackdropFilter: 'blur(24px)',
      border: revealed
        ? `1.5px solid ${choice?.is_scam ? 'rgba(255,77,109,0.45)' : 'rgba(34,217,138,0.45)'}`
        : '1.5px solid rgba(255,255,255,0.12)',
      borderRadius: 22,
      padding: '28px 28px 24px',
      position: 'relative',
      overflow: 'hidden',
      animation: 'fade-in 280ms ease',
    }}>
      {/* Top shimmer */}
      <div style={{ position:'absolute', top:0, left:'15%', right:'15%', height:1,
        background:'linear-gradient(90deg,transparent,rgba(255,255,255,0.10),transparent)',
        pointerEvents:'none' }} />

      {/* Header — neutral until revealed */}
      <div style={{ marginBottom: 18 }}>
        <div style={{
          fontFamily:"'Geist Mono',monospace", fontSize:'0.60rem', letterSpacing:'0.16em',
          textTransform:'uppercase', marginBottom: 8,
          color: revealed
            ? (choice?.is_scam ? 'rgba(255,77,109,0.80)' : 'rgba(34,217,138,0.80)')
            : 'rgba(255,255,255,0.35)',
        }}>
          {revealed
            ? (choice?.is_scam ? '⚠ Financial Loss' : '✓ Good Decision')
            : '◆ Decision Required'}
        </div>
        <div style={{ fontFamily:"'Cabinet Grotesk',sans-serif", fontSize:'1.12rem', fontWeight:800, color:'#eef2ff', lineHeight:1.3 }}>
          {scamEvent.title}
        </div>
      </div>

      <div style={{ fontSize:'0.84rem', color:'rgba(255,255,255,0.55)', lineHeight:1.7, marginBottom:20 }}>
        {scamEvent.description}
      </div>

      {/* CHOICES — shown before reveal */}
      {!revealed && (
        <>
          <div style={{ display:'flex', flexDirection:'column', gap:10, marginBottom:16 }}>
            {scamEvent.choices?.map(c => (
              <button key={c.id} onClick={() => handleChoose(c.id)} style={{
                padding:'13px 16px', borderRadius:12, textAlign:'left', cursor:'pointer',
                background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.09)',
                color:'#d0dff0', fontSize:'0.86rem', fontFamily:"'Cabinet Grotesk',sans-serif",
                transition:'all 160ms', lineHeight:1.4, backdropFilter:'blur(8px)',
              }}
              onMouseEnter={e=>{ e.currentTarget.style.background='rgba(255,255,255,0.10)'; e.currentTarget.style.borderColor='rgba(255,255,255,0.20)'; }}
              onMouseLeave={e=>{ e.currentTarget.style.background='rgba(255,255,255,0.05)'; e.currentTarget.style.borderColor='rgba(255,255,255,0.09)'; }}
              >{c.label}</button>
            ))}
          </div>

          {/* Red flags — toggleable, subtle */}
          <button onClick={() => setShowFlags(f=>!f)} style={{
            background:'none', border:'none', color:'rgba(255,255,255,0.28)',
            fontFamily:"'Geist Mono',monospace", fontSize:'0.63rem', letterSpacing:'0.08em',
            cursor:'pointer', padding:'6px 0', display:'flex', alignItems:'center', gap:6,
          }}>
            {showFlags ? '▲' : '▼'} {showFlags ? 'Hide' : 'See'} warning signs before deciding
          </button>

          {showFlags && (
            <div style={{ marginTop:10, display:'flex', flexDirection:'column', gap:6 }}>
              {scamEvent.red_flags?.map((flag, i) => (
                <div key={i} style={{
                  display:'flex', gap:10, fontSize:'0.76rem', color:'rgba(255,255,255,0.45)',
                  padding:'8px 12px', borderRadius:8, background:'rgba(255,255,255,0.03)',
                  border:'1px solid rgba(255,255,255,0.06)',
                }}>
                  <span style={{ color:'rgba(255,120,120,0.70)', flexShrink:0 }}>!</span>
                  <span>{flag}</span>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* OUTCOME — shown after choice */}
      {revealed && choice && (
        <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
          {/* Result banner */}
          <div style={{
            padding:'16px 18px', borderRadius:14,
            background: choice.is_scam ? 'rgba(255,77,109,0.09)' : 'rgba(34,217,138,0.09)',
            border: `1px solid ${choice.is_scam ? 'rgba(255,77,109,0.30)' : 'rgba(34,217,138,0.30)'}`,
          }}>
            <div style={{
              fontFamily:"'Cabinet Grotesk',sans-serif", fontSize:'1rem', fontWeight:800,
              color: choice.is_scam ? '#ff7a94' : '#4aeaa4', marginBottom:6,
            }}>
              {choice.is_scam
                ? `You lost $${Math.abs(choice.impact||0).toLocaleString()}`
                : 'You kept your money'}
            </div>
            <div style={{ fontSize:'0.82rem', color:'rgba(255,255,255,0.52)', lineHeight:1.6 }}>
              {choice.consequence}
            </div>
          </div>

          {/* Education — only shown after loss or if it was a scam */}
          {choice.is_scam && (
            <div style={{
              padding:'16px 18px', borderRadius:14,
              background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.08)',
            }}>
              <div style={{ fontFamily:"'Geist Mono',monospace", fontSize:'0.60rem', color:'rgba(94,179,255,0.70)',
                letterSpacing:'0.12em', textTransform:'uppercase', marginBottom:8 }}>
                How this works
              </div>
              <div style={{ fontSize:'0.78rem', color:'rgba(255,255,255,0.48)', lineHeight:1.7, marginBottom:10 }}>
                {scamEvent.how_it_works}
              </div>
              {scamEvent.real_world && (
                <div style={{ fontFamily:"'Geist Mono',monospace", fontSize:'0.63rem', color:'rgba(255,255,255,0.28)',
                  paddingTop:10, borderTop:'1px solid rgba(255,255,255,0.06)' }}>
                  Real world: {scamEvent.real_world}
                </div>
              )}
            </div>
          )}

          {/* If they avoided it, brief explanation */}
          {!choice.is_scam && scamEvent.how_it_works && (
            <div style={{
              padding:'12px 16px', borderRadius:12,
              background:'rgba(255,255,255,0.03)', border:'1px solid rgba(255,255,255,0.06)',
            }}>
              <div style={{ fontFamily:"'Geist Mono',monospace", fontSize:'0.60rem', color:'rgba(34,217,138,0.60)',
                letterSpacing:'0.12em', marginBottom:7 }}>THIS WAS A SCAM ATTEMPT</div>
              <div style={{ fontSize:'0.76rem', color:'rgba(255,255,255,0.42)', lineHeight:1.6 }}>
                {scamEvent.how_it_works}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
