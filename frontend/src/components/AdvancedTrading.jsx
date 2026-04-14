import React, { useState } from 'react';
import { apiCall } from '../App';

const CRYPTO = {BTC:{name:'Bitcoin',icon:'₿'},ETH:{name:'Ethereum',icon:'Ξ'},SOL:{name:'Solana',icon:'◎'},DOGE:{name:'Dogecoin',icon:'Ð'},PEPE:{name:'Pepe',icon:'🐸'}};
const BONDS  = {TBILL_3M:{name:'3M T-Bill',yield:'5.2%',risk:'None'},TBOND_10Y:{name:'10Y Treasury',yield:'4.3%',risk:'Low'},CORP_IG:{name:'Corp Bond (IG)',yield:'5.8%',risk:'Medium'},JUNK_HY:{name:'High-Yield',yield:'8.9%',risk:'High'},MUNI:{name:'Muni Bond (Tax-Free)',yield:'3.6%',risk:'Low'}};
const RE     = {condo:{name:'Urban Condo',price:'$320K',down:'$64K'},house:{name:'Suburban House',price:'$480K',down:'$96K'},commercial:{name:'Commercial Unit',price:'$750K',down:'$188K'},reit:{name:'REIT Fund',price:'$50K',down:'Full'}};

export default function AdvancedTrading({ simulationId, portfolio, liveStocks, onAction, pendingActions = [] }) {
  const [tab, setTab] = useState('crypto');
  const [selectedAsset, setSelectedAsset] = useState('BTC');
  const [inputVal, setInputVal] = useState('');
  const [side, setSide] = useState('buy');
  const [stopTicker, setStopTicker] = useState('AAPL');
  const [stopPrice, setStopPrice] = useState('');
  const [dcaTicker, setDcaTicker] = useState('SPY');
  const [dcaAmount, setDcaAmount] = useState('');
  const [dripEnabled, setDripEnabled] = useState(liveStocks?.drip_enabled ?? portfolio?.drip_enabled ?? false);

  const fmt = n => (n ?? 0).toLocaleString(undefined,{maximumFractionDigits:2});

  // Always prefer liveStocks — it reflects trades made since last quarter
  // Add defensive checks for undefined data
  const crypto_holdings = liveStocks?.crypto_holdings ?? portfolio?.crypto_holdings ?? [];
  const bonds  = liveStocks?.bond_holdings ?? portfolio?.bond_holdings ?? [];
  const re     = liveStocks?.real_estate   ?? portfolio?.real_estate   ?? [];
  const cash   = liveStocks?.cash          ?? portfolio?.cash          ?? 0;
  const prices = liveStocks?.crypto_prices ?? portfolio?.crypto_prices ?? {};

  const executeAction = (action) => {
    onAction(action);   // adds to shared queue in Dashboard
    setInputVal('');
  };

  const tabs = [
    {id:'crypto',label:'₿ Crypto'},
    {id:'bonds', label:'📜 Bonds'},
    {id:'realestate',label:'🏠 Real Estate'},
    {id:'options',label:'📊 Options'},
    {id:'automation',label:'⚙️ Auto'},
  ];

  // Filter only advanced-trading actions from the shared queue
  const myQueued = pendingActions.filter(a =>
    ['buy_crypto','sell_crypto','buy_bond','buy_real_estate','set_stop_loss','set_dca','toggle_drip'].includes(a.action)
  );

  return (
    <div className="card fade-in">
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:4}}>
        <div className="card-title" style={{color:'var(--purple)',margin:0}}>// Advanced Trading Desk</div>
        {myQueued.length > 0 && (
          <span style={{fontFamily:'var(--font-mono)',fontSize:'0.60rem',color:'var(--purple)',background:'var(--purple-dim)',padding:'2px 10px',borderRadius:20,border:'1px solid rgba(167,139,250,0.25)'}}>
            {myQueued.length} queued — executes on Process Quarter
          </span>
        )}
      </div>

      <div style={{fontFamily:'var(--font-mono)',fontSize:'0.72rem',color:'var(--text-secondary)',marginBottom:12,padding:'10px',background:'var(--surface-2)',borderRadius:'var(--radius)',border:'1px solid var(--purple-dim)'}}>
        📊 Queue trades in crypto, bonds, real estate, and more. Create automated strategies with stop-loss orders, dollar-cost averaging, and dividend reinvestment. All actions execute together when you Process Quarter.
      </div>

      <div className="asset-tabs">
        {tabs.map(t => <button key={t.id} className={`asset-tab ${tab===t.id?'active':''}`} onClick={()=>{setTab(t.id);setInputVal('');}}>{t.label}</button>)}
      </div>

      {/* ── Crypto ── */}
      {tab==='crypto' && (
        <div style={{display:'flex',flexDirection:'column',gap:12}}>
          <div style={{display:'flex',gap:6,marginBottom:4}}>
            {['buy','sell'].map(s=>(
              <button key={s} onClick={()=>setSide(s)} style={{flex:1,padding:'7px',borderRadius:'var(--radius)',border:`1px solid ${side===s?(s==='buy'?'var(--green)':'var(--red)'):'var(--border)'}`,background:side===s?(s==='buy'?'var(--green-dim)':'var(--red-dim)'):'var(--surface-2)',color:side===s?(s==='buy'?'var(--green)':'var(--red)'):'var(--text-muted)',fontFamily:'var(--font-mono)',fontSize:'0.7rem',cursor:'pointer',textTransform:'uppercase'}}>
                {s==='buy'?'▲ Buy':'▼ Sell'}
              </button>
            ))}
          </div>
          <div style={{display:'grid',gridTemplateColumns:'repeat(5,1fr)',gap:6}}>
            {Object.entries(CRYPTO).map(([t,info])=>{
              const holding = crypto_holdings[t];
              const price = prices[t];
              return (
                <button key={t} onClick={()=>setSelectedAsset(t)} style={{background:selectedAsset===t?'var(--purple-dim)':holding?'rgba(167,139,250,0.05)':'var(--surface-2)',border:`1px solid ${selectedAsset===t?'var(--purple)':holding?'var(--purple-dim)':'var(--border)'}`,borderRadius:'var(--radius)',padding:'8px 4px',cursor:'pointer',textAlign:'center'}}>
                  <div style={{fontSize:'1rem',marginBottom:2}}>{info.icon}</div>
                  <div style={{fontFamily:'var(--font-mono)',fontSize:'0.65rem',color:selectedAsset===t?'var(--purple)':'var(--text-primary)',fontWeight:700}}>{t}</div>
                  {price && <div style={{fontFamily:'var(--font-mono)',fontSize:'0.58rem',color:'var(--text-muted)'}}>${price<1?price.toFixed(6):fmt(price)}</div>}
                  {holding && <div style={{fontFamily:'var(--font-mono)',fontSize:'0.58rem',color:'var(--purple)'}}>{holding.coins.toFixed(4)}</div>}
                </button>
              );
            })}
          </div>
          {/* Holdings summary */}
          {Object.keys(crypto_holdings).length > 0 && (
            <div style={{background:'var(--surface-2)',borderRadius:'var(--radius)',padding:10,border:'1px solid var(--purple-dim)'}}>
              <div style={{fontFamily:'var(--font-mono)',fontSize:'0.6rem',color:'var(--text-muted)',marginBottom:6}}>CRYPTO HOLDINGS</div>
              {Object.entries(crypto_holdings).map(([t,h])=>{
                const price = prices[t] || 0;
                const val = h.coins * price;
                const gain = h.coins * (price - h.avg_cost);
                return (
                  <div key={t} style={{display:'flex',justifyContent:'space-between',padding:'4px 0',borderBottom:'1px solid var(--border)',fontFamily:'var(--font-mono)',fontSize:'0.72rem'}}>
                    <span style={{color:'var(--purple)'}}>{t}</span>
                    <span style={{color:'var(--text-primary)'}}>${fmt(val)}</span>
                    <span style={{color:gain>=0?'var(--green)':'var(--red)'}}>{gain>=0?'+':''}{fmt(gain)}</span>
                  </div>
                );
              })}
            </div>
          )}
          {Object.keys(crypto_holdings).length === 0 && (
            <div style={{fontFamily:'var(--font-mono)',fontSize:'0.68rem',color:'var(--text-secondary)',padding:'10px',background:'var(--surface-2)',borderRadius:'var(--radius)',border:'1px dashed var(--purple-dim)',marginBottom:4}}>
              💡 <strong>Getting started:</strong> Select a coin above, enter how many coins you want to buy with {side==='buy'?'your available cash':'your holdings'}, then click to queue the trade.
            </div>
          )}
          <input className="form-input" type="number" placeholder={`Coins of ${selectedAsset}...`} value={inputVal} onChange={e=>setInputVal(e.target.value)}/>
          <div style={{fontFamily:'var(--font-mono)',fontSize:'0.68rem',color:'var(--text-muted)',padding:'6px 8px',background:'var(--surface-2)',borderRadius:'var(--radius-sm)'}}>
            ⚠️ Crypto: extreme volatility. Meme coins can 10x or go to zero in a single quarter.
          </div>
          <button className={`btn ${side==='buy'?'btn-success':'btn-danger'} w-full`} onClick={()=>{
            const coins = parseFloat(inputVal);
            if(!coins||coins<=0)return;
            executeAction({action:side==='buy'?'buy_crypto':'sell_crypto',asset_type:'crypto',ticker:selectedAsset,shares:coins,amount:coins*(prices[selectedAsset]||0)});
          }}>+ Queue {side==='buy'?'Buy':'Sell'} {selectedAsset}</button>
        </div>
      )}

      {/* ── Bonds ── */}
      {tab==='bonds' && (
        <div style={{display:'flex',flexDirection:'column',gap:12}}>
          <div style={{fontFamily:'var(--font-mono)',fontSize:'0.68rem',color:'var(--text-secondary)',marginBottom:4}}>
            Bonds pay quarterly income. Inverse relationship with interest rates.
          </div>
          {Object.entries(BONDS).map(([id,b])=>(
            <button key={id} onClick={()=>setSelectedAsset(id)} style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'10px 14px',background:selectedAsset===id?'var(--accent-dim)':'var(--surface-2)',border:`1px solid ${selectedAsset===id?'var(--accent)':'var(--border)'}`,borderRadius:'var(--radius)',cursor:'pointer',textAlign:'left'}}>
              <div>
                <div style={{fontFamily:'var(--font-mono)',fontSize:'0.78rem',fontWeight:600,color:selectedAsset===id?'var(--accent)':'var(--text-primary)'}}>{b.name}</div>
                <div style={{fontFamily:'var(--font-mono)',fontSize:'0.65rem',color:'var(--text-muted)',marginTop:2}}>Risk: {b.risk}</div>
              </div>
              <div style={{fontFamily:'var(--font-mono)',fontSize:'1rem',fontWeight:700,color:'var(--green)'}}>{b.yield}</div>
            </button>
          ))}
          {bonds.length > 0 && (
            <div style={{background:'var(--green-dim)',borderRadius:'var(--radius)',padding:10,border:'1px solid var(--green)33'}}>
              <div style={{fontFamily:'var(--font-mono)',fontSize:'0.6rem',color:'var(--green)',marginBottom:6}}>BOND PORTFOLIO</div>
              {bonds.map((b,i)=>(
                <div key={i} style={{display:'flex',justifyContent:'space-between',fontFamily:'var(--font-mono)',fontSize:'0.72rem',padding:'3px 0'}}>
                  <span style={{color:'var(--text-secondary)'}}>{b.name}</span>
                  <span style={{color:'var(--green)'}}>${fmt(b.face_value)} · +${fmt(b.face_value*(b.annual_yield/4)/1)}/q</span>
                </div>
              ))}
            </div>
          )}
          {bonds.length === 0 && (
            <div style={{fontFamily:'var(--font-mono)',fontSize:'0.68rem',color:'var(--text-secondary)',padding:'10px',background:'var(--surface-2)',borderRadius:'var(--radius)',border:'1px dashed var(--green-dim)',marginBottom:4}}>
              💡 <strong>Start with bonds:</strong> Select a bond type above (higher yields = more risk). Enter amount (minimum $1,000), then queue the purchase.
            </div>
          )}
          <div className="form-label">Face Value ($)</div>
          <input className="form-input" type="number" min="1000" placeholder="Minimum $1,000..." value={inputVal} onChange={e=>setInputVal(e.target.value)}/>
          <button className="btn btn-success w-full" onClick={()=>{
            const amt = parseFloat(inputVal);
            if(!amt||amt<1000)return;
            executeAction({action:'buy_bond',asset_type:'bonds',ticker:selectedAsset,amount:amt});
          }}>Buy Bond</button>
        </div>
      )}

      {/* ── Real Estate ── */}
      {tab==='realestate' && (
        <div style={{display:'flex',flexDirection:'column',gap:12}}>
          {Object.entries(RE).map(([id,p])=>(
            <button key={id} onClick={()=>setSelectedAsset(id)} style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'12px 14px',background:selectedAsset===id?'var(--gold-dim)':'var(--surface-2)',border:`1px solid ${selectedAsset===id?'var(--gold)':'var(--border)'}`,borderRadius:'var(--radius)',cursor:'pointer',textAlign:'left'}}>
              <div>
                <div style={{fontWeight:600,fontSize:'0.82rem',color:selectedAsset===id?'var(--gold)':'var(--text-primary)'}}>{p.name}</div>
                <div style={{fontFamily:'var(--font-mono)',fontSize:'0.64rem',color:'var(--text-muted)',marginTop:2}}>Down payment: {p.down}</div>
              </div>
              <div style={{fontFamily:'var(--font-mono)',fontWeight:700,color:'var(--gold)'}}>{p.price}</div>
            </button>
          ))}
          {re.length > 0 && (
            <div style={{background:'var(--gold-dim)',borderRadius:'var(--radius)',padding:10,border:'1px solid var(--gold)33'}}>
              <div style={{fontFamily:'var(--font-mono)',fontSize:'0.6rem',color:'var(--gold)',marginBottom:6}}>OWNED PROPERTIES</div>
              {re.map((p,i)=>(
                <div key={i} style={{fontFamily:'var(--font-mono)',fontSize:'0.72rem',padding:'3px 0',borderBottom:'1px solid var(--border)'}}>
                  <span style={{color:'var(--text-primary)'}}>{p.name}</span>
                  <span style={{color:'var(--green)',marginLeft:12}}>+${fmt(p.quarterly_income||0)}/q</span>
                  <span style={{color:'var(--gold)',marginLeft:12}}>Equity: ${fmt(p.equity||0)}</span>
                </div>
              ))}
            </div>
          )}
          {re.length === 0 && (
            <div style={{fontFamily:'var(--font-mono)',fontSize:'0.68rem',color:'var(--text-secondary)',padding:'10px',background:'var(--surface-2)',borderRadius:'var(--radius)',border:'1px dashed var(--gold-dim)',marginBottom:4}}>
              💡 <strong>Build wealth:</strong> Select a property above. You'll pay a down payment now and earn quarterly income for years. REIT funds are instant, no leverage.
            </div>
          )}
          <div style={{fontFamily:'var(--font-mono)',fontSize:'0.68rem',color:'var(--text-muted)',padding:'8px',background:'var(--surface-2)',borderRadius:'var(--radius-sm)'}}>
            Your cash: <span style={{color:'var(--accent)'}}>${fmt(cash)}</span>
            {' · '}Down payment required: <span style={{color:'var(--gold)'}}>{selectedAsset==='reit'?'Full price':'20–25% of property value'}</span>
          </div>
          <button className="btn btn-secondary w-full" style={{borderColor:'var(--gold)',color:'var(--gold)'}} onClick={()=>executeAction({action:'buy_real_estate',asset_type:'real_estate',ticker:selectedAsset,amount:0})}>
            🏠 Purchase {RE[selectedAsset]?.name}
          </button>
        </div>
      )}

      {/* ── Options ── */}
      {tab==='options' && (
        <div style={{display:'flex',flexDirection:'column',gap:12}}>
          <div style={{padding:'12px',background:'var(--surface-2)',borderRadius:'var(--radius)',border:'1px solid var(--accent-dim)',fontFamily:'var(--font-mono)',fontSize:'0.72rem',lineHeight:1.6}}>
            <div style={{color:'var(--accent)',marginBottom:6,fontWeight:600}}>Options basics</div>
            <div style={{color:'var(--text-secondary)'}}>A <span style={{color:'var(--green)'}}>CALL</span> gives the right to BUY 100 shares at the strike price.</div>
            <div style={{color:'var(--text-secondary)'}}>A <span style={{color:'var(--red)'}}>PUT</span> gives the right to SELL 100 shares at the strike price.</div>
            <div style={{color:'var(--text-muted)',marginTop:6}}>If wrong: lose only the premium. If right: amplified profit.</div>
          </div>
          <div style={{fontFamily:'var(--font-mono)',fontSize:'0.75rem',color:'var(--text-muted)',textAlign:'center',padding:16}}>
            Options trading available in Portfolio Manager rank+.<br/>
            Current rank: {portfolio?.rank || 'Paper Trader'}
          </div>
        </div>
      )}

      {/* ── Automation ── */}
      {tab==='automation' && (
        <div style={{display:'flex',flexDirection:'column',gap:16}}>
          {/* Stop-loss */}
          <div style={{background:'var(--surface-2)',borderRadius:'var(--radius)',padding:12,border:'1px solid var(--border)'}}>
            <div className="card-title" style={{marginBottom:10}}>Stop-Loss Orders</div>
            <div style={{fontFamily:'var(--font-mono)',fontSize:'0.68rem',color:'var(--text-secondary)',marginBottom:10}}>
              Auto-sell a stock when it falls to a target price. Protects against large losses.
            </div>
            <div style={{display:'flex',gap:8}}>
              <select className="form-select" style={{flex:1}} value={stopTicker} onChange={e=>setStopTicker(e.target.value)}>
                {Object.keys(portfolio?.stock_holdings||{}).map(t=><option key={t}>{t}</option>)}
                {['AAPL','MSFT','TSLA','AMZN','SPY'].map(t=><option key={t}>{t}</option>)}
              </select>
              <input className="form-input" style={{flex:1}} type="number" placeholder="Trigger at $..." value={stopPrice} onChange={e=>setStopPrice(e.target.value)}/>
              <button className="btn btn-secondary btn-sm" onClick={()=>{
                if(stopTicker&&stopPrice) executeAction({action:'set_stop_loss',ticker:stopTicker,amount:parseFloat(stopPrice)});
                setStopPrice('');
              }}>Set</button>
            </div>
            {Object.keys(portfolio?.stop_losses||{}).length>0&&(
              <div style={{marginTop:10,fontFamily:'var(--font-mono)',fontSize:'0.68rem'}}>
                {Object.entries(portfolio.stop_losses).map(([t,p])=>(
                  <div key={t} style={{display:'flex',justifyContent:'space-between',padding:'4px 0',color:'var(--text-secondary)'}}>
                    <span style={{color:'var(--accent)'}}>{t}</span>
                    <span>sell at ${p.toFixed(2)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* DCA */}
          <div style={{background:'var(--surface-2)',borderRadius:'var(--radius)',padding:12,border:'1px solid var(--border)'}}>
            <div className="card-title" style={{marginBottom:10}}>Dollar-Cost Averaging</div>
            <div style={{fontFamily:'var(--font-mono)',fontSize:'0.68rem',color:'var(--text-secondary)',marginBottom:10}}>
              Invest a fixed amount every quarter regardless of price. Removes emotion and timing risk.
            </div>
            <div style={{display:'flex',gap:8}}>
              <select className="form-select" style={{flex:1}} value={dcaTicker} onChange={e=>setDcaTicker(e.target.value)}>
                {['SPY','AAPL','MSFT','AMZN','GOOGL','JNJ','JPM','XOM'].map(t=><option key={t}>{t}</option>)}
              </select>
              <input className="form-input" style={{flex:1}} type="number" placeholder="$/quarter..." value={dcaAmount} onChange={e=>setDcaAmount(e.target.value)}/>
              <button className="btn btn-secondary btn-sm" onClick={()=>{
                if(dcaTicker&&dcaAmount) executeAction({action:'set_dca',ticker:dcaTicker,amount:parseFloat(dcaAmount)});
                setDcaAmount('');
              }}>Set</button>
            </div>
          </div>

          {/* DRIP */}
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'12px 16px',background:'var(--surface-2)',borderRadius:'var(--radius)',border:'1px solid var(--border)'}}>
            <div>
              <div style={{fontFamily:'var(--font-mono)',fontSize:'0.75rem',fontWeight:600,marginBottom:2}}>Dividend Reinvestment (DRIP)</div>
              <div style={{fontFamily:'var(--font-mono)',fontSize:'0.65rem',color:'var(--text-muted)'}}>Auto-reinvest dividends to buy more shares. Compounding effect.</div>
            </div>
            <button onClick={()=>{setDripEnabled(!dripEnabled);executeAction({action:'toggle_drip',amount:0});}} style={{width:44,height:24,background:dripEnabled?'var(--green)':'var(--surface-3)',border:`1px solid ${dripEnabled?'var(--green)':'var(--border)'}`,borderRadius:12,cursor:'pointer',position:'relative',transition:'all var(--transition)'}}>
              <div style={{position:'absolute',top:2,left:dripEnabled?22:2,width:18,height:18,background:'white',borderRadius:'50%',transition:'left 0.2s',boxShadow:'0 1px 4px rgba(0,0,0,0.3)'}}/>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
