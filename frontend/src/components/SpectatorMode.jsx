import React, { useState, useEffect } from 'react';
import { apiCall, useAuth } from '../App';

const SMETA = {
  crash:'#ff4d6d', bear:'#fb923c', neutral:'rgba(255,255,255,0.35)',
  bull:'#22d98a', boom:'#ffcc44',
};
const fmt = n => (n??0).toLocaleString(undefined,{maximumFractionDigits:0});

export default function SpectatorMode({ onExit }) {
  const { user } = useAuth();
  const [sims, setSims]       = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter]   = useState('all'); // 'all' | 'others' | 'mine'

  const load = () =>
    apiCall('/simulation/public')
      .then(d => { setSims(d.simulations||[]); setLoading(false); })
      .catch(() => setLoading(false));

  useEffect(() => {
    load();
    const id = setInterval(load, 10000);
    return () => clearInterval(id);
  }, []);

  // Filtering:
  // 'mine'   = only current user's sims
  // 'others' = everyone else's
  // 'all'    = everyone
  const visible = sims.filter(s => {
    if (filter === 'mine')   return s.username === user?.name;
    if (filter === 'others') return s.username !== user?.name;
    return true;
  });

  return (
    <div style={{minHeight:'100vh',background:'var(--bg-0)'}}>
      {/* Banner */}
      <div style={{
        background:'rgba(192,132,252,0.07)', backdropFilter:'blur(20px)',
        borderBottom:'1px solid rgba(192,132,252,0.12)',
        padding:'10px 24px', display:'flex', alignItems:'center', gap:12,
        fontFamily:"'Geist Mono',monospace", fontSize:'0.72rem', color:'rgba(192,132,252,0.80)',
      }}>
        <div style={{width:7,height:7,background:'#ff4d6d',borderRadius:'50%',animation:'live-pulse 1.6s ease-in-out infinite',flexShrink:0}}/>
        <span>SPECTATOR MODE</span>
        <span style={{color:'rgba(255,255,255,0.22)',marginLeft:4}}>{sims.filter(s=>s.is_active).length} active simulations</span>
        <div style={{flex:1}}/>
        <button onClick={onExit} style={{
          background:'rgba(255,255,255,0.06)', border:'1px solid rgba(255,255,255,0.10)',
          borderRadius:8, padding:'4px 12px', cursor:'pointer',
          color:'rgba(255,255,255,0.45)', fontFamily:"'Geist Mono',monospace", fontSize:'0.68rem',
        }}>← Exit</button>
      </div>

      <div style={{maxWidth:1100,margin:'0 auto',padding:'32px 24px'}}>
        {/* Header + filter */}
        <div style={{display:'flex',alignItems:'flex-end',justifyContent:'space-between',marginBottom:28,flexWrap:'wrap',gap:16}}>
          <div>
            <div style={{fontFamily:"'Cabinet Grotesk',sans-serif",fontSize:'1.9rem',fontWeight:900,color:'#eef2ff',marginBottom:4}}>
              Live Simulations
            </div>
            <div style={{fontSize:'0.84rem',color:'rgba(255,255,255,0.38)'}}>
              Watch real investor decisions play out in real time.
            </div>
          </div>
          {/* Filter pills */}
          <div style={{display:'flex',gap:6,background:'rgba(255,255,255,0.04)',padding:4,borderRadius:10,border:'1px solid rgba(255,255,255,0.07)'}}>
            {[['all','All'],['mine','Mine'],['others','Others']].map(([v,l])=>(
              <button key={v} onClick={()=>setFilter(v)} style={{
                padding:'5px 14px', borderRadius:7, border:'none', cursor:'pointer',
                fontFamily:"'Geist Mono',monospace", fontSize:'0.65rem', letterSpacing:'0.06em',
                background: filter===v ? 'rgba(255,255,255,0.10)' : 'transparent',
                color: filter===v ? '#eef2ff' : 'rgba(255,255,255,0.32)',
                transition:'all 160ms',
              }}>{l}</button>
            ))}
          </div>
        </div>

        {loading && (
          <div style={{color:'rgba(255,255,255,0.28)',fontFamily:"'Geist Mono',monospace",fontSize:'0.76rem'}}>
            Loading simulations...
          </div>
        )}

        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(300px,1fr))',gap:16}}>
          {visible.map(sim => {
            const isMe = sim.username === user?.name;
            const returnPos = sim.total_return >= 0;
            return (
              <div key={sim.id} className="card glass-shimmer" style={{cursor:'default',position:'relative'}}>
                {/* Mine badge */}
                {isMe && (
                  <div style={{
                    position:'absolute', top:14, right:14,
                    background:'rgba(94,179,255,0.15)', border:'1px solid rgba(94,179,255,0.30)',
                    borderRadius:20, padding:'2px 8px',
                    fontFamily:"'Geist Mono',monospace", fontSize:'0.58rem', color:'#7dc9ff',
                  }}>YOU</div>
                )}

                <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:14}}>
                  <div>
                    <div style={{fontFamily:"'Cabinet Grotesk',sans-serif",fontWeight:700,fontSize:'0.95rem',color:'#eef2ff',marginBottom:3}}>
                      {sim.username}
                    </div>
                    <div style={{fontFamily:"'Geist Mono',monospace",fontSize:'0.62rem',color:'rgba(255,255,255,0.30)'}}>
                      {sim.life_mode?.replace(/_/g,' ')} · Q{sim.current_quarter}
                    </div>
                  </div>
                  <div style={{display:'flex',gap:6,alignItems:'center'}}>
                    {sim.is_active && (
                      <span style={{
                        background:'rgba(34,217,138,0.12)', border:'1px solid rgba(34,217,138,0.30)',
                        borderRadius:20, padding:'2px 7px',
                        fontFamily:"'Geist Mono',monospace", fontSize:'0.58rem', color:'#22d98a',
                      }}>LIVE</span>
                    )}
                    {sim.sentiment && (
                      <span style={{fontFamily:"'Geist Mono',monospace",fontSize:'0.60rem',color:SMETA[sim.sentiment]||'rgba(255,255,255,0.35)'}}>
                        {sim.sentiment.toUpperCase()}
                      </span>
                    )}
                  </div>
                </div>

                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}>
                  <div style={{background:'rgba(255,255,255,0.04)',border:'1px solid rgba(255,255,255,0.07)',borderRadius:10,padding:'12px 14px'}}>
                    <div style={{fontFamily:"'Geist Mono',monospace",fontSize:'0.58rem',color:'rgba(255,255,255,0.28)',letterSpacing:'0.10em',textTransform:'uppercase',marginBottom:5}}>Net Worth</div>
                    <div style={{fontFamily:"'Geist Mono',monospace",fontSize:'1rem',fontWeight:600,color:sim.net_worth>0?'#22d98a':'#ff4d6d'}}>${fmt(sim.net_worth)}</div>
                  </div>
                  <div style={{background:'rgba(255,255,255,0.04)',border:'1px solid rgba(255,255,255,0.07)',borderRadius:10,padding:'12px 14px'}}>
                    <div style={{fontFamily:"'Geist Mono',monospace",fontSize:'0.58rem',color:'rgba(255,255,255,0.28)',letterSpacing:'0.10em',textTransform:'uppercase',marginBottom:5}}>Return</div>
                    <div style={{fontFamily:"'Geist Mono',monospace",fontSize:'1rem',fontWeight:600,color:returnPos?'#22d98a':'#ff4d6d'}}>
                      {returnPos?'+':''}{sim.total_return?.toFixed(1)}%
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          {visible.length === 0 && !loading && (
            <div style={{
              gridColumn:'1/-1', textAlign:'center', padding:'64px 24px',
              color:'rgba(255,255,255,0.20)', fontFamily:"'Geist Mono',monospace", fontSize:'0.78rem',
            }}>
              {filter === 'mine'
                ? "You don't have any active simulations."
                : filter === 'others'
                ? 'No other players are active right now.'
                : 'No active simulations right now. Start your own!'}
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes live-pulse {
          0%,100% { opacity:1; box-shadow:0 0 0 0 rgba(255,77,109,0.6); }
          50% { opacity:0.7; box-shadow:0 0 0 6px rgba(255,77,109,0); }
        }
      `}</style>
    </div>
  );
}
