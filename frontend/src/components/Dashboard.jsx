import React, { useState, useEffect, useCallback } from 'react';
import { apiCall, useAuth } from '../App';
import Portfolio from './Portfolio';
import DecisionPanel from './DecisionPanel';
import WealthChart from './WealthChart';
import PersonalityReport from './PersonalityReport';
import Leaderboard from './Leaderboard';
import AdvancedTrading from './AdvancedTrading';
import EducationPanel from './EducationPanel';
import ScamAlert from './ScamAlert';
import AchievementToast from './AchievementToast';

const SMETA = {
  crash:   { color:'#ff4d6d', label:'CRASH',   bg:'rgba(255,77,109,0.08)' },
  bear:    { color:'#fb923c', label:'BEAR',     bg:'rgba(251,146,60,0.08)' },
  neutral: { color:'rgba(255,255,255,0.35)', label:'NEUTRAL', bg:'transparent' },
  bull:    { color:'#22d98a', label:'BULL',     bg:'rgba(34,217,138,0.08)' },
  boom:    { color:'#ffcc44', label:'BOOM',     bg:'rgba(255,204,68,0.08)' },
};
const ACTIVE_TABS = ['Portfolio','Trade','Decisions','Education','Chart','Leaderboard'];
const ENDED_TABS  = ['Report','Chart','Education','Leaderboard'];
const fmt = n => Math.round(n||0).toLocaleString();

export default function Dashboard({ simulationId, onExit, initialState, onSpectate, onHistory }) {
  const { user, logout, theme, toggleTheme } = useAuth();
  const [tab, setTab]         = useState('Portfolio');
  const [qr, setQr]           = useState(null);
  const [bs, setBs]           = useState(null);
  const [hist, setHist]       = useState([]);
  const [processing, setProc] = useState(false);
  const [ended, setEnded]     = useState(false);
  const [finalRep, setFinal]  = useState(null);
  const [q, setQ]             = useState(1);
  const [yr, setYr]           = useState(2024);
  const [notif, setNotif]     = useState(null);
  const [ticker, setTicker]   = useState([]);
  const [livePf, setLivePf]   = useState(null);
  const [lifeEvts, setLifeEvts]   = useState([]);
  const [pendScam, setPendScam]   = useState(null);
  const [scamResp, setScamResp]   = useState(null);
  const [quiz, setQuiz]           = useState(null);
  const [quizAnswer, setQuizAnswer] = useState(null); // lifted so it can be sent on processQuarter
  const [newAchs, setNewAchs]     = useState([]);
  const [rankInfo, setRankInfo]   = useState(null);
  const [qSummary, setQSummary]   = useState(null);  // quarter summary panel
  const [showSummary, setShowSummary] = useState(false);
  const [pendingActions, setPendingActions] = useState([]);  // cross-component action queue
  const [dataReady, setDataReady] = useState(false); // true once stocks or resume resolves

  const notify = useCallback((msg,type='info') => {
    setNotif({msg,type});
    setTimeout(()=>setNotif(null),5000);
  },[]);

  // Add an action to the shared queue (called by AdvancedTrading, DecisionPanel)
  const addToQueue = useCallback((action) => {
    setPendingActions(prev => [...prev, action]);
    notify(`Queued: ${action.action?.replace(/_/g,' ')} ${action.ticker||action.asset_type||''}`, 'info');
  }, [notify]);

  // Clear queue (called after processQuarter)
  const clearQueue = useCallback(() => setPendingActions([]), []);
  // Remove one item from queue by index
  const removeFromQueue = useCallback((idx) => setPendingActions(prev => prev.filter((_,i) => i !== idx)), []);

  // On mount — restore last quarter state so returning from History shows current sim
  useEffect(()=>{
    if(!simulationId) return;
    apiCall(`/simulation/${simulationId}/resume`).then(d=>{
      // Always mark ready — even fresh sims with no quarter_result need this
      setDataReady(true);
      if(!d.quarter_result) return; // no quarters played yet, fresh sim
      setQr(d.quarter_result);
      setBs(d.balance_sheet);
      setHist(d.wealth_history||[]);
      setQ(d.current_quarter || d.quarter_result.quarter);
      setYr(d.quarter_result.year);
      if(!d.is_active){
        setEnded(true);
        setTab('Report');
        // Fetch saved personality report for ended sim
        apiCall(`/simulation/${simulationId}/report`).then(rep=>{
          setFinal(rep);
          setDataReady(true);
        }).catch(()=>setDataReady(true));
      }
    }).catch(()=>{ setDataReady(true); }); // even on error, let the UI render
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[simulationId]);

  useEffect(()=>{
    if(!simulationId||ended) return;
    const f=()=>apiCall(`/simulation/${simulationId}/stocks`)
      .then(d=>{ setLivePf(d); setDataReady(true); })
      .catch(()=>{});
    f(); const id=setInterval(f,15000); return ()=>clearInterval(id);
  },[simulationId,ended]);

  useEffect(()=>{
    if(!qr?.market_conditions?.stock_price_changes) return;
    setTicker(Object.entries(qr.market_conditions.stock_price_changes).map(([t,p])=>({ticker:t,pct:p,up:p>=0})));
  },[qr]);

  const processQuarter = async (actions=[], lifeRsp={}, fraudAction=null, scamR=null, quizAns=null) => {
    setProc(true);
    try {
      const d = await apiCall('/simulation/process-quarter',{
        method:'POST',
        body:JSON.stringify({
          simulation_id:simulationId, actions,
          life_event_responses:lifeRsp,
          fraud_action:fraudAction,
          scam_response:scamR||scamResp,
          quiz_answer: quizAns ?? quizAnswer,
        }),
      });
      const r = d.quarter_result;
      setQr(r); setBs(d.balance_sheet); setHist(d.wealth_history||[]);
      setQ(d.total_quarter || r.quarter); setYr(r.year);
      setQuizAnswer(null); // reset after quarter processed
      setScamResp(null);   // clear scam response after it's been sent
      setLifeEvts(r.life_events||[]);
      if(r.quiz) setQuiz(r.quiz);
      const unresolved=(r.scam_events||[]).find(s=>!s.resolved);
      if(unresolved){setPendScam(unresolved);setScamResp(null);}
      else setPendScam(null);
      if(r.achievements_earned?.length){
        setNewAchs(r.achievements_earned);
        setTimeout(()=>setNewAchs([]),6000);
      }
      if(r.rank_info) setRankInfo(r.rank_info);
      const pnl=r.quarterly_pnl;
      if(r.market_conditions?.sentiment==='crash') notify('Market crash — holding beats panic-selling','danger');
      else if(pnl>0) notify(`+$${fmt(pnl)} this quarter`,'success');
      else notify(`-$${fmt(Math.abs(pnl))} this quarter`,'warning');
      // Auto-end if max_quarters reached
      if(d.simulation_ended){
        setTimeout(()=>endSim(),800); // small delay so summary shows first
      }
      // Fetch and show quarter summary
      apiCall(`/simulation/${simulationId}/quarter-summary`).then(s=>{
        if(s.summary){ setQSummary(s.summary); setShowSummary(true); }
      }).catch(()=>{});
    } catch(e){ notify(e.detail||'Error processing quarter.','danger'); }
    finally{ setProc(false); }
  };

  const endSim = async () => {
    if(!window.confirm('End simulation? Results saved to leaderboard.')) return;
    setProc(true);
    try{
      const d=await apiCall(`/simulation/${simulationId}/end`,{method:'POST'});
      setFinal(d); setEnded(true); setTab('Report');
      notify('Simulation complete!','success');
    }catch(e){ notify(e.detail||'Error','danger'); }
    finally{ setProc(false); }
  };

  const sentiment = qr?.market_conditions?.sentiment||'neutral';
  const sm        = SMETA[sentiment]||SMETA.neutral;
  const nw        = qr?.net_worth??bs?.metrics?.net_worth??initialState?.initial_portfolio?.cash??0;
  const pnl       = qr?.quarterly_pnl??0;
  const pf        = livePf||qr?.portfolio||initialState?.initial_portfolio;
  const tabs      = ended?ENDED_TABS:ACTIVE_TABS;

  return (
    <div style={{minHeight:'100vh',display:'flex',flexDirection:'column',background:'var(--bg-0)'}}>

      {/* ── NAV ─────────────────────────────────────── */}
      <nav style={{
        background:'rgba(4,6,10,0.80)', backdropFilter:'blur(32px)', WebkitBackdropFilter:'blur(32px)',
        borderBottom:'1px solid rgba(255,255,255,0.07)',
        padding:'0 20px', minHeight:52, position:'sticky', top:0, zIndex:100,
        display:'flex', alignItems:'center', gap:10,
        boxShadow:'0 1px 0 rgba(255,255,255,0.04),0 4px 24px rgba(0,0,0,0.6)',
      }}>

        {/* Logo — white-to-silver gradient */}
        <div style={{
          fontFamily:"'Cabinet Grotesk',sans-serif", fontSize:'0.88rem', fontWeight:900,
          letterSpacing:'0.22em',
          background:'linear-gradient(135deg, #ffffff 0%, #c0d4e8 55%, #8bacc8 100%)',
          WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent', backgroundClip:'text',
          flexShrink:0, marginRight:4,
        }}>BANDERSNATCH</div>

        {/* Tab strip — scrollable on small screens */}
        <div style={{display:'flex',gap:2,overflowX:'auto',scrollbarWidth:'none',flexShrink:1,minWidth:0}}>
          {tabs.map(t=>(
            <button key={t} onClick={()=>setTab(t)} style={{
              background: tab===t ? 'rgba(255,255,255,0.09)' : 'transparent',
              border: tab===t ? '1px solid rgba(255,255,255,0.11)' : '1px solid transparent',
              color: tab===t ? '#eef2ff' : 'rgba(255,255,255,0.35)',
              padding:'4px 11px', borderRadius:7,
              fontFamily:"'Geist Mono',monospace", fontSize:'0.65rem', letterSpacing:'0.06em',
              cursor:'pointer', transition:'all 160ms', whiteSpace:'nowrap', flexShrink:0,
              boxShadow: tab===t ? 'inset 0 1px 0 rgba(255,255,255,0.07)' : 'none',
            }}>{t}</button>
          ))}
        </div>

        {/* Spacer */}
        <div style={{flex:1,minWidth:8}} />

        {/* Right side — all in one row, always visible */}
        <div style={{display:'flex',alignItems:'center',gap:8,flexShrink:0}}>
          {/* Quarter */}
          <span style={{fontFamily:"'Geist Mono',monospace",fontSize:'0.62rem',color:'rgba(255,255,255,0.28)',whiteSpace:'nowrap'}}>
            Q{q}·{yr}
          </span>

          {/* Sentiment chip */}
          <span style={{
            fontFamily:"'Geist Mono',monospace", fontSize:'0.60rem', fontWeight:700,
            color:sm.color, background:sm.bg,
            border:`1px solid ${sm.color}44`,
            padding:'2px 8px', borderRadius:20, whiteSpace:'nowrap',
          }}>{sm.label}</span>

          {/* Net worth */}
          <div style={{
            background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.09)',
            borderRadius:8, padding:'3px 10px', whiteSpace:'nowrap',
          }}>
            <span style={{fontFamily:"'Geist Mono',monospace",fontSize:'0.60rem',color:'rgba(255,255,255,0.28)'}}>NW </span>
            <span style={{fontFamily:"'Geist Mono',monospace",fontSize:'0.76rem',fontWeight:700,color:nw>=0?'#22d98a':'#ff4d6d'}}>${fmt(nw)}</span>
            {pnl!==0&&<span style={{fontFamily:"'Geist Mono',monospace",fontSize:'0.58rem',color:pnl>0?'#22d98a':'#ff4d6d',marginLeft:5}}>{pnl>0?'▲':'▼'}{fmt(Math.abs(pnl))}</span>}
          </div>

          {/* Rank XP bar */}
          {rankInfo&&(
            <div data-tooltip={`${rankInfo.xp} XP · ${rankInfo.xp_to_next} to ${rankInfo.next_rank?.name||'Max'}`}
              style={{display:'flex',alignItems:'center',gap:5,cursor:'help',flexShrink:0}}>
              <span style={{fontSize:'0.9rem'}}>{rankInfo.rank?.icon}</span>
              <div style={{width:36,height:3,background:'rgba(255,255,255,0.08)',borderRadius:2,overflow:'hidden'}}>
                <div style={{height:'100%',width:`${rankInfo.progress_pct}%`,borderRadius:2,
                  background:'linear-gradient(90deg,#5eb3ff,#22d3ee)',transition:'width 0.8s'}}/>
              </div>
            </div>
          )}

          {/* Theme toggle */}
          <button onClick={toggleTheme} style={{
            width:36, height:20, background:'rgba(255,255,255,0.07)', border:'1px solid rgba(255,255,255,0.12)',
            borderRadius:10, cursor:'pointer', position:'relative', flexShrink:0,
          }} title="Toggle theme">
            <div style={{
              position:'absolute', top:2, left:theme==='dark'?2:16,
              width:14, height:14, borderRadius:'50%',
              background:theme==='dark'?'#5eb3ff':'#ffcc44',
              transition:'left 160ms ease', fontSize:'7px',
              display:'flex', alignItems:'center', justifyContent:'center',
            }}>{theme==='dark'?'🌙':'☀️'}</div>
          </button>

          {/* End sim */}
          {!ended&&(
            <button onClick={endSim} disabled={processing} style={{
              background:'rgba(255,77,109,0.14)', border:'1px solid rgba(255,77,109,0.35)',
              color:'#ff7a94', padding:'4px 11px', borderRadius:7, cursor:'pointer',
              fontFamily:"'Geist Mono',monospace", fontSize:'0.63rem', transition:'all 160ms',
              whiteSpace:'nowrap', flexShrink:0,
            }}
            onMouseEnter={e=>{e.currentTarget.style.background='rgba(255,77,109,0.24)';}}
            onMouseLeave={e=>{e.currentTarget.style.background='rgba(255,77,109,0.14)';}}
            >End Sim</button>
          )}

          {/* History */}
          {onHistory&&(
            <button onClick={onHistory} style={{
              background:'transparent', border:'1px solid rgba(255,255,255,0.09)',
              color:'rgba(255,255,255,0.35)', padding:'4px 11px', borderRadius:7,
              cursor:'pointer', fontFamily:"'Geist Mono',monospace", fontSize:'0.63rem',
              transition:'all 160ms', whiteSpace:'nowrap', flexShrink:0,
            }}
            onMouseEnter={e=>{e.currentTarget.style.color='rgba(255,255,255,0.65)';e.currentTarget.style.borderColor='rgba(255,255,255,0.18)';}}
            onMouseLeave={e=>{e.currentTarget.style.color='rgba(255,255,255,0.35)';e.currentTarget.style.borderColor='rgba(255,255,255,0.09)';}}
            >📋 History</button>
          )}

          {/* Spectate */}
          {onSpectate&&(
            <button onClick={onSpectate} style={{
              background:'transparent', border:'1px solid rgba(255,255,255,0.09)',
              color:'rgba(255,255,255,0.35)', padding:'4px 11px', borderRadius:7,
              cursor:'pointer', fontFamily:"'Geist Mono',monospace", fontSize:'0.63rem',
              transition:'all 160ms', whiteSpace:'nowrap', flexShrink:0,
            }}
            onMouseEnter={e=>{e.currentTarget.style.color='rgba(255,255,255,0.65)';e.currentTarget.style.borderColor='rgba(255,255,255,0.18)';}}
            onMouseLeave={e=>{e.currentTarget.style.color='rgba(255,255,255,0.35)';e.currentTarget.style.borderColor='rgba(255,255,255,0.09)';}}
            >👁 Spectate</button>
          )}

          {/* Sign out — always rightmost */}
          <button onClick={logout} style={{
            background:'transparent', border:'1px solid rgba(255,255,255,0.09)',
            color:'rgba(255,255,255,0.35)', padding:'4px 11px', borderRadius:7,
            cursor:'pointer', fontFamily:"'Geist Mono',monospace", fontSize:'0.63rem',
            transition:'all 160ms', whiteSpace:'nowrap', flexShrink:0,
          }}
          onMouseEnter={e=>{e.currentTarget.style.color='rgba(255,255,255,0.65)';e.currentTarget.style.borderColor='rgba(255,255,255,0.18)';}}
          onMouseLeave={e=>{e.currentTarget.style.color='rgba(255,255,255,0.35)';e.currentTarget.style.borderColor='rgba(255,255,255,0.09)';}}
          >Sign out</button>
        </div>
      </nav>

      {/* ── TICKER STRIP ── */}
      {ticker.length>0&&(
        <div className="ticker-strip">
          <div className="ticker-content">
            {[...ticker,...ticker].map((it,i)=>(
              <span key={i} className="ticker-item">
                <span style={{color:'rgba(255,255,255,0.28)',fontSize:'0.62rem'}}>{it.ticker}</span>
                <span className={it.up?'ticker-up':'ticker-down'}>{it.up?'▲':'▼'}{Math.abs(it.pct).toFixed(2)}%</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* ── ENDED BANNER ── */}
      {ended&&(
        <div style={{
          background:'linear-gradient(90deg,rgba(94,179,255,0.08),rgba(34,217,138,0.06))',
          borderBottom:'1px solid rgba(255,255,255,0.07)',
          padding:'10px 24px', textAlign:'center',
          fontFamily:"'Geist Mono',monospace", fontSize:'0.74rem', color:'rgba(94,179,255,0.80)',
          display:'flex', alignItems:'center', justifyContent:'center', gap:16,
        }}>
          Simulation complete — reviewing your investor profile
          <button onClick={onExit} style={{
            background:'rgba(94,179,255,0.14)', border:'1px solid rgba(94,179,255,0.35)',
            borderRadius:7, padding:'4px 14px', cursor:'pointer',
            color:'#7dc9ff', fontFamily:"'Geist Mono',monospace", fontSize:'0.68rem',
          }}>New Simulation →</button>
        </div>
      )}

      {/* ── TOAST ── */}
      {notif&&(
        <div className="fade-in" style={{
          position:'fixed', top:60, right:22, zIndex:998,
          background:'rgba(10,14,20,0.90)', backdropFilter:'blur(20px)',
          border:`1px solid ${notif.type==='success'?'rgba(34,217,138,0.40)':notif.type==='danger'?'rgba(255,77,109,0.40)':'rgba(255,204,68,0.40)'}`,
          borderRadius:14, padding:'11px 18px',
          fontFamily:"'Geist Mono',monospace", fontSize:'0.76rem',
          color:notif.type==='success'?'#4aeaa4':notif.type==='danger'?'#ff7a94':'#ffe077',
          boxShadow:'0 8px 40px rgba(0,0,0,0.7)', maxWidth:340,
        }}>{notif.msg}</div>
      )}

      {/* ── SCAM MODAL ── */}
      {pendScam&&!scamResp&&(
        <div style={{
          position:'fixed', inset:0, background:'rgba(2,4,8,0.88)',
          zIndex:500, display:'flex', alignItems:'center', justifyContent:'center',
          padding:24, backdropFilter:'blur(8px)', WebkitBackdropFilter:'blur(8px)',
        }}>
          <div style={{width:'100%',maxWidth:560}}>
            <ScamAlert scamEvent={pendScam} onRespond={resp=>{
              // Store response — sent with the NEXT Process Quarter click, not now
              setScamResp(resp);
              setPendScam(null);
            }}/>
          </div>
        </div>
      )}

      {/* ── ACHIEVEMENTS ── */}
      <AchievementToast achievements={newAchs} rankInfo={rankInfo}/>

      {/* ── QUARTER SUMMARY MODAL ── */}
      {showSummary&&qSummary&&(
        <div style={{position:'fixed',inset:0,background:'rgba(2,4,8,0.82)',zIndex:600,
          display:'flex',alignItems:'center',justifyContent:'center',padding:24,
          backdropFilter:'blur(10px)',WebkitBackdropFilter:'blur(10px)'}}
          onClick={()=>setShowSummary(false)}>
          <div onClick={e=>e.stopPropagation()} style={{
            width:'100%',maxWidth:560,background:'var(--surface)',
            border:'1px solid var(--border-bright)',borderRadius:20,
            overflow:'hidden',boxShadow:'0 24px 80px rgba(0,0,0,0.7)',
          }}>
            {/* Header */}
            <div style={{
              padding:'20px 24px 16px',
              background:`linear-gradient(135deg, ${
                qSummary.pnl>=0?'rgba(16,185,129,0.12)':'rgba(244,63,94,0.12)'
              }, transparent)`,
              borderBottom:'1px solid var(--border)',
            }}>
              <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:6}}>
                <div style={{display:'flex',alignItems:'center',gap:10}}>
                  <span style={{fontSize:'1.4rem'}}>{
                    qSummary.sentiment==='crash'?'💥':
                    qSummary.sentiment==='bear'?'🐻':
                    qSummary.sentiment==='bull'?'🐂':
                    qSummary.sentiment==='boom'?'🚀':'📊'
                  }</span>
                  <div>
                    <div style={{fontFamily:'var(--font-display)',fontWeight:800,fontSize:'1.1rem',color:'var(--text-primary)'}}>
                      Q{qSummary.quarter} {qSummary.year} — Quarter Complete
                    </div>
                    <div style={{fontFamily:'var(--font-mono)',fontSize:'0.62rem',color:'var(--text-muted)',textTransform:'uppercase',letterSpacing:'0.10em'}}>
                      {qSummary.sentiment} market
                      {qSummary.max_quarters>0&&` · ${qSummary.quarters_remaining} quarters left`}
                      {qSummary.max_quarters===0&&` · Quarter ${qSummary.quarters_played} played`}
                    </div>
                  </div>
                </div>
                <button onClick={()=>setShowSummary(false)} style={{
                  background:'transparent',border:'1px solid var(--border)',borderRadius:8,
                  padding:'4px 12px',cursor:'pointer',color:'var(--text-muted)',
                  fontFamily:'var(--font-mono)',fontSize:'0.65rem',
                }}>✕ Close</button>
              </div>
            </div>

            {/* P&L Hero */}
            <div style={{padding:'20px 24px',borderBottom:'1px solid var(--border)'}}>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12,marginBottom:16}}>
                {/* This quarter P&L */}
                <div style={{background:'var(--bg-2)',borderRadius:12,padding:'14px 16px',
                  borderLeft:`4px solid ${qSummary.pnl>=0?'var(--green)':'var(--red)'}`,}}>
                  <div style={{fontFamily:'var(--font-mono)',fontSize:'0.58rem',color:'var(--text-muted)',textTransform:'uppercase',letterSpacing:'0.10em',marginBottom:6}}>This Quarter</div>
                  <div style={{fontFamily:'var(--font-mono)',fontSize:'1.4rem',fontWeight:700,
                    color:qSummary.pnl>=0?'var(--green)':'var(--red)'}}>
                    {qSummary.pnl>=0?'+':''}{qSummary.pnl>=0?'$':'-$'}{Math.abs(qSummary.pnl).toLocaleString(undefined,{maximumFractionDigits:0})}
                  </div>
                  <div style={{fontFamily:'var(--font-mono)',fontSize:'0.68rem',color:qSummary.pnl>=0?'var(--green)':'var(--red)',marginTop:2}}>
                    {qSummary.pnl_pct>=0?'+':''}{qSummary.pnl_pct?.toFixed(1)}% vs last quarter
                  </div>
                </div>
                {/* Net worth */}
                <div style={{background:'var(--bg-2)',borderRadius:12,padding:'14px 16px'}}>
                  <div style={{fontFamily:'var(--font-mono)',fontSize:'0.58rem',color:'var(--text-muted)',textTransform:'uppercase',letterSpacing:'0.10em',marginBottom:6}}>Net Worth</div>
                  <div style={{fontFamily:'var(--font-mono)',fontSize:'1.4rem',fontWeight:700,color:'var(--text-primary)'}}>
                    ${qSummary.net_worth?.toLocaleString(undefined,{maximumFractionDigits:0})}
                  </div>
                  <div style={{fontFamily:'var(--font-mono)',fontSize:'0.68rem',color:qSummary.total_return_pct>=0?'var(--green)':'var(--red)',marginTop:2}}>
                    {qSummary.total_return_pct>=0?'+':''}{qSummary.total_return_pct?.toFixed(1)}% total return
                  </div>
                </div>
              </div>

              {/* Breakdown */}
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:8}}>
                {[
                  {label:'Cash',val:qSummary.cash,col:'var(--accent)'},
                  {label:'Stocks',val:qSummary.stocks_value,col:'var(--green)'},
                  {label:'Gold',val:qSummary.gold_value,col:'var(--gold)'},
                  {label:'Salary Income',val:qSummary.salary_income,col:'var(--green)'},
                  {label:'Tax Paid',val:-qSummary.tax_paid,col:'var(--red)'},
                  {label:'Net Debt',val:-qSummary.total_debt,col:qSummary.total_debt>0?'var(--red)':'var(--text-muted)'},
                ].map(s=>(
                  <div key={s.label} style={{background:'var(--surface-2)',borderRadius:8,padding:'8px 10px'}}>
                    <div style={{fontFamily:'var(--font-mono)',fontSize:'0.55rem',color:'var(--text-muted)',textTransform:'uppercase',letterSpacing:'0.08em',marginBottom:3}}>{s.label}</div>
                    <div style={{fontFamily:'var(--font-mono)',fontSize:'0.78rem',color:s.col}}>
                      {s.val>=0?'$':'-$'}{Math.abs(s.val||0).toLocaleString(undefined,{maximumFractionDigits:0})}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Events this quarter */}
            {((qSummary.life_events||[]).length>0||(qSummary.market_events||[]).length>0)&&(
              <div style={{padding:'14px 24px',borderBottom:'1px solid var(--border)'}}>
                <div style={{fontFamily:'var(--font-mono)',fontSize:'0.60rem',color:'var(--text-muted)',textTransform:'uppercase',letterSpacing:'0.10em',marginBottom:10}}>Events This Quarter</div>
                <div style={{display:'flex',flexDirection:'column',gap:6}}>
                  {(qSummary.life_events||[]).slice(0,3).map((ev,i)=>(
                    <div key={i} style={{display:'flex',gap:8,alignItems:'flex-start',padding:'6px 10px',background:'var(--bg-2)',borderRadius:8,borderLeft:'3px solid var(--accent)'}}>
                      <span style={{fontSize:'0.9rem',flexShrink:0}}>{ev.title?.split(' ')[0]||'⚡'}</span>
                      <div>
                        <div style={{fontFamily:'var(--font-mono)',fontSize:'0.66rem',color:'var(--text-primary)'}}>{ev.title}</div>
                        {ev.financial_impact&&<div style={{fontFamily:'var(--font-mono)',fontSize:'0.60rem',color:ev.financial_impact>=0?'var(--green)':'var(--red)',marginTop:2}}>
                          Impact: {ev.financial_impact>=0?'+':''}{ev.financial_impact?.toLocaleString()}
                        </div>}
                      </div>
                    </div>
                  ))}
                  {(qSummary.market_events||[]).slice(0,2).map((ev,i)=>(
                    <div key={`m${i}`} style={{display:'flex',gap:8,alignItems:'flex-start',padding:'6px 10px',background:'var(--bg-2)',borderRadius:8,borderLeft:'3px solid var(--gold)'}}>
                      <span style={{fontSize:'0.9rem',flexShrink:0}}>📰</span>
                      <div style={{fontFamily:'var(--font-mono)',fontSize:'0.64rem',color:'var(--text-secondary)'}}>{ev.headline||ev.title||JSON.stringify(ev).slice(0,60)}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Mini sparkline + continue */}
            <div style={{padding:'14px 24px 20px'}}>
              {qSummary.timeline?.length>1&&(
                <div style={{marginBottom:14}}>
                  <div style={{fontFamily:'var(--font-mono)',fontSize:'0.58rem',color:'var(--text-muted)',textTransform:'uppercase',letterSpacing:'0.10em',marginBottom:6}}>Wealth Trend</div>
                  <svg width="100%" height="42" viewBox={`0 0 ${qSummary.timeline.length*40} 42`} preserveAspectRatio="none">
                    {(()=>{
                      const vals=qSummary.timeline.map(t=>t.nw);
                      const mn=Math.min(...vals),mx=Math.max(...vals),rng=mx-mn||1;
                      const pts=vals.map((v,i)=>`${i*40+20},${38-((v-mn)/rng)*34}`).join(' ');
                      const col=vals[vals.length-1]>=vals[0]?'#10b981':'#f43f5e';
                      return<><polyline points={pts} fill="none" stroke={col} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round"/>
                      {vals.map((v,i)=><circle key={i} cx={i*40+20} cy={38-((v-mn)/rng)*34} r="3" fill={col} opacity={i===vals.length-1?1:0.4}/>)}</>;
                    })()}
                  </svg>
                </div>
              )}
              <button onClick={()=>setShowSummary(false)} style={{
                width:'100%',background:'var(--accent)',color:'#fff',border:'none',
                borderRadius:10,padding:'11px',cursor:'pointer',
                fontFamily:'var(--font-mono)',fontSize:'0.75rem',fontWeight:600,
                letterSpacing:'0.08em',boxShadow:'0 2px 14px rgba(59,158,255,0.35)',
                transition:'all 160ms',
              }}
              onMouseEnter={e=>{e.currentTarget.style.transform='translateY(-1px)';e.currentTarget.style.boxShadow='0 4px 20px rgba(59,158,255,0.50)';}}
              onMouseLeave={e=>{e.currentTarget.style.transform='';e.currentTarget.style.boxShadow='0 2px 14px rgba(59,158,255,0.35)';}}
              >Continue →</button>
            </div>
          </div>
        </div>
      )}

      {/* ── MAIN CONTENT ── */}
      <div style={{flex:1,padding:'20px 24px',maxWidth:1380,margin:'0 auto',width:'100%'}}>

        {/* Loading skeleton — shown until resume + stocks both resolve */}
        {!dataReady&&!ended&&(
          <div style={{display:'flex',flexDirection:'column',gap:16,animation:'pulse 1.5s ease-in-out infinite'}}>
            <div style={{display:'grid',gridTemplateColumns:'1fr 300px',gap:20}}>
              <div style={{height:320,background:'var(--surface)',borderRadius:16,border:'1px solid var(--border)'}}/>
              <div style={{height:320,background:'var(--surface)',borderRadius:16,border:'1px solid var(--border)'}}/>
            </div>
            <div style={{height:200,background:'var(--surface)',borderRadius:16,border:'1px solid var(--border)'}}/>
            <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.5}}`}</style>
          </div>
        )}

        {!ended&&dataReady&&(
          <div className="fade-in">
            {tab==='Portfolio'&&(
              <div style={{display:'grid',gridTemplateColumns:'1fr 300px',gap:20,alignItems:'start'}}>
                <Portfolio balanceSheet={bs} quarterResult={qr} wealthHistory={hist} simulationId={simulationId} onEndSimulation={endSim} processing={processing}/>
                <div style={{display:'flex',flexDirection:'column',gap:14}}>
                  {rankInfo&&(
                    <div className="card" style={{padding:'16px 18px'}}>
                      <div className="card-title">Investor Rank</div>
                      <div style={{display:'flex',alignItems:'center',gap:12}}>
                        <span style={{fontSize:'1.8rem'}}>{rankInfo.rank?.icon}</span>
                        <div style={{flex:1}}>
                          <div style={{fontFamily:"'Cabinet Grotesk',sans-serif",fontWeight:800,fontSize:'0.88rem',marginBottom:6}}>{rankInfo.rank?.name}</div>
                          <div className="rank-progress-track"><div className="rank-progress-fill" style={{width:`${rankInfo.progress_pct}%`}}/></div>
                          <div style={{fontFamily:"'Geist Mono',monospace",fontSize:'0.60rem',color:'rgba(255,255,255,0.28)',marginTop:5}}>{rankInfo.xp} XP · {rankInfo.xp_to_next} to {rankInfo.next_rank?.name||'Max'}</div>
                        </div>
                      </div>
                    </div>
                  )}
                  {qr?.scam_stats&&(
                    <div className="card" style={{padding:'14px 18px'}}>
                      <div className="card-title">Scam Awareness</div>
                      <div style={{display:'flex',gap:16,fontFamily:"'Geist Mono',monospace",fontSize:'0.75rem'}}>
                        <span style={{color:'#22d98a'}}>✓ {qr.scam_stats.avoided} dodged</span>
                        <span style={{color:qr.scam_stats.fell_for>0?'#ff4d6d':'rgba(255,255,255,0.28)'}}>✗ {qr.scam_stats.fell_for} lost to</span>
                      </div>
                      {qr.scam_stats.total_lost>0&&<div style={{fontFamily:"'Geist Mono',monospace",fontSize:'0.70rem',color:'#ff7a94',marginTop:6}}>Total lost: -${fmt(qr.scam_stats.total_lost)}</div>}
                    </div>
                  )}
                  {qr?.portfolio_metrics&&(
                    <div className="card" style={{padding:'14px 18px'}}>
                      <div className="card-title">Risk Metrics</div>
                      {[
                        {l:'Sharpe',v:qr.portfolio_metrics.sharpe?.toFixed(3),ok:qr.portfolio_metrics.sharpe>1,tip:'Return per unit of risk. >1.0 excellent.'},
                        {l:'Max Drawdown',v:`${qr.portfolio_metrics.max_drawdown?.toFixed(1)}%`,ok:qr.portfolio_metrics.max_drawdown<10,tip:'Largest peak-to-trough loss.'},
                        {l:'vs S&P',v:`${qr.portfolio_metrics.benchmark_alpha>=0?'+':''}${qr.portfolio_metrics.benchmark_alpha?.toFixed(1)}%`,ok:qr.portfolio_metrics.benchmark_alpha>0,tip:'Your alpha vs S&P 500.'},
                      ].map(m=>(
                        <div key={m.l} data-tooltip={m.tip} style={{display:'flex',justifyContent:'space-between',padding:'6px 0',borderBottom:'1px solid rgba(255,255,255,0.05)',cursor:'help'}}>
                          <span style={{fontFamily:"'Geist Mono',monospace",fontSize:'0.66rem',color:'rgba(255,255,255,0.30)'}}>{m.l}</span>
                          <span style={{fontFamily:"'Geist Mono',monospace",fontSize:'0.74rem',color:m.ok?'#22d98a':'#ff7a94',fontWeight:600}}>{m.v||'—'}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {tab==='Trade'&&(
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:20,alignItems:'start'}}>
                <AdvancedTrading simulationId={simulationId} portfolio={pf} liveStocks={livePf} onAction={addToQueue} pendingActions={pendingActions}/>
                <EducationPanel newsFeed={qr?.news_feed} mentorAdvice={qr?.mentor_advice} quizData={quiz} portfolioMetrics={qr?.portfolio_metrics} quarterResult={qr} onQuizAnswer={setQuizAnswer} quizAnswer={quizAnswer}/>
              </div>
            )}

            {tab==='Decisions'&&(
              <div style={{display:'grid',gridTemplateColumns:'1fr 350px',gap:20,alignItems:'start'}}>
                <DecisionPanel simulationId={simulationId} quarterResult={qr} pendingLifeEvents={lifeEvts} onProcessQuarter={processQuarter} processing={processing} initialState={initialState} pendingActions={pendingActions} onClearQueue={clearQueue} onRemoveFromQueue={removeFromQueue} liveStocks={livePf} pendingScamResp={scamResp}/>
                <div style={{display:'flex',flexDirection:'column',gap:16}}>
                  {qr?.news_feed?.length>0&&(
                    <div className="card">
                      <div className="card-title">Market News</div>
                      {qr.news_feed.slice(0,4).map((item,i)=>(
                        <div key={i} className="news-item">
                          <div className="news-headline">{item.headline}</div>
                          <div className="news-explanation">{item.explanation}</div>
                        </div>
                      ))}
                    </div>
                  )}
                  {qr?.mentor_advice&&(
                    <div className="mentor-card">
                      <div style={{display:'flex',gap:10,alignItems:'flex-start',marginBottom:10}}>
                        <span style={{fontSize:'1.3rem'}}>🤖</span>
                        <div>
                          <div style={{fontFamily:"'Cabinet Grotesk',sans-serif",fontWeight:800,fontSize:'0.82rem',marginBottom:5}}>AI Advisor</div>
                          <span className={`badge ${qr.mentor_advice.priority==='high'?'badge-red':'badge-accent'}`}>{qr.mentor_advice.action?.replace(/_/g,' ')}</span>
                        </div>
                      </div>
                      {qr.mentor_advice.reasoning?.slice(0,2).map((r,i)=>(
                        <div key={i} style={{fontSize:'0.75rem',color:'var(--text-primary)',padding:'5px 0',borderBottom:'1px solid var(--border)',lineHeight:1.6}}>→ {r}</div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {tab==='Education'&&<EducationPanel newsFeed={qr?.news_feed} mentorAdvice={qr?.mentor_advice} quizData={quiz} portfolioMetrics={qr?.portfolio_metrics} quarterResult={qr} onQuizAnswer={setQuizAnswer} quizAnswer={quizAnswer}/>}
            {tab==='Chart'&&<WealthChart wealthHistory={hist} quarterResult={qr}/>}
            {tab==='Leaderboard'&&<Leaderboard/>}
          </div>
        )}

        {ended&&!dataReady&&(
          <div style={{display:'flex',flexDirection:'column',gap:16,animation:'pulse 1.5s ease-in-out infinite'}}>
            <div style={{height:400,background:'var(--surface)',borderRadius:16,border:'1px solid var(--border)'}}/>
            <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.5}}`}</style>
          </div>
        )}
        {ended&&dataReady&&(
          <div className="fade-in">
            {tab==='Report'&&finalRep&&<PersonalityReport report={finalRep} onNewSim={onExit}/>}
            {tab==='Chart'&&<WealthChart wealthHistory={hist} quarterResult={qr} finalReport={finalRep}/>}
            {tab==='Education'&&<EducationPanel newsFeed={qr?.news_feed} mentorAdvice={qr?.mentor_advice} quizData={quiz} portfolioMetrics={qr?.portfolio_metrics} quarterResult={qr} onQuizAnswer={setQuizAnswer} quizAnswer={quizAnswer}/>}
            {tab==='Leaderboard'&&<Leaderboard highlightUser={user?.name}/>}
          </div>
        )}
      </div>
    </div>
  );
}
