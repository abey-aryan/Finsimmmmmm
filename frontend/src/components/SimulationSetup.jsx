import React, { useState, useEffect } from 'react';
import { apiCall, useAuth } from '../App';

const CRISIS_ICONS = {
  normal: '🌐', financial_crisis: '💥', hyperinflation: '💸',
  tech_boom: '🤖', war_economy: '⚔️',
  pandemic: '🦠', stagflation: '📉', crypto_winter: '❄️', green_transition: '🌿',
};
const CRISIS_DIFF = {
  normal:{l:'Beginner',c:'var(--green)'}, tech_boom:{l:'Easy',c:'var(--green)'},
  green_transition:{l:'Medium',c:'var(--accent)'}, hyperinflation:{l:'Medium',c:'var(--accent)'},
  stagflation:{l:'Hard',c:'var(--gold)'}, crypto_winter:{l:'Hard',c:'var(--gold)'},
  war_economy:{l:'Very Hard',c:'var(--red)'}, financial_crisis:{l:'Very Hard',c:'var(--red)'},
  pandemic:{l:'Extreme',c:'#ff4d6d'},
};
const MODE_DIFF = {
  conservative_investor:{l:'Easy',c:'var(--green)'}, corporate_employee:{l:'Beginner',c:'var(--green)'},
  retiree:{l:'Beginner',c:'var(--green)'}, inheritor:{l:'Easy',c:'var(--green)'},
  gig_worker:{l:'Medium',c:'var(--accent)'}, small_business_owner:{l:'Medium',c:'var(--accent)'},
  immigrant_worker:{l:'Medium',c:'var(--accent)'}, recent_graduate:{l:'Hard',c:'var(--gold)'},
  startup_founder:{l:'Hard',c:'var(--gold)'}, single_parent:{l:'Hard',c:'var(--gold)'},
  aggressive_trader:{l:'Very Hard',c:'var(--red)'}, debt_heavy:{l:'Extreme',c:'#ff4d6d'},
  crypto_native:{l:'Extreme',c:'#ff4d6d'},
};
const QS = [
  {v:8,l:'8Q — 2 Years',s:'Quick run'},{v:12,l:'12Q — 3 Years',s:'Standard'},
  {v:16,l:'16Q — 4 Years',s:'Extended'},{v:20,l:'20Q — 5 Years',s:'Full campaign'},
  {v:0,l:'Unlimited',s:'No limit'},
];
const fmt=n=>n>=0?`$${Math.abs(n).toLocaleString()}`:`-$${Math.abs(n).toLocaleString()}`;
const fmtR=(b,v)=>v>0?`${fmt(b-v)} – ${fmt(b+v)}`:fmt(b);

export default function SimulationSetup({onStart,onViewHistory,onSpectate,onHowToPlay}){
  const {user,logout,theme,toggleTheme}=useAuth();
  const [lifeModes,setLifeModes]=useState({});
  const [crisisPacks,setCrisisPacks]=useState({});
  const [mode,setMode]=useState('corporate_employee');
  const [crisis,setCrisis]=useState('normal');
  const [maxQ,setMaxQ]=useState(20);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState('');
  const [tab,setTab]=useState('all');

  useEffect(()=>{
    Promise.all([apiCall('/simulation/life-modes'),apiCall('/simulation/crisis-packs')])
      .then(([m,p])=>{setLifeModes(m);setCrisisPacks(p);});
  },[]);

  const handleStart=async()=>{
    setLoading(true);setError('');
    try{
      const d=await apiCall('/simulation/start',{method:'POST',
        body:JSON.stringify({life_mode:mode,crisis_pack:crisis,max_quarters:maxQ})});
      onStart(d.simulation_id,d.session_key,d.initial_state);
    }catch(e){setError(e.detail||e.message||'Failed');setLoading(false);}
  };

  const sel=lifeModes[mode]||{};
  const cr=crisisPacks[crisis]||{};
  const md=MODE_DIFF[mode]||{l:'Medium',c:'var(--accent)'};
  const cd=CRISIS_DIFF[crisis]||{l:'Medium',c:'var(--accent)'};

  const filteredModes=Object.entries(lifeModes).filter(([k])=>{
    if(tab==='all')return true;
    const d=MODE_DIFF[k]?.l||'Medium';
    if(tab==='easy')return['Beginner','Easy'].includes(d);
    if(tab==='medium')return['Medium'].includes(d);
    if(tab==='hard')return['Hard','Very Hard','Extreme'].includes(d);
    return true;
  });

  const pill=(active,col='var(--accent)')=>({
    background:active?`rgba(128,128,255,0.15)`:'var(--surface)',
    border:`1px solid ${active?col:'var(--border)'}`,borderRadius:8,padding:'5px 13px',
    cursor:'pointer',fontFamily:'var(--font-mono)',fontSize:'0.63rem',
    color:active?col:'var(--text-muted)',transition:'all 160ms',
  });

  return (
    <div style={{minHeight:'100vh',background:'var(--bg-0)'}}>
      {/* Nav */}
      <div style={{position:'sticky',top:0,zIndex:50,background:'var(--surface,0.92)',backdropFilter:'blur(20px)',borderBottom:'1px solid var(--border)',padding:'0 24px',display:'flex',alignItems:'center',gap:10,height:52}}>
        <span style={{fontFamily:'var(--font-display)',fontWeight:900,fontSize:'0.85rem',letterSpacing:'0.18em',color:'var(--accent)',marginRight:'auto'}}>BANDERSNATCH</span>
        <span style={{fontSize:'0.78rem',color:'var(--text-secondary)',fontFamily:'var(--font-mono)'}}>{user?.name}</span>
        <button onClick={toggleTheme} className="theme-toggle"><div className="theme-toggle-thumb">{theme==='dark'?'🌙':'☀️'}</div></button>
        {onSpectate&&<button onClick={onSpectate} style={pill(false,'var(--purple)')}>👁 Spectate</button>}
        <button onClick={onViewHistory} style={pill(false,'var(--accent)')}>📊 History</button>
        {onHowToPlay&&<button onClick={onHowToPlay} style={pill(false,'var(--green)')}>🎓 How to Play</button>}
        <button onClick={logout} style={pill(false,'var(--text-muted)')}>Sign out</button>
      </div>

      <div style={{maxWidth:1200,margin:'0 auto',padding:'36px 24px 80px'}}>
        <div style={{marginBottom:32}}>
          <h1 style={{fontFamily:'var(--font-display)',fontSize:'clamp(1.8rem,4vw,2.6rem)',fontWeight:900,margin:'0 0 8px'}}>Configure Your Simulation</h1>
          <p style={{color:'var(--text-secondary)',margin:0}}>Starting values vary each run — cash, salary, and debt shift within ranges. No two games are identical.</p>
        </div>

        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:32,alignItems:'start'}}>
          {/* LEFT */}
          <div>
            <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:12}}>
              <span style={{fontFamily:'var(--font-mono)',fontSize:'0.63rem',color:'var(--text-muted)',letterSpacing:'0.12em',textTransform:'uppercase'}}>// Life Mode</span>
              <div style={{display:'flex',gap:4}}>
                {[['all','All'],['easy','Easy'],['medium','Med'],['hard','Hard']].map(([v,l])=>(
                  <button key={v} onClick={()=>setTab(v)} style={pill(tab===v)}>{l}</button>
                ))}
              </div>
            </div>
            <div style={{display:'flex',flexDirection:'column',gap:8,maxHeight:520,overflowY:'auto',paddingRight:2}}>
              {filteredModes.map(([key,cfg])=>{
                const diff=MODE_DIFF[key]||{l:'Medium',c:'var(--accent)'};
                const active=mode===key;
                return(
                  <button key={key} onClick={()=>setMode(key)} style={{
                    background:active?`rgba(59,158,255,0.08)`:'var(--surface)',
                    border:`1px solid ${active?'var(--accent)':'var(--border)'}`,
                    borderRadius:12,padding:'14px 16px',display:'flex',alignItems:'flex-start',
                    gap:12,cursor:'pointer',textAlign:'left',transition:'all 160ms',
                  }}>
                    <span style={{fontSize:'1.4rem',lineHeight:1,flexShrink:0}}>{cfg.icon||'📊'}</span>
                    <div style={{flex:1,minWidth:0}}>
                      <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:3,flexWrap:'wrap'}}>
                        <span style={{fontFamily:'var(--font-display)',fontWeight:700,fontSize:'0.88rem',color:active?'var(--accent)':'var(--text-primary)'}}>
                          {key.replace(/_/g,' ').replace(/\b\w/g,c=>c.toUpperCase())}
                        </span>
                        <span style={{fontFamily:'var(--font-mono)',fontSize:'0.56rem',color:diff.c,background:`rgba(128,128,255,0.12)`,padding:'1px 7px',borderRadius:10,border:`1px solid rgba(128,128,255,0.20)`}}>
                          {diff.l}
                        </span>
                      </div>
                      <div style={{fontSize:'0.76rem',color:'var(--text-secondary)',marginBottom:7,lineHeight:1.5}}>{cfg.description}</div>
                      <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
                        {[
                          {label:'Cash',val:fmtR(cfg.cash||0,cfg.cash_variance||0),col:'var(--accent)'},
                          {label:'Salary/yr',val:fmtR(cfg.salary||0,cfg.salary_variance||0),col:'var(--green)'},
                          {label:'Debt',val:fmtR(cfg.debt||0,cfg.debt_variance||0),col:(cfg.debt||0)>0?'var(--red)':'var(--text-muted)'},
                        ].map(s=>(
                          <span key={s.label} style={{fontFamily:'var(--font-mono)',fontSize:'0.60rem',color:'var(--text-muted)'}}>
                            {s.label}: <span style={{color:s.col}}>{s.val}</span>
                          </span>
                        ))}
                        {(cfg.ongoing_expense_per_quarter||0)>0&&<span style={{fontFamily:'var(--font-mono)',fontSize:'0.58rem',color:'var(--red)',background:'var(--red-dim)',padding:'1px 6px',borderRadius:6}}>−${cfg.ongoing_expense_per_quarter?.toLocaleString()}/qtr</span>}
                        {(cfg.remittance_per_quarter||0)>0&&<span style={{fontFamily:'var(--font-mono)',fontSize:'0.58rem',color:'var(--gold)',background:'var(--gold-dim)',padding:'1px 6px',borderRadius:6}}>remittance ${cfg.remittance_per_quarter?.toLocaleString()}/qtr</span>}
                        {cfg.initial_crypto&&Object.keys(cfg.initial_crypto).length>0&&<span style={{fontFamily:'var(--font-mono)',fontSize:'0.58rem',color:'#fb923c',background:'rgba(251,146,60,0.1)',padding:'1px 6px',borderRadius:6}}>{Object.entries(cfg.initial_crypto).map(([c,a])=>`${a} ${c}`).join(' + ')} start</span>}
                      </div>
                    </div>
                    {active&&<span style={{color:'var(--accent)',flexShrink:0}}>✓</span>}
                  </button>
                );
              })}
            </div>
          </div>

          {/* RIGHT */}
          <div style={{display:'flex',flexDirection:'column',gap:22}}>
            {/* Crisis */}
            <div>
              <div style={{fontFamily:'var(--font-mono)',fontSize:'0.63rem',color:'var(--text-muted)',letterSpacing:'0.12em',textTransform:'uppercase',marginBottom:10}}>// Economic Environment</div>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8}}>
                {Object.entries(crisisPacks).map(([key,cfg])=>{
                  const diff=CRISIS_DIFF[key]||{l:'Medium',c:'var(--accent)'};
                  const active=crisis===key;
                  return(
                    <button key={key} onClick={()=>setCrisis(key)} style={{
                      background:active?`rgba(245,158,11,0.08)`:'var(--surface)',
                      border:`1px solid ${active?'var(--gold)':'var(--border)'}`,
                      borderRadius:10,padding:'11px 13px',display:'flex',flexDirection:'column',
                      gap:5,cursor:'pointer',textAlign:'left',transition:'all 160ms',
                    }}>
                      <div style={{display:'flex',alignItems:'center',gap:7}}>
                        <span style={{fontSize:'1.1rem'}}>{CRISIS_ICONS[key]||'🌐'}</span>
                        <span style={{fontFamily:'var(--font-display)',fontWeight:700,fontSize:'0.80rem',color:active?'var(--gold)':'var(--text-primary)',flex:1}}>
                          {key.replace(/_/g,' ').replace(/\b\w/g,c=>c.toUpperCase())}
                        </span>
                        {active&&<span style={{color:'var(--gold)',fontSize:'0.9rem'}}>✓</span>}
                      </div>
                      <span style={{fontFamily:'var(--font-mono)',fontSize:'0.56rem',color:diff.c,background:`rgba(128,128,255,0.10)`,padding:'1px 6px',borderRadius:8,alignSelf:'flex-start',border:`1px solid rgba(128,128,255,0.18)`}}>{diff.l}</span>
                      <span style={{fontSize:'0.70rem',color:'var(--text-muted)',lineHeight:1.4}}>{cfg.description}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quarter length */}
            <div>
              <div style={{fontFamily:'var(--font-mono)',fontSize:'0.63rem',color:'var(--text-muted)',letterSpacing:'0.12em',textTransform:'uppercase',marginBottom:10}}>// Simulation Length</div>
              <div style={{display:'flex',gap:7,flexWrap:'wrap'}}>
                {QS.map(opt=>{
                  const active=maxQ===opt.v;
                  return(
                    <button key={opt.v} onClick={()=>setMaxQ(opt.v)} style={{
                      background:active?`rgba(167,139,250,0.12)`:'var(--surface)',
                      border:`1px solid ${active?'var(--purple)':'var(--border)'}`,
                      borderRadius:10,padding:'9px 13px',cursor:'pointer',textAlign:'center',
                      transition:'all 160ms',flex:'1 0 auto',
                    }}>
                      <div style={{fontFamily:'var(--font-mono)',fontSize:'0.68rem',fontWeight:600,color:active?'var(--purple)':'var(--text-primary)',marginBottom:2}}>{opt.l}</div>
                      <div style={{fontFamily:'var(--font-mono)',fontSize:'0.56rem',color:'var(--text-muted)'}}>{opt.s}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Preview */}
            <div className="card" style={{borderColor:'var(--border-bright)'}}>
              <div style={{fontFamily:'var(--font-mono)',fontSize:'0.63rem',color:'var(--text-muted)',letterSpacing:'0.12em',textTransform:'uppercase',marginBottom:12}}>// Preview</div>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:9,marginBottom:12}}>
                {[
                  {label:'Cash',val:fmtR(sel.cash||0,sel.cash_variance||0),col:'var(--accent)'},
                  {label:'Salary/yr',val:fmtR(sel.salary||0,sel.salary_variance||0),col:'var(--green)'},
                  {label:'Debt',val:fmtR(sel.debt||0,sel.debt_variance||0),col:(sel.debt||0)>0?'var(--red)':'var(--text-muted)'},
                  {label:'Gold oz',val:fmtR(sel.initial_gold_oz||0,0),col:'var(--gold)'},
                ].map(s=>(
                  <div key={s.label} style={{background:'var(--bg-2)',borderRadius:8,padding:'9px 11px'}}>
                    <div style={{fontFamily:'var(--font-mono)',fontSize:'0.58rem',color:'var(--text-muted)',marginBottom:3,textTransform:'uppercase',letterSpacing:'0.10em'}}>{s.label}</div>
                    <div style={{fontFamily:'var(--font-mono)',fontSize:'0.84rem',color:s.col}}>{s.val}</div>
                  </div>
                ))}
              </div>

              <div style={{display:'flex',gap:7,marginBottom:12,flexWrap:'wrap',alignItems:'center'}}>
                <span style={{fontFamily:'var(--font-mono)',fontSize:'0.60rem',color:'var(--text-muted)'}}>Difficulty:</span>
                {[
                  {label:`Mode: ${md.l}`,col:md.c},
                  {label:`Market: ${cd.l}`,col:cd.c},
                  {label:maxQ===0?'∞ Unlimited':`${maxQ}Q`,col:'var(--purple)'},
                ].map(b=>(
                  <span key={b.label} style={{fontFamily:'var(--font-mono)',fontSize:'0.62rem',color:b.col,padding:'2px 8px',borderRadius:10,background:`rgba(128,128,255,0.10)`,border:`1px solid rgba(128,128,255,0.20)`}}>{b.label}</span>
                ))}
              </div>

              <div style={{background:'var(--gold-dim)',border:'1px solid rgba(245,158,11,0.20)',borderRadius:8,padding:'9px 12px',marginBottom:14,fontSize:'0.78rem',color:'var(--text-secondary)'}}>
                💡 Starting values vary ±variance each run. Your actual game will differ.
              </div>

              {error&&<div style={{background:'var(--red-dim)',border:'1px solid var(--red)',borderRadius:8,padding:'9px 12px',marginBottom:10,color:'var(--red)',fontSize:'0.80rem',fontFamily:'var(--font-mono)'}}>{error}</div>}

              <button className="btn btn-primary btn-lg w-full" onClick={handleStart} disabled={loading}>
                {loading?<><span className="spinner"/> Initializing…</>:'Launch Simulation →'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
