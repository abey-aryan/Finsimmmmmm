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
  crash:   { color:'var(--red)',           label:'💥 CRASH',    bg:'rgba(244,63,94,0.08)' },
  bear:    { color:'var(--orange)',         label:'🐻 BEAR',     bg:'rgba(251,146,60,0.08)' },
  neutral: { color:'var(--text-secondary)', label:'〰️ NEUTRAL',  bg:'rgba(125,157,192,0.06)' },
  bull:    { color:'var(--green)',          label:'🐂 BULL',     bg:'rgba(16,185,129,0.08)' },
  boom:    { color:'var(--gold)',           label:'🚀 BOOM',     bg:'rgba(245,158,11,0.08)' },
};
const ACTIVE_TABS = ['Portfolio','Trade','Decisions','Education','Chart','Leaderboard'];
const ENDED_TABS  = ['Report','Chart','Education','Leaderboard'];
const fmt = n => Math.round(n||0).toLocaleString();

export default function Dashboard({ simulationId, onExit, initialState }) {
  const { user, logout, theme, toggleTheme } = useAuth();
  const [tab, setTab]         = useState('Portfolio');
  const [qr, setQr]           = useState(null);    // quarter result
  const [bs, setBs]           = useState(null);    // balance sheet
  const [hist, setHist]       = useState([]);
  const [processing, setProc] = useState(false);
  const [ended, setEnded]     = useState(false);
  const [finalRep, setFinal]  = useState(null);
  const [q, setQ]             = useState(1);
  const [yr, setYr]           = useState(2024);
  const [notif, setNotif]     = useState(null);
  const [ticker, setTicker]   = useState([]);
  const [livePf, setLivePf]   = useState(null);
  // new v4
  const [lifeEvts, setLifeEvts]   = useState([]);
  const [pendScam, setPendScam]   = useState(null);
  const [scamResp, setScamResp]   = useState(null);
  const [quiz, setQuiz]           = useState(null);
  const [newAchs, setNewAchs]     = useState([]);
  const [rankInfo, setRankInfo]   = useState(null);

  const notify = useCallback((msg,type='info') => {
    setNotif({msg,type});
    setTimeout(()=>setNotif(null),5000);
  },[]);

  // Live price poll
  useEffect(()=>{
    if(!simulationId||ended) return;
    const f=()=>apiCall(`/simulation/${simulationId}/stocks`).then(d=>setLivePf(d)).catch(()=>{});
    f(); const id=setInterval(f,15000); return ()=>clearInterval(id);
  },[simulationId,ended]);

  // Build ticker strip
  useEffect(()=>{
    if(!qr?.market_conditions?.stock_price_changes) return;
    setTicker(Object.entries(qr.market_conditions.stock_price_changes).map(([t,p])=>({ticker:t,pct:p,up:p>=0})));
  },[qr]);

  const processQuarter = async (actions=[], lifeRsp={}, fraudAction=null, scamR=null) => {
    setProc(true);
    try {
      const d = await apiCall('/simulation/process-quarter',{
        method:'POST',
        body:JSON.stringify({simulation_id:simulationId, actions, life_event_responses:lifeRsp, fraud_action:fraudAction, scam_response:scamR||scamResp}),
      });
      const r = d.quarter_result;
      setQr(r); setBs(d.balance_sheet); setHist(d.wealth_history||[]);
      setQ(r.quarter); setYr(r.year);
      setLifeEvts(r.life_events||[]);
      if(r.quiz) setQuiz(r.quiz);
      const unresolved=(r.scam_events||[]).find(s=>!s.resolved);
      if(unresolved){setPendScam(unresolved);setScamResp(null);} else setPendScam(null);
      if(r.achievements_earned?.length){
        setNewAchs(r.achievements_earned);
        setTimeout(()=>setNewAchs([]),6000);
      }
      if(r.rank_info) setRankInfo(r.rank_info);
      const pnl=r.quarterly_pnl;
      if(r.market_conditions?.sentiment==='crash') notify('💥 MARKET CRASH — holding beats panic-selling','danger');
      else if(pnl>0) notify(`📈 +$${fmt(pnl)} this quarter`,'success');
      else notify(`📉 -$${fmt(Math.abs(pnl))} this quarter`,'warning');
      const scamLoss=(r.scam_events||[]).find(s=>s.resolved&&s.fell_for);
      if(scamLoss) notify(`⚠️ Scam cost -$${fmt(Math.abs(scamLoss.impact||0))}`,'danger');
    } catch(e){ notify(e.detail||'Error processing quarter.','danger'); }
    finally{ setProc(false); }
  };

  const endSim = async () => {
    if(!window.confirm('End simulation? Results saved to leaderboard.')) return;
    setProc(true);
    try{
      const d=await apiCall(`/simulation/${simulationId}/end`,{method:'POST'});
      setFinal(d); setEnded(true); setTab('Report');
      notify('🏁 Simulation complete!','success');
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

      {/* NAV */}
      <nav className="nav">
        <div style={{fontFamily:'var(--font-display)',fontSize:'0.9rem',fontWeight:800,letterSpacing:'0.22em',color:'var(--accent)',textShadow:'0 0 20px var(--accent-glow)'}}>
          BANDERSNATCH
        </div>
        <div className="nav-tabs">
          {tabs.map(t=>(
            <button key={t} className={`nav-tab${tab===t?' active':''}`} onClick={()=>setTab(t)}>{t}</button>
          ))}
        </div>
        <div style={{display:'flex',alignItems:'center',gap:8}}>
          <span style={{fontFamily:'var(--font-mono)',fontSize:'0.65rem',color:'var(--text-muted)',background:'var(--surface-2)',border:'1px solid var(--border)',borderRadius:6,padding:'3px 8px'}}>Q{q}·{yr}</span>
          <span style={{fontFamily:'var(--font-mono)',fontSize:'0.63rem',fontWeight:700,color:sm.color,border:`1px solid ${sm.color}44`,background:sm.bg,padding:'3px 8px',borderRadius:6}}>{sm.label}</span>
          <div style={{background:'var(--surface-2)',border:'1px solid var(--border)',borderRadius:8,padding:'4px 10px',fontFamily:'var(--font-mono)',fontSize:'0.76rem'}}>
            <span style={{color:'var(--text-muted)',fontSize:'0.6rem'}}>NW </span>
            <span style={{color:nw>=0?'var(--green)':'var(--red)',fontWeight:700}}>${fmt(nw)}</span>
            {pnl!==0&&<span style={{color:pnl>0?'var(--green)':'var(--red)',fontSize:'0.6rem',marginLeft:5}}>{pnl>0?'▲':'▼'}{fmt(Math.abs(pnl))}</span>}
          </div>
          {rankInfo&&(
            <div data-tooltip={`${rankInfo.xp} XP · ${rankInfo.xp_to_next} to ${rankInfo.next_rank?.name||'Max'}`} style={{display:'flex',alignItems:'center',gap:6,cursor:'help'}}>
              <span style={{fontSize:'1rem'}}>{rankInfo.rank?.icon}</span>
              <div style={{width:44,height:4,background:'var(--bg-2)',borderRadius:2,overflow:'hidden'}}>
                <div style={{height:'100%',width:`${rankInfo.progress_pct}%`,background:'linear-gradient(90deg,var(--accent),var(--cyan))',borderRadius:2,transition:'width 0.6s'}}/>
              </div>
            </div>
          )}
          <button onClick={toggleTheme} className="theme-toggle" title="Theme">
            <div className="theme-toggle-thumb">{theme==='dark'?'🌙':'☀️'}</div>
          </button>
          {!ended&&<button className="btn btn-danger btn-sm" onClick={endSim} disabled={processing}>End Sim</button>}
          <button className="btn btn-ghost btn-sm" onClick={logout}>Sign out</button>
        </div>
      </nav>

      {/* TICKER STRIP */}
      {ticker.length>0&&(
        <div className="ticker-strip">
          <div className="ticker-content">
            {[...ticker,...ticker].map((it,i)=>(
              <span key={i} className="ticker-item">
                <span style={{color:'var(--text-muted)',fontSize:'0.63rem'}}>{it.ticker}</span>
                <span className={it.up?'ticker-up':'ticker-down'}>{it.up?'▲':'▼'}{Math.abs(it.pct).toFixed(2)}%</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* ENDED BANNER */}
      {ended&&(
        <div style={{background:'linear-gradient(90deg,rgba(59,158,255,0.1),rgba(16,185,129,0.1))',borderBottom:'1px solid var(--accent-dim)',padding:'10px 24px',textAlign:'center',fontFamily:'var(--font-mono)',fontSize:'0.76rem',color:'var(--accent)',display:'flex',alignItems:'center',justifyContent:'center',gap:16}}>
          🏁 Simulation complete — reviewing your investor profile
          <button onClick={onExit} style={{background:'var(--accent-dim)',border:'1px solid var(--accent)',borderRadius:6,padding:'4px 14px',cursor:'pointer',color:'var(--accent)',fontFamily:'var(--font-mono)',fontSize:'0.70rem'}}>New Simulation →</button>
        </div>
      )}

      {/* TOAST */}
      {notif&&(
        <div className="fade-in" style={{position:'fixed',top:65,right:24,zIndex:998,background:'var(--surface)',border:`1px solid ${notif.type==='success'?'var(--green)':notif.type==='danger'?'var(--red)':'var(--gold)'}`,borderRadius:'var(--radius-lg)',padding:'11px 18px',fontFamily:'var(--font-mono)',fontSize:'0.76rem',color:notif.type==='success'?'var(--green)':notif.type==='danger'?'var(--red)':'var(--gold)',boxShadow:'var(--shadow)',maxWidth:360}}>
          {notif.msg}
        </div>
      )}

      {/* SCAM MODAL */}
      {pendScam&&!scamResp&&(
        <div style={{position:'fixed',inset:0,background:'rgba(2,4,8,0.88)',zIndex:500,display:'flex',alignItems:'center',justifyContent:'center',padding:24,backdropFilter:'blur(6px)'}}>
          <div style={{width:'100%',maxWidth:560}}>
            <ScamAlert scamEvent={pendScam} onRespond={resp=>{setScamResp(resp);setPendScam(null);processQuarter([{action:'hold',asset_type:'stocks',amount:0}],{},null,resp);}}/>
          </div>
        </div>
      )}

      {/* ACHIEVEMENTS */}
      <AchievementToast achievements={newAchs} rankInfo={rankInfo}/>

      {/* CONTENT */}
      <div style={{flex:1,padding:'20px 24px',maxWidth:1380,margin:'0 auto',width:'100%'}}>
        {!ended&&(
          <div className="fade-in">

            {tab==='Portfolio'&&(
              <div style={{display:'grid',gridTemplateColumns:'1fr 320px',gap:20,alignItems:'start'}}>
                <Portfolio balanceSheet={bs} quarterResult={qr} wealthHistory={hist} simulationId={simulationId} onEndSimulation={endSim} processing={processing}/>
                <div style={{display:'flex',flexDirection:'column',gap:14}}>
                  {rankInfo&&(
                    <div className="card" style={{padding:'14px 16px'}}>
                      <div className="card-title">Investor Rank</div>
                      <div style={{display:'flex',alignItems:'center',gap:12}}>
                        <span style={{fontSize:'1.8rem'}}>{rankInfo.rank?.icon}</span>
                        <div style={{flex:1}}>
                          <div style={{fontFamily:'var(--font-display)',fontWeight:700,marginBottom:6}}>{rankInfo.rank?.name}</div>
                          <div className="rank-progress-track"><div className="rank-progress-fill" style={{width:`${rankInfo.progress_pct}%`}}/></div>
                          <div style={{fontFamily:'var(--font-mono)',fontSize:'0.62rem',color:'var(--text-muted)',marginTop:4}}>{rankInfo.xp} XP · {rankInfo.xp_to_next} to {rankInfo.next_rank?.name||'Max'}</div>
                        </div>
                      </div>
                    </div>
                  )}
                  {qr?.scam_stats&&(
                    <div className="card" style={{padding:'14px 16px'}}>
                      <div className="card-title">Scam Awareness</div>
                      <div style={{display:'flex',gap:12,fontFamily:'var(--font-mono)',fontSize:'0.76rem'}}>
                        <span style={{color:'var(--green)'}}>✓ {qr.scam_stats.avoided} dodged</span>
                        <span style={{color:qr.scam_stats.fell_for>0?'var(--red)':'var(--text-muted)'}}>✗ {qr.scam_stats.fell_for} fell for</span>
                      </div>
                      {qr.scam_stats.total_lost>0&&<div style={{fontFamily:'var(--font-mono)',fontSize:'0.72rem',color:'var(--red)',marginTop:4}}>Lost to scams: -${fmt(qr.scam_stats.total_lost)}</div>}
                    </div>
                  )}
                  {qr?.portfolio_metrics&&(
                    <div className="card" style={{padding:'14px 16px'}}>
                      <div className="card-title">Risk Metrics</div>
                      {[
                        {l:'Sharpe',v:qr.portfolio_metrics.sharpe?.toFixed(3),c:qr.portfolio_metrics.sharpe>1?'green':qr.portfolio_metrics.sharpe>0?'accent':'red',tip:'Return per unit of risk. >1.0 is excellent.'},
                        {l:'Max Drawdown',v:`${qr.portfolio_metrics.max_drawdown?.toFixed(1)}%`,c:qr.portfolio_metrics.max_drawdown<10?'green':'red',tip:'Largest peak-to-trough loss.'},
                        {l:'vs S&P 500',v:`${qr.portfolio_metrics.benchmark_alpha>=0?'+':''}${qr.portfolio_metrics.benchmark_alpha?.toFixed(1)}%`,c:qr.portfolio_metrics.benchmark_alpha>0?'green':'red',tip:'Your alpha vs S&P 500 benchmark.'},
                      ].map(m=>(
                        <div key={m.l} data-tooltip={m.tip} style={{display:'flex',justifyContent:'space-between',padding:'5px 0',borderBottom:'1px solid var(--border)',cursor:'help'}}>
                          <span style={{fontFamily:'var(--font-mono)',fontSize:'0.68rem',color:'var(--text-muted)'}}>{m.l}</span>
                          <span style={{fontFamily:'var(--font-mono)',fontSize:'0.75rem',color:`var(--${m.c})`,fontWeight:600}}>{m.v||'—'}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {tab==='Trade'&&(
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:20,alignItems:'start'}}>
                <AdvancedTrading simulationId={simulationId} portfolio={pf} onAction={a=>processQuarter([a],{},null,scamResp)}/>
                <EducationPanel newsFeed={qr?.news_feed} mentorAdvice={qr?.mentor_advice} quizData={quiz} portfolioMetrics={qr?.portfolio_metrics} quarterResult={qr}/>
              </div>
            )}

            {tab==='Decisions'&&(
              <div style={{display:'grid',gridTemplateColumns:'1fr 360px',gap:20,alignItems:'start'}}>
                <DecisionPanel simulationId={simulationId} quarterResult={qr} pendingLifeEvents={lifeEvts} onProcessQuarter={processQuarter} processing={processing} initialState={initialState}/>
                <div style={{display:'flex',flexDirection:'column',gap:16}}>
                  {qr?.news_feed?.length>0&&(
                    <div className="card">
                      <div className="card-title">📰 Market News</div>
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
                        <span style={{fontSize:'1.4rem'}}>🤖</span>
                        <div>
                          <div style={{fontFamily:'var(--font-display)',fontWeight:700,fontSize:'0.80rem',marginBottom:4}}>AI Advisor</div>
                          <span className={`badge ${qr.mentor_advice.priority==='high'?'badge-red':'badge-accent'}`}>{qr.mentor_advice.action?.replace(/_/g,' ')}</span>
                        </div>
                      </div>
                      {qr.mentor_advice.reasoning?.slice(0,2).map((r,i)=>(
                        <div key={i} style={{fontSize:'0.74rem',color:'var(--text-secondary)',padding:'5px 0',borderBottom:'1px solid var(--border)',lineHeight:1.5}}>→ {r}</div>
                      ))}
                    </div>
                  )}
                  {quiz&&(
                    <div className="quiz-card">
                      <div style={{fontFamily:'var(--font-mono)',fontSize:'0.60rem',color:'var(--purple)',marginBottom:8,letterSpacing:'0.1em'}}>🎓 QUIZ</div>
                      <div style={{fontWeight:600,fontSize:'0.82rem',marginBottom:10,lineHeight:1.5}}>{quiz.q}</div>
                      <div style={{color:'var(--text-muted)',fontSize:'0.72rem'}}>Switch to Education tab for full quiz.</div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {tab==='Education'&&(
              <EducationPanel newsFeed={qr?.news_feed} mentorAdvice={qr?.mentor_advice} quizData={quiz} portfolioMetrics={qr?.portfolio_metrics} quarterResult={qr}/>
            )}

            {tab==='Chart'&&<WealthChart wealthHistory={hist} quarterResult={qr}/>}
            {tab==='Leaderboard'&&<Leaderboard/>}
          </div>
        )}

        {ended&&(
          <div className="fade-in">
            {tab==='Report'&&finalRep&&<PersonalityReport report={finalRep} onNewSim={onExit}/>}
            {tab==='Chart'&&<WealthChart wealthHistory={hist} quarterResult={qr} finalReport={finalRep}/>}
            {tab==='Education'&&<EducationPanel newsFeed={qr?.news_feed} mentorAdvice={qr?.mentor_advice} quizData={quiz} portfolioMetrics={qr?.portfolio_metrics} quarterResult={qr}/>}
            {tab==='Leaderboard'&&<Leaderboard highlightUser={user?.name}/>}
          </div>
        )}
      </div>
    </div>
  );
}
