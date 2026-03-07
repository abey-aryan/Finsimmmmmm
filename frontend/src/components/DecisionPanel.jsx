import React, { useState, useEffect } from 'react';
import { apiCall } from '../App';

const SENTIMENT_COLORS = {
  crash: 'var(--red)', bear: '#ff8c00', neutral: 'var(--text-secondary)',
  bull: 'var(--green)', boom: '#00ffaa',
};

export default function DecisionPanel({ simulationId, quarterResult, pendingLifeEvents, onProcessQuarter, processing }) {
  const [actions, setActions] = useState([]);
  const [lifeEventResponses, setLifeEventResponses] = useState({});
  const [fraudActions, setFraudActions] = useState([]);
  const [selectedFraud, setSelectedFraud] = useState(null);
  const [showFraudPanel, setShowFraudPanel] = useState(false);
  const [activeLifeEvents, setActiveLifeEvents] = useState(pendingLifeEvents || []);
  const [liveStocks, setLiveStocks] = useState(null);

  // action builder state
  const [actionType, setActionType] = useState('buy');
  const [assetType, setAssetType] = useState('stocks');
  const [selectedTicker, setSelectedTicker] = useState('AAPL');
  const [inputMode, setInputMode] = useState('shares'); // 'shares' | 'dollars'
  const [inputValue, setInputValue] = useState('');

  useEffect(() => { setActiveLifeEvents(pendingLifeEvents || []); }, [pendingLifeEvents]);
  useEffect(() => {
    apiCall('/fraud/actions')
      .then(d => setFraudActions(d.fraud_actions || []))
      .catch(e => console.error('Failed to load fraud actions:', e));
  }, []);

  useEffect(() => {
    if (!simulationId) return;
    const fetchStocks = () => {
      apiCall(`/simulation/${simulationId}/stocks`).then(d => setLiveStocks(d)).catch(() => {});
    };
    fetchStocks();
    const interval = setInterval(fetchStocks, 15000); // refresh every 15s
    return () => clearInterval(interval);
  }, [simulationId]);

  const sentiment = quarterResult?.market_conditions?.sentiment || 'neutral';
  const portfolio = quarterResult?.portfolio || liveStocks;
  const holdings = liveStocks?.holdings || portfolio?.stock_holdings || {};
  const stockUniverse = liveStocks?.stock_universe || {};
  const goldPriceOz = liveStocks?.gold_price_per_oz || 1950;
  const goldOz = portfolio?.gold_oz || 0;
  const availableCash = portfolio?.cash || 0;

  const currentPrice = assetType === 'gold'
    ? goldPriceOz
    : (liveStocks?.stock_prices?.[selectedTicker] || stockUniverse[selectedTicker]?.current_price || 0);

  const sharesOwned = assetType === 'stocks'
    ? (holdings[selectedTicker]?.shares || 0)
    : goldOz;

  // Compute what the input means
  const parsedInput = parseFloat(inputValue) || 0;
  const sharesFromInput = inputMode === 'shares' ? parsedInput : Math.floor(parsedInput / currentPrice);
  const dollarValue = inputMode === 'shares' ? parsedInput * currentPrice : parsedInput;

  const maxBuyShares = currentPrice > 0 ? Math.floor(availableCash / currentPrice) : 0;

  const addAction = () => {
    if (actionType === 'hold') {
      setActions(p => [...p, { action: 'hold', asset_type: 'stocks', amount: 0 }]);
      setInputValue('');
      return;
    }
    if (actionType === 'take_loan' || actionType === 'repay_debt') {
      const dollars = parseFloat(inputValue);
      if (!dollars || dollars <= 0) return;
      setActions(p => [...p, { action: actionType, asset_type: 'debt', amount: dollars }]);
      setInputValue('');
      return;
    }

    if (assetType === 'other') {
      const dollars = parseFloat(inputValue);
      if (!dollars || dollars <= 0) return;
      setActions(p => [...p, { action: actionType, asset_type: 'other', amount: dollars }]);
      setInputValue('');
      return;
    }

    if (sharesFromInput <= 0) return;
    if (actionType === 'sell' && sharesFromInput > sharesOwned) {
      alert(`You only own ${sharesOwned.toFixed(4)} ${assetType === 'gold' ? 'oz' : 'shares'}`);
      return;
    }

    const newAction = {
      action: actionType,
      asset_type: assetType,
      amount: dollarValue,
      ticker: assetType === 'stocks' ? selectedTicker : undefined,
      shares: sharesFromInput,
    };
    setActions(p => [...p, newAction]);
    setInputValue('');
  };

  const removeAction = idx => setActions(p => p.filter((_, i) => i !== idx));

  const handleSubmit = () => {
    const actionsToSend = actions.length > 0 ? actions : [{ action: 'hold', asset_type: 'stocks', amount: 0 }];
    onProcessQuarter(actionsToSend, lifeEventResponses, selectedFraud ? { action_id: selectedFraud } : null);
    setActions([]);
    setSelectedFraud(null);
  };

  const riskColor = r => r === 'very_high' ? 'var(--red)' : r === 'high' ? '#ff8c00' : r === 'medium' ? 'var(--gold)' : '#84cc16';

  const fmt = n => n?.toLocaleString(undefined, { maximumFractionDigits: 2 }) || '0';
  const fmtPct = n => n >= 0 ? `+${n.toFixed(2)}%` : `${n.toFixed(2)}%`;

  return (
    <div className="fade-in" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>

      {/* ── LEFT: Action Builder ── */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

        {/* Market context banner */}
        <div className="card" style={{ padding: '12px 16px', borderColor: `${SENTIMENT_COLORS[sentiment]}44` }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--text-muted)' }}>MARKET</div>
            <span style={{ color: SENTIMENT_COLORS[sentiment], fontFamily: 'var(--font-mono)', fontSize: '0.8rem', fontWeight: 700 }}>
              {sentiment.toUpperCase()}
            </span>
          </div>
          <div style={{ display: 'flex', gap: 20, marginTop: 6 }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem' }}>
              <span style={{ color: 'var(--text-muted)' }}>CASH </span>
              <span style={{ color: 'var(--accent)' }}>${fmt(availableCash)}</span>
            </div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem' }}>
              <span style={{ color: 'var(--text-muted)' }}>GOLD </span>
              <span style={{ color: 'var(--gold)' }}>{goldOz.toFixed(2)}oz @ ${fmt(goldPriceOz)}</span>
            </div>
          </div>
        </div>

        {/* Action builder card */}
        <div className="card">
          <div className="card-title" style={{ marginBottom: 16 }}>// Build Action</div>

          {/* Action type */}
          <div style={{ marginBottom: 14 }}>
            <div className="form-label">Action</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 6 }}>
              {['buy', 'sell', 'hold', 'take_loan', 'repay_debt'].map(a => (
                <button key={a} onClick={() => setActionType(a)} style={{
                  background: actionType === a ? 'var(--accent-dim)' : 'var(--bg-2)',
                  border: `1px solid ${actionType === a ? 'var(--accent)' : 'var(--border)'}`,
                  borderRadius: 8, padding: '7px 4px', cursor: 'pointer',
                  color: actionType === a ? 'var(--accent)' : 'var(--text-secondary)',
                  fontFamily: 'var(--font-mono)', fontSize: '0.65rem', textTransform: 'uppercase',
                }}>{a.replace('_', ' ')}</button>
              ))}
            </div>
          </div>

          {/* Asset selector */}
          {!['hold', 'take_loan', 'repay_debt'].includes(actionType) && (
            <div style={{ marginBottom: 14 }}>
              <div className="form-label">Asset Type</div>
              <div style={{ display: 'flex', gap: 8 }}>
                {[
                  { v: 'stocks', label: '📈 Stocks', color: 'var(--green)' },
                  { v: 'gold', label: '🥇 Gold', color: 'var(--gold)' },
                  { v: 'other', label: '🏗️ Alternatives', color: 'var(--purple)' },
                ].map(({ v, label, color }) => (
                  <button key={v} onClick={() => setAssetType(v)} style={{
                    flex: 1, background: assetType === v ? `${color}22` : 'var(--bg-2)',
                    border: `1px solid ${assetType === v ? color : 'var(--border)'}`,
                    borderRadius: 8, padding: '8px', cursor: 'pointer',
                    color: assetType === v ? color : 'var(--text-secondary)',
                    fontFamily: 'var(--font-mono)', fontSize: '0.7rem',
                  }}>{label}</button>
                ))}
              </div>
            </div>
          )}

          {/* Ticker selector for stocks */}
          {assetType === 'stocks' && !['hold', 'take_loan', 'repay_debt'].includes(actionType) && (
            <div style={{ marginBottom: 14 }}>
              <div className="form-label">
                Select Stock
                {selectedTicker && currentPrice > 0 && (
                  <span style={{ color: 'var(--accent)', marginLeft: 8, fontFamily: 'var(--font-mono)', fontSize: '0.72rem' }}>
                    ${currentPrice.toFixed(2)}/share
                  </span>
                )}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 6 }}>
                {Object.entries(stockUniverse).map(([ticker, info]) => {
                  const owned = holdings[ticker]?.shares || 0;
                  const price = info.current_price || info.base_price;
                  const change = quarterResult?.market_conditions?.stock_price_changes?.[ticker] || 0;
                  return (
                    <button key={ticker} onClick={() => setSelectedTicker(ticker)}
                      title={`${info.name} | ${info.sector} | ${owned > 0 ? `${owned} shares` : 'not owned'}`}
                      style={{
                        background: selectedTicker === ticker ? 'var(--accent-dim)' : owned > 0 ? 'rgba(0,212,255,0.05)' : 'var(--bg-2)',
                        border: `1px solid ${selectedTicker === ticker ? 'var(--accent)' : owned > 0 ? 'var(--accent)44' : 'var(--border)'}`,
                        borderRadius: 8, padding: '6px 4px', cursor: 'pointer', textAlign: 'center',
                      }}>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: selectedTicker === ticker ? 'var(--accent)' : 'var(--text-primary)', fontWeight: 600 }}>{ticker}</div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.62rem', color: 'var(--text-muted)' }}>${price?.toFixed(0)}</div>
                      {owned > 0 && <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.6rem', color: 'var(--green)' }}>{owned.toFixed(1)}sh</div>}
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
                <div className="form-label" style={{ marginBottom: 0 }}>Amount</div>
                {assetType === 'stocks' && (
                  <div style={{ display: 'flex', gap: 4 }}>
                    {['shares', 'dollars'].map(m => (
                      <button key={m} onClick={() => setInputMode(m)} style={{
                        background: inputMode === m ? 'var(--accent-dim)' : 'var(--bg-2)',
                        border: `1px solid ${inputMode === m ? 'var(--accent)' : 'var(--border)'}`,
                        borderRadius: 6, padding: '3px 8px', cursor: 'pointer',
                        color: inputMode === m ? 'var(--accent)' : 'var(--text-muted)',
                        fontFamily: 'var(--font-mono)', fontSize: '0.65rem',
                      }}>{m}</button>
                    ))}
                  </div>
                )}
              </div>
              <input className="form-input" type="number" min="0"
                placeholder={
                  assetType === 'gold' ? 'Oz of gold...' :
                  assetType === 'other' ? 'Dollar amount...' :
                  inputMode === 'shares' ? 'Number of shares...' : 'Dollar amount...'
                }
                value={inputValue}
                onChange={e => setInputValue(e.target.value)}
              />
              {/* Live calculation preview */}
              {parsedInput > 0 && assetType === 'stocks' && currentPrice > 0 && (
                <div style={{ marginTop: 6, padding: '8px 12px', background: 'var(--bg-2)', borderRadius: 8, fontFamily: 'var(--font-mono)', fontSize: '0.72rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <span>
                      {inputMode === 'shares'
                        ? <><span style={{ color: 'var(--text-muted)' }}>Cost: </span><span style={{ color: 'var(--accent)' }}>${(parsedInput * currentPrice).toLocaleString(undefined, {maximumFractionDigits: 0})}</span></>
                        : <><span style={{ color: 'var(--text-muted)' }}>Shares: </span><span style={{ color: 'var(--accent)' }}>{Math.floor(parsedInput / currentPrice)}</span></>
                      }
                    </span>
                    {actionType === 'buy' && (
                      <span style={{ color: availableCash >= dollarValue ? 'var(--green)' : 'var(--red)' }}>
                        {availableCash >= dollarValue ? '✓ Sufficient' : '✗ Insufficient'}
                      </span>
                    )}
                  </div>
                  {actionType === 'buy' && (
                    <div style={{ color: 'var(--text-secondary)', fontSize: '0.68rem', paddingTop: 6, borderTop: '1px solid var(--border)' }}>
                      <div style={{ marginBottom: 4 }}>
                        <span style={{ color: 'var(--text-muted)' }}>Current cash: </span>
                        <span style={{ color: 'var(--accent)' }}>${availableCash.toLocaleString(undefined, {maximumFractionDigits: 0})}</span>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-muted)' }}>Cash after: </span>
                        <span style={{ color: availableCash >= dollarValue ? 'var(--green)' : 'var(--red)' }}>
                          ${Math.max(0, availableCash - dollarValue).toLocaleString(undefined, {maximumFractionDigits: 0})}
                        </span>
                      </div>
                    </div>
                  )}
                  {actionType === 'sell' && assetType === 'stocks' && (
                    <span style={{ color: sharesFromInput <= sharesOwned ? 'var(--green)' : 'var(--red)' }}>
                      {sharesFromInput <= sharesOwned ? `✓ Own ${sharesOwned.toFixed(2)}` : `✗ Only own ${sharesOwned.toFixed(2)}`}
                    </span>
                  )}
                </div>
              )}
              {/* Quick fill buttons */}
              {actionType === 'sell' && assetType === 'stocks' && sharesOwned > 0 && (
                <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                  {[0.25, 0.5, 0.75, 1.0].map(pct => (
                    <button key={pct} onClick={() => {
                      const s = Math.floor(sharesOwned * pct * 100) / 100;
                      setInputMode('shares');
                      setInputValue(s.toString());
                    }} style={{
                      flex: 1, background: 'var(--bg-2)', border: '1px solid var(--border)',
                      borderRadius: 6, padding: '4px', cursor: 'pointer', color: 'var(--text-secondary)',
                      fontFamily: 'var(--font-mono)', fontSize: '0.65rem',
                    }}>{pct * 100}%</button>
                  ))}
                </div>
              )}
              {actionType === 'buy' && assetType === 'stocks' && maxBuyShares > 0 && (
                <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                  {[0.1, 0.25, 0.5, 1.0].map(pct => (
                    <button key={pct} onClick={() => {
                      const s = Math.floor(maxBuyShares * pct);
                      setInputMode('shares');
                      setInputValue(s.toString());
                    }} style={{
                      flex: 1, background: 'var(--bg-2)', border: '1px solid var(--border)',
                      borderRadius: 6, padding: '4px', cursor: 'pointer', color: 'var(--text-secondary)',
                      fontFamily: 'var(--font-mono)', fontSize: '0.65rem',
                    }}>{pct * 100}% cash</button>
                  ))}
                </div>
              )}
            </div>
          )}

          <button className="btn btn-secondary w-full" onClick={addAction}>+ Add to Queue</button>
        </div>

        {/* Action Queue */}
        {actions.length > 0 && (
          <div className="card">
            <div className="card-title" style={{ marginBottom: 12 }}>// Queue ({actions.length})</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {actions.map((a, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', background: 'var(--bg-2)', borderRadius: 8 }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem' }}>
                    <span style={{ color: a.action === 'buy' ? 'var(--green)' : a.action === 'sell' ? 'var(--red)' : 'var(--accent)', textTransform: 'uppercase', marginRight: 8, fontWeight: 700 }}>{a.action}</span>
                    {a.ticker && <span style={{ color: 'var(--accent)', marginRight: 6 }}>{a.ticker}</span>}
                    {a.shares && <span style={{ color: 'var(--text-primary)', marginRight: 4 }}>{a.shares} shares</span>}
                    {a.amount > 0 && <span style={{ color: 'var(--text-muted)' }}>(${a.amount.toLocaleString(undefined, {maximumFractionDigits:0})})</span>}
                  </div>
                  <button onClick={() => removeAction(i)} style={{ background: 'none', border: 'none', color: 'var(--red)', cursor: 'pointer', fontSize: '1.1rem', lineHeight: 1 }}>×</button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ── RIGHT: Holdings + Life Events + Fraud + Submit ── */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

        {/* Live Holdings */}
        {Object.keys(holdings).length > 0 && (
          <div className="card">
            <div className="card-title" style={{ marginBottom: 12 }}>// Current Holdings</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {Object.entries(holdings).map(([ticker, h]) => (
                <div key={ticker} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', background: 'var(--bg-2)', borderRadius: 8 }}>
                  <div>
                    <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--accent)', marginRight: 8 }}>{ticker}</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--text-muted)' }}>{h.shares?.toFixed(2) || 0} shares</span>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: 'var(--text-primary)' }}>
                      ${(h.current_value || 0).toLocaleString(undefined, {maximumFractionDigits:0})}
                    </div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: (h.unrealized_gain || 0) >= 0 ? 'var(--green)' : 'var(--red)' }}>
                      {(h.unrealized_gain || 0) >= 0 ? '+' : ''}${(h.unrealized_gain || 0).toLocaleString(undefined, {maximumFractionDigits:0})}
                    </div>
                  </div>
                </div>
              ))}
              {goldOz > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', background: 'var(--bg-2)', borderRadius: 8 }}>
                  <div>
                    <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--gold)', marginRight: 8 }}>GOLD</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--text-muted)' }}>{goldOz.toFixed(2)} oz</span>
                  </div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: 'var(--text-primary)' }}>
                    ${(goldOz * goldPriceOz).toLocaleString(undefined, {maximumFractionDigits:0})}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Life Events */}
        {activeLifeEvents.length > 0 && (
          <div className="card" style={{ borderColor: 'var(--gold)44' }}>
            <div className="card-title" style={{ marginBottom: 16, color: 'var(--gold)' }}>⚡ Life Events</div>
            {activeLifeEvents.map(ev => (
              <div key={ev.id} style={{ marginBottom: 16 }}>
                <div style={{ fontWeight: 600, marginBottom: 4 }}>{ev.title}</div>
                <div style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', marginBottom: 8 }}>{ev.description}</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.82rem', color: ev.financial_impact < 0 ? 'var(--red)' : 'var(--green)', marginBottom: 10 }}>
                  {ev.financial_impact < 0 ? '-' : '+'}${Math.abs(ev.financial_impact).toLocaleString()}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {(ev.choices || []).map(choice => (
                    <button key={choice.id} onClick={() => setLifeEventResponses(p => ({ ...p, [ev.id]: choice.id }))} style={{
                      background: lifeEventResponses[ev.id] === choice.id ? 'var(--accent-dim)' : 'var(--bg-2)',
                      border: `1px solid ${lifeEventResponses[ev.id] === choice.id ? 'var(--accent)' : 'var(--border)'}`,
                      borderRadius: 8, padding: '10px 14px', cursor: 'pointer', textAlign: 'left',
                    }}>
                      <div style={{ color: lifeEventResponses[ev.id] === choice.id ? 'var(--accent)' : 'var(--text-primary)', fontSize: '0.85rem', fontWeight: 500 }}>{choice.label}</div>
                      <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem', marginTop: 2 }}>{choice.consequence}</div>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Grey Zone */}
        <div className="card" style={{ borderColor: 'var(--red)22' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <div className="card-title" style={{ color: 'var(--red)', marginBottom: 0 }}>// Grey Zone</div>
            <button className="btn btn-ghost btn-sm" onClick={() => setShowFraudPanel(p => !p)} style={{ fontSize: '0.72rem', color: 'var(--red)' }}>
              {showFraudPanel ? 'Hide' : 'Show'}
            </button>
          </div>
          {showFraudPanel && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', fontStyle: 'italic', marginBottom: 4 }}>
                ⚠️ High audit risk. Educational purposes only.
              </div>
              {fraudActions.map(fa => (
                <button key={fa.id} onClick={() => setSelectedFraud(selectedFraud === fa.id ? null : fa.id)} style={{
                  background: selectedFraud === fa.id ? 'rgba(255,69,96,0.1)' : 'var(--bg-2)',
                  border: `1px solid ${selectedFraud === fa.id ? 'var(--red)' : 'var(--border)'}`,
                  borderRadius: 8, padding: '10px 14px', cursor: 'pointer', textAlign: 'left',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ color: 'var(--text-primary)', fontSize: '0.82rem', fontWeight: 500 }}>{fa.title}</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: riskColor(fa.risk_level), border: `1px solid ${riskColor(fa.risk_level)}44`, borderRadius: 4, padding: '2px 5px' }}>
                      {fa.risk_level?.toUpperCase()}
                    </span>
                  </div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>{fa.description}</div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Submit */}
        <div className="card" style={{ borderColor: 'var(--green)22' }}>
          <div className="card-title" style={{ marginBottom: 10 }}>// Advance Quarter</div>
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.78rem', marginBottom: 14 }}>
            {actions.length === 0 ? 'No actions — will HOLD all positions.' : `${actions.length} action(s) queued.`}
            {selectedFraud && <span style={{ color: 'var(--red)' }}> + grey-zone action.</span>}
          </div>
          <button className="btn btn-success w-full btn-lg" onClick={handleSubmit} disabled={processing}>
            {processing ? <><span className="spinner" /> Processing…</> : 'Process Quarter →'}
          </button>
        </div>
      </div>
    </div>
  );
}
