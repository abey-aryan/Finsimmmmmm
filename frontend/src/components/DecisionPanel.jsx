import React, { useState, useEffect } from 'react';
import { apiCall } from '../App';

const SENTIMENT_COLORS = {
  crash: 'var(--red)', bear: '#ff8c00', neutral: 'var(--text-secondary)',
  bull: 'var(--green)', boom: '#00ffaa',
};

export default function DecisionPanel({
  simulationId, quarterResult, pendingLifeEvents,
  onProcessQuarter, processing, initialState,
  pendingActions = [], onClearQueue, onRemoveFromQueue,
  liveStocks = null, pendingScamResp = null
}) {
  const [actions, setActions] = useState([]);
  const [lifeEventResponses, setLifeEventResponses] = useState({});
  const [fraudActions, setFraudActions] = useState([]);
  const [selectedFraud, setSelectedFraud] = useState(null);
  const [showFraudPanel, setShowFraudPanel] = useState(false);
  const [activeLifeEvents, setActiveLifeEvents] = useState(pendingLifeEvents || []);

  const [actionType, setActionType] = useState('buy');
  const [assetType, setAssetType] = useState('stocks');
  const [selectedTicker, setSelectedTicker] = useState('AAPL');
  const [inputMode, setInputMode] = useState('shares');
  const [inputValue, setInputValue] = useState('');

  useEffect(() => { setActiveLifeEvents(pendingLifeEvents || []); }, [pendingLifeEvents]);

  // Reset amount whenever the action type changes
  useEffect(() => { setInputValue(''); }, [actionType]);

  useEffect(() => {
    apiCall('/fraud/actions').then(d => setFraudActions(d.fraud_actions || [])).catch(() => {});
  }, []);

  // liveStocks is passed from Dashboard (already polled every 15s there — no double fetch needed)

  const sentiment = quarterResult?.market_conditions?.sentiment || 'neutral';

  // liveStocks (polled every 15s) now carries cash/gold_oz/loans/debt directly
  // fall back to quarterResult.portfolio then initialState only before first poll
  const fallback = quarterResult?.portfolio || initialState?.initial_portfolio;

  const availableCash = liveStocks?.cash     ?? fallback?.cash     ?? 0;
  const goldOz        = liveStocks?.gold_oz  ?? fallback?.gold_oz  ?? 0;
  const loans         = liveStocks?.loans    ?? fallback?.loans    ?? 0;
  const longTermDebt  = liveStocks?.debt     ?? fallback?.debt     ?? 0;
  const totalDebt     = loans + longTermDebt;
  const goldPriceOz   = liveStocks?.gold_price_per_oz ?? fallback?.gold_price_per_oz ?? 1950;
  const holdings      = liveStocks?.holdings      ?? fallback?.stock_holdings
    ?? initialState?.initial_portfolio?.stock_holdings ?? {};
  const stockUniverse = liveStocks?.stock_universe
    ?? initialState?.stock_universe
    ?? {};

  const currentPrice = assetType === 'gold'
    ? goldPriceOz
    : (liveStocks?.stock_prices?.[selectedTicker] ?? stockUniverse[selectedTicker]?.current_price ?? 0);

  const sharesOwned = assetType === 'stocks'
    ? (holdings[selectedTicker]?.shares ?? 0)
    : goldOz;

  const parsedInput     = parseFloat(inputValue) || 0;
  const sharesFromInput = inputMode === 'shares' ? parsedInput : Math.floor(parsedInput / (currentPrice || 1));
  const dollarValue     = inputMode === 'shares' ? parsedInput * currentPrice : parsedInput;
  const maxBuyShares    = currentPrice > 0 ? Math.floor(availableCash / currentPrice) : 0;

  const isDebtAction = actionType === 'take_loan' || actionType === 'repay_debt';

  const addAction = () => {
    if (actionType === 'hold') {
      setActions(p => [...p, { action: 'hold', asset_type: 'stocks', amount: 0 }]);
      setInputValue(''); return;
    }
    if (actionType === 'take_loan') {
      const dollars = parseFloat(inputValue);
      if (!dollars || dollars <= 0) return;
      setActions(p => [...p, { action: 'take_loan', asset_type: 'debt', amount: dollars }]);
      setInputValue(''); return;
    }
    if (actionType === 'repay_debt') {
      const dollars = parseFloat(inputValue);
      if (!dollars || dollars <= 0) return;
      if (dollars > availableCash) { alert(`Only $${fmt(availableCash)} cash available`); return; }
      if (dollars > totalDebt)     { alert(`Total debt is only $${fmt(totalDebt)}`); return; }
      setActions(p => [...p, { action: 'repay_debt', asset_type: 'debt', amount: dollars }]);
      setInputValue(''); return;
    }
    if (assetType === 'other') {
      const dollars = parseFloat(inputValue);
      if (!dollars || dollars <= 0) return;
      setActions(p => [...p, { action: actionType, asset_type: 'other', amount: dollars }]);
      setInputValue(''); return;
    }
    if (sharesFromInput <= 0) return;
    if (actionType === 'sell' && sharesFromInput > sharesOwned) {
      alert(`You only own ${sharesOwned.toFixed(4)} ${assetType === 'gold' ? 'oz' : 'shares'}`);
      return;
    }
    setActions(p => [...p, {
      action: actionType, asset_type: assetType, amount: dollarValue,
      ticker: assetType === 'stocks' ? selectedTicker : undefined,
      shares: sharesFromInput,
    }]);
    setInputValue('');
  };

  const removeAction = idx => setActions(p => p.filter((_, i) => i !== idx));

  // Life events that have choices but haven't been answered yet
  const unansweredEvents = activeLifeEvents.filter(
    ev => (ev.choices || []).length > 0 && !lifeEventResponses[ev.id]
  );
  const lifeEventsBlocking = unansweredEvents.length > 0;

  const handleSubmit = () => {
    if (lifeEventsBlocking) return; // blocked — UI shows the warning
    // Merge: local DecisionPanel actions + anything queued from AdvancedTrading
    const allActions = [...actions, ...pendingActions];
    const toSend = allActions.length > 0 ? allActions : [{ action: 'hold', asset_type: 'stocks', amount: 0 }];
    onProcessQuarter(toSend, lifeEventResponses, selectedFraud ? { action_id: selectedFraud } : null);
    setActions([]);
    setSelectedFraud(null);
    if (onClearQueue) onClearQueue();  // clear AdvancedTrading queued actions too
  };

  const fmt = n => (n ?? 0).toLocaleString(undefined, { maximumFractionDigits: 0 });
  const riskColor = r => r === 'very_high' ? 'var(--red)' : r === 'high' ? '#ff8c00' : r === 'medium' ? 'var(--gold)' : '#84cc16';

  // Penalties from last quarter's fraud_events
  const penalties = (quarterResult?.fraud_events ?? []).filter(f => f.detected && f.penalty > 0);

  return (
    <div className="fade-in" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>

      {/* ── LEFT: Builder ── */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

        {/* Context banner: cash + debt */}
        <div className="card" style={{ padding: '12px 16px', borderColor: `${SENTIMENT_COLORS[sentiment]}44` }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--text-muted)' }}>CONTEXT</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', fontWeight: 700, color: SENTIMENT_COLORS[sentiment] }}>
              {sentiment.toUpperCase()}
            </span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, marginBottom: totalDebt > 0 ? 10 : 0 }}>
            {[
              { label: 'CASH',       val: `$${fmt(availableCash)}`,   color: 'var(--accent)' },
              { label: 'GOLD',       val: `${goldOz.toFixed(1)} oz`,  color: 'var(--gold)' },
              { label: 'TOTAL DEBT', val: `$${fmt(totalDebt)}`,       color: totalDebt > 0 ? 'var(--red)' : 'var(--green)' },
            ].map(({ label, val, color }) => (
              <div key={label}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.6rem', color: 'var(--text-muted)', marginBottom: 2 }}>{label}</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.85rem', fontWeight: 700, color }}>{val}</div>
              </div>
            ))}
          </div>
          {/* Debt breakdown */}
          {totalDebt > 0 && (
            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 8, display: 'flex', gap: 20 }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>Loans: </span>
                <span style={{ color: 'var(--red)' }}>${fmt(loans)}</span>
              </span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem' }}>
                <span style={{ color: 'var(--text-muted)' }}>Long-term debt: </span>
                <span style={{ color: 'var(--red)' }}>${fmt(longTermDebt)}</span>
              </span>
            </div>
          )}
        </div>

        {/* Action builder card */}
        <div className="card">
          <div className="card-title" style={{ marginBottom: 16 }}>// Build Action</div>

          {/* Action type */}
          <div style={{ marginBottom: 14 }}>
            <div className="form-label">Action</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 6 }}>
              {['buy','sell','hold','take_loan','repay_debt'].map(a => (
                <button key={a} onClick={() => setActionType(a)} style={{
                  background: actionType === a ? 'var(--accent-dim)' : 'var(--bg-2)',
                  border: `1px solid ${actionType === a ? 'var(--accent)' : 'var(--border)'}`,
                  borderRadius: 8, padding: '7px 3px', cursor: 'pointer',
                  color: actionType === a ? 'var(--accent)' : 'var(--text-secondary)',
                  fontFamily: 'var(--font-mono)', fontSize: '0.6rem', textTransform: 'uppercase',
                }}>{a.replace('_',' ')}</button>
              ))}
            </div>
          </div>

          {/* Debt panel: repay_debt and take_loan show full breakdown + quick buttons */}
          {isDebtAction && (
            <div style={{ marginBottom: 14, padding: 12, background: 'var(--bg-2)', borderRadius: 8, border: '1px solid var(--red)33' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--text-muted)', marginBottom: 8 }}>DEBT BREAKDOWN</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5, marginBottom: 10 }}>
                {[
                  { label: 'Short-term loans', val: loans },
                  { label: 'Long-term debt', val: longTermDebt },
                  { label: 'Total', val: totalDebt, bold: true },
                ].map(({ label, val, bold }) => (
                  <div key={label} style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-mono)', fontSize: '0.74rem', ...(bold ? { borderTop: '1px solid var(--border)', paddingTop: 5 } : {}) }}>
                    <span style={{ color: bold ? 'var(--text-primary)' : 'var(--text-secondary)', fontWeight: bold ? 700 : 400 }}>{label}</span>
                    <span style={{ color: val > 0 ? 'var(--red)' : 'var(--green)', fontWeight: bold ? 700 : 400 }}>${fmt(val)}</span>
                  </div>
                ))}
              </div>

              {actionType === 'repay_debt' && totalDebt > 0 && (
                <>
                  <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
                    {[0.25, 0.5, 1.0].map(pct => {
                      const amt = Math.min(Math.floor(totalDebt * pct), availableCash);
                      const isSelected = Math.abs(parseFloat(inputValue) - amt) < 1;
                      return (
                        <button key={pct} onClick={() => setInputValue(amt.toString())} style={{
                          flex: 1, background: isSelected ? 'var(--gold-dim)' : 'var(--bg-1)', 
                          border: `1px solid ${isSelected ? 'var(--gold)' : 'var(--border)'}`,
                          borderRadius: 6, padding: '4px', cursor: 'pointer',
                          color: isSelected ? 'var(--gold)' : 'var(--text-secondary)', 
                          fontFamily: 'var(--font-mono)', fontSize: '0.62rem', 
                          fontWeight: isSelected ? 700 : 400,
                        }}>Pay {pct*100}%</button>
                      );
                    })}
                    {(() => {
                      const maxAmt = Math.min(availableCash, totalDebt);
                      const isSelectedMax = Math.abs(parseFloat(inputValue) - maxAmt) < 1;
                      return (
                        <button onClick={() => setInputValue(maxAmt.toString())} style={{
                          flex: 1, background: isSelectedMax ? 'rgba(0,212,255,0.2)' : 'rgba(0,212,255,0.05)', 
                          border: `1px solid ${isSelectedMax ? 'var(--accent)' : 'rgba(0,212,255,0.3)'}`,
                          borderRadius: 6, padding: '4px', cursor: 'pointer',
                          color: 'var(--accent)', fontFamily: 'var(--font-mono)', fontSize: '0.62rem', 
                          fontWeight: isSelectedMax ? 700 : 400,
                        }}>Max</button>
                      );
                    })()}
                  </div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--text-muted)', padding: '5px 8px', background: 'rgba(255,69,96,0.05)', borderRadius: 5 }}>
                    💡 Loans cleared first, then long-term debt
                  </div>
                  {longTermDebt > 0 && availableCash >= longTermDebt && (
                    <button
                      onClick={() => {
                        setActions(prev => [...prev, { action: 'repay_long_term_debt', asset_type: 'debt', amount: longTermDebt }]);
                      }}
                      style={{
                        marginTop: 8, width: '100%', padding: '7px 10px', borderRadius: 8, cursor: 'pointer',
                        background: 'rgba(251,191,36,0.10)', border: '1px solid var(--gold)55',
                        color: 'var(--gold)', fontFamily: 'var(--font-mono)', fontSize: '0.65rem', fontWeight: 700,
                      }}
                    >
                      🏦 Pay ALL Long-term Debt (${fmt(longTermDebt)}) — one click
                    </button>
                  )}
                  {longTermDebt > 0 && availableCash < longTermDebt && (
                    <div style={{ marginTop: 6, fontFamily: 'var(--font-mono)', fontSize: '0.62rem', color: 'var(--red)', padding: '4px 8px', background: 'rgba(248,113,113,0.06)', borderRadius: 5 }}>
                      ⚠ Need ${fmt(longTermDebt - availableCash)} more cash to clear long-term debt fully
                    </div>
                  )}
                </>
              )}
              {actionType === 'take_loan' && (
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--gold)', padding: '5px 8px', background: 'rgba(251,191,36,0.05)', borderRadius: 5 }}>
                  ⚠️ Max 50% of assets. Compounds as long-term debt each quarter.
                </div>
              )}
            </div>
          )}

          {/* Asset selector */}
          {!['hold','take_loan','repay_debt'].includes(actionType) && (
            <div style={{ marginBottom: 14 }}>
              <div className="form-label">Asset</div>
              <div style={{ display: 'flex', gap: 8 }}>
                {[
                  { v: 'stocks', label: '📈 Stocks', color: 'var(--green)' },
                  { v: 'gold',   label: '🥇 Gold',   color: 'var(--gold)' },
                  { v: 'other',  label: '🏗️ Other',  color: 'var(--purple)' },
                ].map(({ v, label, color }) => (
                  <button key={v} onClick={() => setAssetType(v)} style={{
                    flex: 1, borderRadius: 8, padding: '8px', cursor: 'pointer',
                    fontFamily: 'var(--font-mono)', fontSize: '0.7rem',
                    background: assetType === v ? `${color}22` : 'var(--bg-2)',
                    border: `1px solid ${assetType === v ? color : 'var(--border)'}`,
                    color: assetType === v ? color : 'var(--text-secondary)',
                  }}>{label}</button>
                ))}
              </div>
            </div>
          )}

          {/* Ticker grid for stocks */}
          {assetType === 'stocks' && !['hold','take_loan','repay_debt'].includes(actionType) && (
            <div style={{ marginBottom: 14 }}>
              <div className="form-label">
                Stock
                {currentPrice > 0 && (
                  <span style={{ color: 'var(--accent)', marginLeft: 8, fontFamily: 'var(--font-mono)', fontSize: '0.7rem' }}>
                    ${currentPrice.toFixed(2)}/share
                  </span>
                )}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 6 }}>
                {Object.entries(stockUniverse).map(([ticker, info]) => {
                  const owned = holdings[ticker]?.shares || 0;
                  const price = info.current_price || info.base_price;
                  return (
                    <button key={ticker} onClick={() => setSelectedTicker(ticker)}
                      title={`${info.name} | ${info.sector}`}
                      style={{
                        background: selectedTicker === ticker ? 'var(--accent-dim)' : owned > 0 ? 'rgba(0,212,255,0.05)' : 'var(--bg-2)',
                        border: `1px solid ${selectedTicker === ticker ? 'var(--accent)' : owned > 0 ? 'var(--accent)44' : 'var(--border)'}`,
                        borderRadius: 8, padding: '6px 4px', cursor: 'pointer', textAlign: 'center',
                      }}>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', fontWeight: 700, color: selectedTicker === ticker ? 'var(--accent)' : 'var(--text-primary)' }}>{ticker}</div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.6rem', color: 'var(--text-muted)' }}>${price?.toFixed(0)}</div>
                      {owned > 0 && <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.58rem', color: 'var(--green)' }}>{owned.toFixed(1)}sh</div>}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Amount input */}
          {actionType !== 'hold' && (
            <div style={{ marginBottom: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <div className="form-label" style={{ marginBottom: 0 }}>
                  {isDebtAction ? 'Amount ($)' : assetType === 'gold' ? 'Ounces' : 'Amount'}
                </div>
                {assetType === 'stocks' && !isDebtAction && (
                  <div style={{ display: 'flex', gap: 4 }}>
                    {['shares','dollars'].map(m => (
                      <button key={m} onClick={() => setInputMode(m)} style={{
                        background: inputMode === m ? 'var(--accent-dim)' : 'var(--bg-2)',
                        border: `1px solid ${inputMode === m ? 'var(--accent)' : 'var(--border)'}`,
                        borderRadius: 6, padding: '3px 8px', cursor: 'pointer',
                        color: inputMode === m ? 'var(--accent)' : 'var(--text-muted)',
                        fontFamily: 'var(--font-mono)', fontSize: '0.62rem',
                      }}>{m}</button>
                    ))}
                  </div>
                )}
              </div>

              <input className="form-input" type="number" min="0"
                placeholder={
                  isDebtAction ? 'Dollar amount...' :
                  assetType === 'gold' ? 'Oz of gold...' :
                  assetType === 'other' ? 'Dollar amount...' :
                  inputMode === 'shares' ? 'Number of shares...' : 'Dollar amount...'
                }
                value={inputValue}
                onChange={e => setInputValue(e.target.value)}
              />

              {/* Live preview for stock trades */}
              {parsedInput > 0 && assetType === 'stocks' && !isDebtAction && currentPrice > 0 && (
                <div style={{ marginTop: 6, padding: '8px 12px', background: 'var(--bg-2)', borderRadius: 8, fontFamily: 'var(--font-mono)', fontSize: '0.7rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span>
                      {inputMode === 'shares'
                        ? <><span style={{ color: 'var(--text-muted)' }}>Cost: </span><span style={{ color: 'var(--accent)' }}>${fmt(parsedInput * currentPrice)}</span></>
                        : <><span style={{ color: 'var(--text-muted)' }}>Shares: </span><span style={{ color: 'var(--accent)' }}>{Math.floor(parsedInput / currentPrice)}</span></>}
                    </span>
                    {actionType === 'buy' && (
                      <span style={{ color: availableCash >= dollarValue ? 'var(--green)' : 'var(--red)' }}>
                        {availableCash >= dollarValue ? '✓ OK' : '✗ Need more cash'}
                      </span>
                    )}
                    {actionType === 'sell' && (
                      <span style={{ color: sharesFromInput <= sharesOwned ? 'var(--green)' : 'var(--red)' }}>
                        {sharesFromInput <= sharesOwned ? `✓ Own ${sharesOwned.toFixed(2)}` : `✗ Only ${sharesOwned.toFixed(2)}`}
                      </span>
                    )}
                  </div>
                  {actionType === 'buy' && (
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.65rem' }}>
                      Cash remaining: <span style={{ color: availableCash >= dollarValue ? 'var(--green)' : 'var(--red)' }}>
                        ${fmt(Math.max(0, availableCash - dollarValue))}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Debt repayment preview */}
              {actionType === 'repay_debt' && parsedInput > 0 && (
                <div style={{ marginTop: 8, padding: '8px 12px', background: 'var(--bg-2)', borderRadius: 8, fontFamily: 'var(--font-mono)', fontSize: '0.72rem', border: '1px solid var(--gold)33' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                    <span style={{ color: 'var(--text-muted)' }}>Repaying</span>
                    <span style={{ color: 'var(--gold)', fontWeight: 700 }}>${fmt(parsedInput)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                    <span style={{ color: 'var(--text-muted)' }}>Debt after</span>
                    <span style={{ color: Math.max(0, totalDebt - parsedInput) === 0 ? 'var(--green)' : 'var(--red)', fontWeight: 700 }}>
                      ${fmt(Math.max(0, totalDebt - parsedInput))}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Cash after</span>
                    <span style={{ color: availableCash >= parsedInput ? 'var(--green)' : 'var(--red)', fontWeight: 700 }}>
                      {availableCash >= parsedInput ? '$' + fmt(availableCash - parsedInput) : '✗ Insufficient cash'}
                    </span>
                  </div>
                </div>
              )}

              {/* Loan amount preview */}
              {actionType === 'take_loan' && parsedInput > 0 && (
                <div style={{ marginTop: 8, padding: '8px 12px', background: 'var(--bg-2)', borderRadius: 8, fontFamily: 'var(--font-mono)', fontSize: '0.72rem', border: '1px solid var(--red)33' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                    <span style={{ color: 'var(--text-muted)' }}>Borrowing</span>
                    <span style={{ color: 'var(--accent)', fontWeight: 700 }}>${fmt(parsedInput)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-muted)' }}>New total debt</span>
                    <span style={{ color: 'var(--red)', fontWeight: 700 }}>${fmt(totalDebt + parsedInput)}</span>
                  </div>
                </div>
              )}

              {/* Quick % buttons — sell */}
              {actionType === 'sell' && assetType === 'stocks' && sharesOwned > 0 && (
                <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                  {[0.25, 0.5, 0.75, 1.0].map(pct => (
                    <button key={pct} onClick={() => { setInputMode('shares'); setInputValue((Math.floor(sharesOwned * pct * 100) / 100).toString()); }} style={{
                      flex: 1, background: 'var(--bg-2)', border: '1px solid var(--border)',
                      borderRadius: 6, padding: '4px', cursor: 'pointer',
                      color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)', fontSize: '0.62rem',
                    }}>{pct * 100}%</button>
                  ))}
                </div>
              )}

              {/* Quick % buttons — buy */}
              {actionType === 'buy' && assetType === 'stocks' && maxBuyShares > 0 && (
                <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                  {[0.1, 0.25, 0.5, 1.0].map(pct => (
                    <button key={pct} onClick={() => { setInputMode('shares'); setInputValue(Math.floor(maxBuyShares * pct).toString()); }} style={{
                      flex: 1, background: 'var(--bg-2)', border: '1px solid var(--border)',
                      borderRadius: 6, padding: '4px', cursor: 'pointer',
                      color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)', fontSize: '0.62rem',
                    }}>{pct * 100}% cash</button>
                  ))}
                </div>
              )}
            </div>
          )}

          <button className="btn btn-secondary w-full" onClick={addAction}>+ Add to Queue</button>
        </div>

        {/* ── Unified Action Queue — shows both local + AdvancedTrading actions ── */}
        {(actions.length > 0 || pendingActions.length > 0 || pendingScamResp) && (
          <div className="card" style={{ borderColor: 'var(--border-bright)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <div className="card-title" style={{ margin: 0 }}>
                // This Quarter's Queue ({actions.length + pendingActions.length} action{actions.length + pendingActions.length !== 1 ? 's' : ''})
              </div>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.60rem', color: 'var(--text-muted)', background: 'var(--surface-2)', padding: '2px 8px', borderRadius: 8 }}>
                executes on Process Quarter
              </span>
            </div>
            {pendingScamResp && (
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '8px 12px', background: 'var(--gold-dim)', borderRadius: 8, borderLeft: '3px solid var(--gold)', marginBottom: 8 }}>
                <span style={{ fontSize: '0.9rem' }}>⚠️</span>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.70rem', color: 'var(--gold)' }}>
                  Scam response queued: <span style={{ color: 'var(--text-primary)' }}>{pendingScamResp.choice_id?.replace(/_/g, ' ')}</span>
                  <div style={{ fontSize: '0.62rem', color: 'var(--text-muted)', marginTop: 2 }}>Will be submitted with this quarter</div>
                </div>
              </div>
            )}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {/* Local DecisionPanel actions */}
              {actions.map((a, i) => {
                const actionCol = a.action === 'buy' ? 'var(--green)' : a.action === 'sell' ? 'var(--red)' : a.action === 'repay_debt' ? 'var(--gold)' : a.action === 'take_loan' ? 'var(--red)' : 'var(--accent)';
                return (
                  <div key={`local-${i}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', background: 'var(--bg-2)', borderRadius: 8, borderLeft: `3px solid ${actionCol}` }}>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.74rem', display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                      <span style={{ color: actionCol, textTransform: 'uppercase', fontWeight: 700 }}>{a.action.replace(/_/g, ' ')}</span>
                      {a.ticker && <span style={{ color: 'var(--accent)' }}>{a.ticker}</span>}
                      {a.shares > 0 && <span style={{ color: 'var(--text-primary)' }}>{a.shares} {a.asset_type === 'gold' ? 'oz' : 'sh'}</span>}
                      {a.amount > 0 && <span style={{ color: 'var(--text-muted)' }}>${fmt(a.amount)}</span>}
                    </div>
                    <button onClick={() => removeAction(i)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '1rem', padding: '0 4px' }} title="Remove">×</button>
                  </div>
                );
              })}
              {/* AdvancedTrading queued actions — shown with purple border */}
              {pendingActions.map((a, i) => {
                const actionCol = a.action?.includes('buy') ? 'var(--green)' : a.action?.includes('sell') ? 'var(--red)' : 'var(--purple)';
                return (
                  <div key={`adv-${i}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', background: 'var(--bg-2)', borderRadius: 8, borderLeft: '3px solid var(--purple)' }}>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.74rem', display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                      <span style={{ color: 'var(--purple)', fontSize: '0.58rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>advanced</span>
                      <span style={{ color: actionCol, textTransform: 'uppercase', fontWeight: 700 }}>{a.action?.replace(/_/g, ' ')}</span>
                      {a.ticker && <span style={{ color: 'var(--accent)' }}>{a.ticker}</span>}
                      {a.shares > 0 && <span style={{ color: 'var(--text-primary)' }}>{Number(a.shares).toFixed(4)}</span>}
                      {a.amount > 0 && <span style={{ color: 'var(--text-muted)' }}>${fmt(a.amount)}</span>}
                    </div>
                    <button onClick={() => onRemoveFromQueue ? onRemoveFromQueue(i) : (onClearQueue && onClearQueue())} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '1rem', padding: '0 4px' }} title="Remove this action">×</button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* ── RIGHT ── */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

        {/* ── Penalty alert from last quarter ── */}
        {penalties.length > 0 && (
          <div className="card" style={{ borderColor: 'var(--red)', background: 'rgba(255,69,96,0.04)' }}>
            <div className="card-title" style={{ color: 'var(--red)', marginBottom: 12 }}>⚠️ Penalties Applied Last Quarter</div>
            {penalties.map((f, i) => (
              <div key={i} style={{ padding: '10px 12px', background: 'rgba(255,69,96,0.07)', borderRadius: 8, marginBottom: 8, fontFamily: 'var(--font-mono)', fontSize: '0.74rem' }}>
                <div style={{ color: 'var(--red)', fontWeight: 700, marginBottom: 4 }}>{f.action_title}</div>
                <div style={{ color: 'var(--text-secondary)', marginBottom: 6 }}>{f.narrative || f.outcome}</div>
                <div style={{ color: 'var(--red)', fontWeight: 700 }}>Penalty deducted: -${fmt(f.penalty)}</div>
                {f.consequences?.length > 0 && (
                  <div style={{ marginTop: 6, color: '#ff8c00', fontSize: '0.68rem' }}>
                    {f.consequences.map((c, j) => <div key={j}>• {c}</div>)}
                  </div>
                )}
                {f.delayed_risk && (
                  <div style={{ marginTop: 4, color: 'var(--gold)', fontSize: '0.68rem' }}>{f.delayed_risk}</div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Holdings */}
        {(Object.keys(holdings).length > 0 || goldOz > 0) && (
          <div className="card">
            <div className="card-title" style={{ marginBottom: 12 }}>// Holdings</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {Object.entries(holdings).map(([ticker, h]) => (
                <div key={ticker} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', background: 'var(--bg-2)', borderRadius: 8 }}>
                  <div>
                    <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--accent)', marginRight: 8 }}>{ticker}</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                      {(h.shares ?? 0).toFixed(2)} sh @ ${(h.current_price ?? 0).toFixed(2)}
                    </span>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', color: 'var(--text-primary)' }}>${fmt(h.current_value)}</div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: (h.unrealized_gain ?? 0) >= 0 ? 'var(--green)' : 'var(--red)' }}>
                      {(h.unrealized_gain ?? 0) >= 0 ? '+' : ''}${fmt(h.unrealized_gain)}
                    </div>
                  </div>
                </div>
              ))}
              {goldOz > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', background: 'var(--bg-2)', borderRadius: 8 }}>
                  <div>
                    <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--gold)', marginRight: 8 }}>GOLD</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--text-muted)' }}>{goldOz.toFixed(2)} oz @ ${fmt(goldPriceOz)}</span>
                  </div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', color: 'var(--text-primary)' }}>${fmt(goldOz * goldPriceOz)}</div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Life events */}
        {activeLifeEvents.length > 0 && (
          <div className="card" style={{ borderColor: lifeEventsBlocking ? 'var(--gold)' : 'var(--gold)44' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div className="card-title" style={{ color: 'var(--gold)', marginBottom: 0 }}>⚡ Life Events</div>
              {lifeEventsBlocking && (
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.62rem', color: 'var(--gold)', background: 'var(--gold-dim)', border: '1px solid var(--gold)44', borderRadius: 8, padding: '2px 10px' }}>
                  {unansweredEvents.length} unanswered
                </span>
              )}
            </div>
            {activeLifeEvents.map(ev => {
              const needsChoice = (ev.choices || []).length > 0;
              const isAnswered  = !!lifeEventResponses[ev.id];
              return (
                <div key={ev.id} style={{ marginBottom: 16, padding: 12, borderRadius: 10, background: needsChoice && !isAnswered ? 'rgba(251,191,36,0.05)' : 'transparent', border: needsChoice && !isAnswered ? '1px solid var(--gold)33' : '1px solid transparent' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, alignItems: 'center' }}>
                    <div style={{ fontWeight: 600 }}>{ev.title}</div>
                    {needsChoice && (
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.60rem', color: isAnswered ? 'var(--green)' : 'var(--gold)', background: isAnswered ? 'var(--green-dim)' : 'var(--gold-dim)', padding: '2px 8px', borderRadius: 6 }}>
                        {isAnswered ? '✓ Answered' : '⚠ Required'}
                      </span>
                    )}
                  </div>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.78rem', marginBottom: 8 }}>{ev.description}</div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: ev.financial_impact < 0 ? 'var(--red)' : 'var(--green)', marginBottom: 10 }}>
                    {ev.financial_impact < 0 ? '-' : '+'}${Math.abs(ev.financial_impact).toLocaleString()}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {(ev.choices || []).map(choice => (
                      <button key={choice.id} onClick={() => setLifeEventResponses(p => ({ ...p, [ev.id]: choice.id }))} style={{
                        background: lifeEventResponses[ev.id] === choice.id ? 'var(--accent-dim)' : 'var(--bg-2)',
                        border: `1px solid ${lifeEventResponses[ev.id] === choice.id ? 'var(--accent)' : 'var(--border)'}`,
                        borderRadius: 8, padding: '10px 14px', cursor: 'pointer', textAlign: 'left',
                      }}>
                        <div style={{ color: lifeEventResponses[ev.id] === choice.id ? 'var(--accent)' : 'var(--text-primary)', fontSize: '0.83rem', fontWeight: 500 }}>{choice.label}</div>
                        <div style={{ color: 'var(--text-muted)', fontSize: '0.7rem', marginTop: 2 }}>{choice.consequence}</div>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Grey Zone */}
        <div className="card" style={{ borderColor: 'var(--red)22' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <div className="card-title" style={{ color: 'var(--red)', marginBottom: 0 }}>// Grey Zone</div>
            <button className="btn btn-ghost btn-sm" onClick={() => setShowFraudPanel(p => !p)} style={{ fontSize: '0.7rem', color: 'var(--red)' }}>
              {showFraudPanel ? 'Hide' : 'Show'}
            </button>
          </div>
          {showFraudPanel && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem', fontStyle: 'italic', marginBottom: 4 }}>
                ⚠️ High audit risk. Educational purposes only.
              </div>
              {fraudActions.map(fa => (
                <button key={fa.id} onClick={() => setSelectedFraud(selectedFraud === fa.id ? null : fa.id)} style={{
                  background: selectedFraud === fa.id ? 'rgba(255,69,96,0.1)' : 'var(--bg-2)',
                  border: `1px solid ${selectedFraud === fa.id ? 'var(--red)' : 'var(--border)'}`,
                  borderRadius: 8, padding: '10px 14px', cursor: 'pointer', textAlign: 'left',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ color: 'var(--text-primary)', fontSize: '0.8rem', fontWeight: 500 }}>{fa.title}</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.62rem', color: riskColor(fa.risk_level), border: `1px solid ${riskColor(fa.risk_level)}44`, borderRadius: 4, padding: '2px 5px' }}>
                      {fa.risk_level?.toUpperCase()}
                    </span>
                  </div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.7rem', marginBottom: 4 }}>{fa.description}</div>
                  <div style={{ display: 'flex', gap: 16 }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--green)' }}>{fa.financial_benefit_hint}</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--red)' }}>{fa.audit_probability_hint}</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Submit */}
        <div className="card" style={{ borderColor: lifeEventsBlocking ? 'var(--gold)' : 'var(--green)22' }}>
          <div className="card-title" style={{ marginBottom: 10 }}>// Advance Quarter</div>

          {/* Life event reminder — blocks processing */}
          {lifeEventsBlocking && (
            <div style={{
              marginBottom: 14, padding: '12px 14px', borderRadius: 10,
              background: 'var(--gold-dim)', border: '1px solid var(--gold)55',
              display: 'flex', gap: 10, alignItems: 'flex-start',
            }}>
              <span style={{ fontSize: '1.2rem', flexShrink: 0 }}>⚠️</span>
              <div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.74rem', color: 'var(--gold)', fontWeight: 700, marginBottom: 3 }}>
                  Action Required — {unansweredEvents.length} Life Event{unansweredEvents.length !== 1 ? 's' : ''} Need{unansweredEvents.length === 1 ? 's' : ''} a Response
                </div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.66rem', color: 'var(--text-secondary)' }}>
                  {unansweredEvents.map(e => e.title).join(', ')} — scroll up and make a choice before processing.
                </div>
              </div>
            </div>
          )}

          <div style={{ color: 'var(--text-secondary)', fontSize: '0.76rem', marginBottom: 14 }}>
            {(actions.length + pendingActions.length) === 0 && !pendingScamResp ? 'No actions queued — will HOLD all positions this quarter.' : `${actions.length + pendingActions.length} action(s) queued${pendingScamResp ? ' + scam response' : ''} — all execute on Process Quarter.`}
            {selectedFraud && <span style={{ color: 'var(--red)' }}> + grey-zone action.</span>}
          </div>
          <button
            className={`btn w-full btn-lg ${lifeEventsBlocking ? 'btn-secondary' : 'btn-success'}`}
            onClick={handleSubmit}
            disabled={processing || lifeEventsBlocking}
            title={lifeEventsBlocking ? `Answer ${unansweredEvents.length} life event(s) first` : ''}
          >
            {lifeEventsBlocking
              ? `⚠️ Answer ${unansweredEvents.length} Life Event${unansweredEvents.length !== 1 ? 's' : ''} First`
              : processing
                ? <><span className="spinner" /> Processing…</>
                : `Process Quarter${actions.length + pendingActions.length > 0 ? ` (${actions.length + pendingActions.length} action${actions.length + pendingActions.length !== 1 ? 's' : ''})` : pendingScamResp ? ' — Scam Response' : ' — Hold'} →`
            }
          </button>
        </div>
      </div>
    </div>
  );
}
