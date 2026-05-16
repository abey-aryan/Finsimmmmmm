import React, { useState, useEffect } from 'react';
import { apiCall } from '../App';

const fmt = n => Math.abs(Math.round(n || 0)).toLocaleString();
const fmtD = n => (n >= 0 ? '+' : '-') + '$' + fmt(n);

const ASSET_TABS = [
  { id: 'stocks',      icon: '📈', label: 'Stocks' },
  { id: 'crypto',      icon: '₿',  label: 'Crypto' },
  { id: 'gold',        icon: '🥇', label: 'Gold' },
  { id: 'stop_loss',   icon: '🛡', label: 'Stop-Loss' },
];

function PriceTag({ change }) {
  if (change == null) return null;
  const up = change >= 0;
  return (
    <span style={{
      fontFamily: 'var(--font-mono)', fontSize: '0.60rem', fontWeight: 700,
      color: up ? 'var(--green)' : 'var(--red)',
      background: up ? 'var(--green-dim)' : 'var(--red-dim)',
      padding: '1px 6px', borderRadius: 6,
    }}>{up ? '▲' : '▼'} {Math.abs(change).toFixed(2)}%</span>
  );
}

// ── Stock market live prices grid ────────────────────────────────────────────
function StocksPanel({ livePf, simulationId, qr, initialState }) {
  const universe = livePf?.stock_universe ?? initialState?.stock_universe ?? {};
  const holdings = livePf?.holdings ?? livePf?.stock_holdings ?? qr?.portfolio?.stock_holdings ?? {};
  const prices   = livePf?.stock_prices ?? {};
  const priceChanges = qr?.market_conditions?.stock_price_changes ?? {};
  const cash = livePf?.cash ?? qr?.cash ?? 0;

  const [filter, setFilter] = useState('all');
  const sectors = ['all', ...new Set(Object.values(universe).map(s => s.sector).filter(Boolean))];

  const visible = Object.entries(universe).filter(([t, s]) =>
    filter === 'all' || s.sector === filter
  );

  return (
    <div>
      {/* Cash bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16, padding: '10px 16px', background: 'var(--surface)', borderRadius: 10, border: '1px solid var(--border)' }}>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--text-muted)' }}>AVAILABLE CASH</span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.95rem', fontWeight: 700, color: 'var(--accent)' }}>${fmt(cash)}</span>
        <div style={{ flex: 1 }} />
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--text-muted)' }}>Use ⚡ Decisions tab to trade</span>
      </div>

      {/* Sector filter */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 14, flexWrap: 'wrap' }}>
        {sectors.map(s => (
          <button key={s} onClick={() => setFilter(s)} style={{
            padding: '4px 12px', borderRadius: 20, cursor: 'pointer', border: 'none',
            fontFamily: 'var(--font-mono)', fontSize: '0.62rem', textTransform: 'uppercase',
            background: filter === s ? 'var(--accent)' : 'var(--surface-2)',
            color: filter === s ? '#0a0e27' : 'var(--text-muted)',
          }}>{s}</button>
        ))}
      </div>

      {/* Price grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 10 }}>
        {visible.map(([ticker, info]) => {
          const price = prices[ticker] ?? info.current_price ?? info.base_price ?? 0;
          const h = holdings[ticker];
          const owned = h?.shares ?? 0;
          const change = priceChanges[ticker] != null ? priceChanges[ticker] * 100 : null;
          const gainVal = owned > 0 && h ? owned * (price - (h.avg_cost ?? price)) : null;
          return (
            <div key={ticker} style={{
              background: 'var(--surface)', border: `1px solid ${owned > 0 ? 'rgba(34,211,238,0.25)' : 'var(--border)'}`,
              borderRadius: 10, padding: '12px 14px',
              boxShadow: owned > 0 ? '0 0 0 1px rgba(34,211,238,0.08)' : 'none',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                <div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: owned > 0 ? 'var(--accent)' : 'var(--text-primary)', fontSize: '0.9rem' }}>{ticker}</div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.58rem', color: 'var(--text-muted)' }}>{info.sector}</div>
                </div>
                <PriceTag change={change} />
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 4 }}>
                ${price.toFixed(2)}
              </div>
              {owned > 0 && (
                <div style={{ borderTop: '1px solid var(--border)', paddingTop: 6, marginTop: 4 }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.62rem', color: 'var(--text-muted)' }}>{owned.toFixed(2)} shares</div>
                  {gainVal != null && (
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.62rem', color: gainVal >= 0 ? 'var(--green)' : 'var(--red)', fontWeight: 700 }}>
                      {fmtD(gainVal)} unrealized
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Crypto panel ─────────────────────────────────────────────────────────────
const CRYPTO_META = {
  BTC:  { name: 'Bitcoin',    icon: '₿', color: '#f7931a' },
  ETH:  { name: 'Ethereum',   icon: 'Ξ', color: '#627eea' },
  SOL:  { name: 'Solana',     icon: '◎', color: '#9945ff' },
  DOGE: { name: 'Dogecoin',   icon: 'Ð', color: '#c2a633' },
  BNB:  { name: 'BNB',        icon: '⬡', color: '#f3ba2f' },
  ADA:  { name: 'Cardano',    icon: '₳', color: '#0033ad' },
};

function CryptoPanel({ livePf, qr, onAddToQueue, sharedQueue, onClearQueue }) {
  const cryptoPrices   = livePf?.crypto_prices   ?? {};
  const cryptoHoldings = livePf?.crypto_holdings  ?? {};
  const cash = livePf?.cash ?? qr?.cash ?? 0;

  const FALLBACK_PRICES = { BTC: 67000, ETH: 3200, SOL: 175, DOGE: 0.15, BNB: 590, ADA: 0.45 };
  const allCrypto = [...new Set([...Object.keys(FALLBACK_PRICES), ...Object.keys(cryptoPrices)])];

  const [selectedCoin, setSelectedCoin] = useState('BTC');
  const [action, setAction]   = useState('buy');
  const [amount, setAmount]   = useState('');

  const price  = cryptoPrices[selectedCoin] ?? FALLBACK_PRICES[selectedCoin] ?? 1;
  const heldCoins = cryptoHoldings[selectedCoin]?.coins ?? 0;
  const parsedAmt = parseFloat(amount) || 0;
  const coinsQty  = action === 'buy' ? parsedAmt / price : parsedAmt;
  const dollarVal = action === 'buy' ? parsedAmt : parsedAmt * price;

  // Queue items from shared queue belonging to crypto
  const myQueue = (sharedQueue || []).filter(a => a.action?.includes('crypto'));

  const addToQueue = () => {
    if (parsedAmt <= 0) return;
    if (action === 'sell' && coinsQty > heldCoins) { alert(`Only ${heldCoins.toFixed(6)} ${selectedCoin} held.`); return; }
    if (action === 'buy'  && parsedAmt > cash)      { alert(`Need $${parsedAmt.toLocaleString()} but only $${fmt(cash)} available.`); return; }
    onAddToQueue?.({ action: `${action}_crypto`, asset_type: 'other', ticker: selectedCoin, amount: dollarVal, coins: coinsQty });
    setAmount('');
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, alignItems: 'start' }}>
      {/* Left: price grid */}
      <div>
        <div style={{ padding: '10px 14px', background: 'var(--surface)', borderRadius: 10, border: '1px solid var(--border)', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.62rem', color: 'var(--text-muted)' }}>CASH</span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.9rem', fontWeight: 700, color: 'var(--accent)' }}>${fmt(cash)}</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {allCrypto.map(sym => {
            const meta  = CRYPTO_META[sym] || { name: sym, icon: '🪙', color: 'var(--accent)' };
            const p     = cryptoPrices[sym] ?? FALLBACK_PRICES[sym] ?? 0;
            const h     = cryptoHoldings[sym];
            const coins = h?.coins ?? 0;
            const val   = h?.current_value ?? coins * p;
            const active = selectedCoin === sym;
            return (
              <button key={sym} onClick={() => setSelectedCoin(sym)} style={{
                display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', borderRadius: 10,
                background: active ? `${meta.color}12` : 'var(--surface)',
                border: `1px solid ${active ? meta.color + '55' : 'var(--border)'}`,
                cursor: 'pointer', textAlign: 'left', width: '100%', transition: 'all 140ms',
              }}>
                <div style={{ width: 32, height: 32, borderRadius: '50%', background: meta.color + '22', border: `1px solid ${meta.color}44`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem', color: meta.color, fontWeight: 700, flexShrink: 0 }}>{meta.icon}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: active ? meta.color : 'var(--text-primary)', fontSize: '0.82rem' }}>{sym}</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-primary)' }}>${p >= 1 ? p.toFixed(2) : p.toFixed(6)}</span>
                  </div>
                  {coins > 0 && <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.60rem', color: 'var(--text-muted)', marginTop: 2 }}>{coins.toFixed(4)} {sym} · ${fmt(val)}</div>}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: trade panel */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="card">
          <div className="card-title" style={{ marginBottom: 16 }}>
            {CRYPTO_META[selectedCoin]?.icon} Trade {selectedCoin}
          </div>

          {/* Buy/Sell toggle */}
          <div style={{ display: 'flex', gap: 6, marginBottom: 14 }}>
            {['buy', 'sell'].map(a => (
              <button key={a} onClick={() => setAction(a)} style={{
                flex: 1, padding: '9px', borderRadius: 8, border: 'none', cursor: 'pointer',
                fontFamily: 'var(--font-mono)', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase',
                background: action === a ? (a === 'buy' ? 'var(--green)' : 'var(--red)') : 'var(--surface-2)',
                color: action === a ? '#0a0e27' : 'var(--text-muted)',
                transition: 'all 140ms',
              }}>{a === 'buy' ? '▲ Buy' : '▼ Sell'}</button>
            ))}
          </div>

          {/* Price info */}
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--text-muted)', marginBottom: 10 }}>
            1 {selectedCoin} = <span style={{ color: 'var(--accent)', fontWeight: 700 }}>${(cryptoPrices[selectedCoin] ?? FALLBACK_PRICES[selectedCoin] ?? 0).toFixed(2)}</span>
            {heldCoins > 0 && <span style={{ marginLeft: 10, color: 'var(--green)' }}>You hold {heldCoins.toFixed(4)} {selectedCoin}</span>}
          </div>

          {/* Amount input */}
          <div className="form-label">{action === 'buy' ? 'Amount in USD ($)' : `${selectedCoin} to sell`}</div>
          <input
            type="number" min="0"
            className="form-input"
            placeholder={action === 'buy' ? 'Dollar amount…' : `${selectedCoin} coins…`}
            value={amount}
            onChange={e => setAmount(e.target.value)}
            style={{ marginBottom: 10 }}
          />

          {/* Quick % buttons for sell */}
          {action === 'sell' && heldCoins > 0 && (
            <div style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
              {[0.25, 0.5, 0.75, 1].map(pct => (
                <button key={pct} onClick={() => setAmount((heldCoins * pct).toFixed(6))} style={{
                  flex: 1, padding: '5px', borderRadius: 6, border: '1px solid var(--border)', background: 'var(--bg-2)',
                  cursor: 'pointer', fontFamily: 'var(--font-mono)', fontSize: '0.60rem', color: 'var(--text-secondary)',
                }}>{pct * 100}%</button>
              ))}
            </div>
          )}

          {/* Preview */}
          {parsedAmt > 0 && (
            <div style={{ padding: '8px 12px', background: 'var(--bg-2)', borderRadius: 8, marginBottom: 12, fontFamily: 'var(--font-mono)', fontSize: '0.70rem' }}>
              {action === 'buy'
                ? <><span style={{ color: 'var(--text-muted)' }}>You get: </span><span style={{ color: 'var(--accent)', fontWeight: 700 }}>{coinsQty.toFixed(6)} {selectedCoin}</span> <span style={{ color: parsedAmt <= cash ? 'var(--green)' : 'var(--red)', marginLeft: 8 }}>{parsedAmt <= cash ? '✓ OK' : '✗ Insufficient cash'}</span></>
                : <><span style={{ color: 'var(--text-muted)' }}>You receive: </span><span style={{ color: 'var(--green)', fontWeight: 700 }}>${fmt(dollarVal)}</span> <span style={{ color: coinsQty <= heldCoins ? 'var(--green)' : 'var(--red)', marginLeft: 8 }}>{coinsQty <= heldCoins ? '✓ OK' : '✗ Insufficient holdings'}</span></>
              }
            </div>
          )}

          <button className={`btn w-full ${action === 'buy' ? 'btn-success' : 'btn-danger'}`} onClick={addToQueue} disabled={parsedAmt <= 0}>
            + Add to Queue
          </button>
        </div>

        {/* Trade queue from shared Decisions queue */}
        {myQueue.length > 0 && (
          <div className="card" style={{ borderColor: 'var(--accent)44' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <div className="card-title" style={{ margin: 0 }}>Queued ({myQueue.length}) — executes via Decisions</div>
              <button onClick={onClearQueue} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '0.7rem', fontFamily: 'var(--font-mono)' }}>Clear all</button>
            </div>
            {myQueue.map((q, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 10px', background: 'var(--bg-2)', borderRadius: 8, marginBottom: 5, borderLeft: `3px solid ${q.action.includes('buy') ? 'var(--green)' : 'var(--red)'}`, fontFamily: 'var(--font-mono)', fontSize: '0.68rem' }}>
                <span><span style={{ color: q.action.includes('buy') ? 'var(--green)' : 'var(--red)', fontWeight: 700 }}>{q.action.includes('buy') ? 'BUY' : 'SELL'}</span> <span style={{ color: 'var(--accent)' }}>{q.ticker}</span> {q.coins?.toFixed(4)} coins (${fmt(q.amount)})</span>
              </div>
            ))}
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.60rem', color: 'var(--accent)', marginTop: 6, textAlign: 'center' }}>→ Switch to ⚡ Decisions to process</div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Gold panel ────────────────────────────────────────────────────────────────
function GoldPanel({ livePf, qr }) {
  const goldOz    = livePf?.gold_oz ?? qr?.portfolio?.gold_oz ?? 0;
  const goldPrice = livePf?.gold_price_per_oz ?? qr?.portfolio?.gold_price_per_oz ?? 1950;
  const goldValue = goldOz * goldPrice;
  const cash      = livePf?.cash ?? qr?.cash ?? 0;

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
      {/* Gold position */}
      <div className="card" style={{ borderColor: 'var(--gold)44' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 20 }}>
          <div style={{ width: 52, height: 52, borderRadius: '50%', background: 'var(--gold-dim)', border: '2px solid var(--gold)44', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.8rem' }}>🥇</div>
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.1rem' }}>Gold</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--text-muted)' }}>Safe-haven asset</div>
          </div>
        </div>
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.6rem', color: 'var(--text-muted)', marginBottom: 4 }}>SPOT PRICE</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '2rem', fontWeight: 800, color: 'var(--gold)' }}>${fmt(goldPrice)}<span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>/oz</span></div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          {[
            { label: 'Holdings', val: `${goldOz.toFixed(2)} oz` },
            { label: 'Value', val: `$${fmt(goldValue)}` },
            { label: 'Cash', val: `$${fmt(cash)}` },
            { label: 'Can Buy', val: `${(cash / goldPrice).toFixed(2)} oz` },
          ].map(item => (
            <div key={item.label} style={{ background: 'var(--bg-2)', borderRadius: 8, padding: '10px 12px' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.58rem', color: 'var(--text-muted)', marginBottom: 4 }}>{item.label}</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.9rem', fontWeight: 700, color: 'var(--gold)' }}>{item.val}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Info */}
      <div className="card">
        <div className="card-title" style={{ marginBottom: 14, color: 'var(--gold)' }}>Why Gold?</div>
        {[
          { icon: '🛡', title: 'Inflation Hedge', desc: 'Gold holds value when inflation erodes cash purchasing power.' },
          { icon: '📉', title: 'Crash Protection', desc: 'Gold typically rises during equity market crashes and recessions.' },
          { icon: '🌍', title: 'Global Reserve', desc: 'Central banks hold gold as a reserve asset worldwide.' },
          { icon: '💎', title: 'Finite Supply', desc: 'Unlike fiat currency, gold supply is physically limited.' },
        ].map(item => (
          <div key={item.title} style={{ display: 'flex', gap: 12, marginBottom: 12, padding: '10px 12px', background: 'var(--bg-2)', borderRadius: 8 }}>
            <span style={{ fontSize: '1.2rem' }}>{item.icon}</span>
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.84rem', marginBottom: 2 }}>{item.title}</div>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>{item.desc}</div>
            </div>
          </div>
        ))}
        <div style={{ marginTop: 10, padding: '10px 14px', background: 'var(--gold-dim)', borderRadius: 8, fontFamily: 'var(--font-mono)', fontSize: '0.70rem', color: 'var(--gold)' }}>
          💡 Buy/sell gold in ⚡ Decisions → Asset: Gold
        </div>
      </div>
    </div>
  );
}

// ── Stop-loss panel ───────────────────────────────────────────────────────────
function StopLossPanel({ livePf, qr, initialState, stopLossOrders, setStopLossOrders, notify }) {
  const [selectedStock, setSelectedStock] = useState('');
  const [dropPercent, setDropPercent] = useState(10);

  const holdings = livePf?.holdings ?? livePf?.stock_holdings ?? qr?.portfolio?.stock_holdings ?? initialState?.initial_portfolio?.stock_holdings ?? {};
  const prices   = livePf?.stock_prices ?? {};

  const handleCreate = () => {
    if (!selectedStock) return;
    const price = prices[selectedStock] ?? holdings[selectedStock]?.current_price ?? 0;
    const trigger = price * (1 - dropPercent / 100);
    setStopLossOrders(prev => ({ ...prev, [selectedStock]: { trigger, price } }));
    notify?.(`🛡 Stop-loss set: ${selectedStock} triggers at $${trigger.toFixed(2)}`, 'info');
  };

  const currentPrice = selectedStock ? (prices[selectedStock] ?? holdings[selectedStock]?.current_price ?? 0) : 0;

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
      <div className="card">
        <div className="card-title" style={{ marginBottom: 18 }}>🛡 Create Stop-Loss</div>
        <div style={{ marginBottom: 14 }}>
          <div className="form-label">Select Stock</div>
          <select value={selectedStock} onChange={e => setSelectedStock(e.target.value)} className="form-input">
            <option value="">— Choose a ticker —</option>
            {Object.entries(holdings).map(([ticker, h]) => (
              <option key={ticker} value={ticker}>
                {ticker} · {(h?.shares ?? 0).toFixed(2)} sh @ ${(prices[ticker] ?? h?.current_price ?? 0).toFixed(2)}
              </option>
            ))}
          </select>
          {Object.keys(holdings).length === 0 && (
            <div style={{ marginTop: 6, fontSize: '0.72rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
              No stock holdings yet. Buy stocks in ⚡ Decisions first.
            </div>
          )}
        </div>
        <div style={{ marginBottom: 14 }}>
          <div className="form-label">Trigger Drop %</div>
          <div style={{ display: 'flex', gap: 6 }}>
            {[5, 10, 15, 20, 25].map(p => (
              <button key={p} onClick={() => setDropPercent(p)} style={{
                flex: 1, padding: '8px 4px', borderRadius: 8, cursor: 'pointer',
                fontFamily: 'var(--font-mono)', fontSize: '0.7rem',
                background: dropPercent === p ? 'rgba(248,113,113,0.15)' : 'var(--bg-2)',
                border: `1px solid ${dropPercent === p ? 'var(--red)' : 'var(--border)'}`,
                color: dropPercent === p ? 'var(--red)' : 'var(--text-secondary)',
              }}>{p}%</button>
            ))}
          </div>
        </div>
        {selectedStock && currentPrice > 0 && (
          <div style={{ padding: '10px 14px', background: 'rgba(248,113,113,0.06)', borderRadius: 8, marginBottom: 14, fontFamily: 'var(--font-mono)', fontSize: '0.74rem' }}>
            <div style={{ color: 'var(--text-muted)', marginBottom: 4 }}>Preview</div>
            <div>Current: <span style={{ color: 'var(--accent)' }}>${currentPrice.toFixed(2)}</span></div>
            <div>Triggers at: <span style={{ color: 'var(--red)', fontWeight: 700 }}>${(currentPrice * (1 - dropPercent / 100)).toFixed(2)}</span> (−{dropPercent}%)</div>
          </div>
        )}
        <button className="btn btn-danger w-full" onClick={handleCreate} disabled={!selectedStock}>Set Stop-Loss Order</button>
      </div>

      <div className="card">
        <div className="card-title" style={{ marginBottom: 14 }}>✓ Active Orders ({Object.keys(stopLossOrders).length})</div>
        {Object.keys(stopLossOrders).length === 0 ? (
          <div style={{ textAlign: 'center', padding: '32px 0', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: '0.74rem', border: '1px dashed var(--border)', borderRadius: 10 }}>No active orders</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {Object.entries(stopLossOrders).map(([ticker, { trigger, price }]) => (
              <div key={ticker} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px', background: 'var(--bg-2)', borderRadius: 10, borderLeft: '3px solid var(--red)' }}>
                <div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--accent)' }}>{ticker}</div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.62rem', color: 'var(--text-muted)' }}>
                    Triggers ≤ <span style={{ color: 'var(--red)' }}>${trigger.toFixed(2)}</span>
                    {price > 0 && <span> · set from ${price.toFixed(2)}</span>}
                  </div>
                </div>
                <button onClick={() => setStopLossOrders(prev => { const c = { ...prev }; delete c[ticker]; return c; })}
                  style={{ background: 'rgba(248,113,113,0.12)', border: '1px solid rgba(248,113,113,0.3)', borderRadius: 6, padding: '4px 10px', cursor: 'pointer', color: 'var(--red)', fontFamily: 'var(--font-mono)', fontSize: '0.65rem' }}>
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}
        <div style={{ marginTop: 12, padding: '10px 14px', background: 'var(--gold-dim)', borderRadius: 8, fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--text-secondary)' }}>
          💡 Orders auto-trigger when live prices are polled every 10s
        </div>
      </div>
    </div>
  );
}

// ── Main export ───────────────────────────────────────────────────────────────
export default function TradePanel({ simulationId, livePf, qr, initialState, stopLossOrders, setStopLossOrders, notify, onProcessQuarter, processing, sharedQueue, onAddToQueue, onRemoveFromQueue, onClearQueue }) {
  const [assetTab, setAssetTab] = useState('stocks');

  return (
    <div>
      {/* Asset type tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 20, background: 'var(--surface)', borderRadius: 10, padding: 4, border: '1px solid var(--border)', width: 'fit-content' }}>
        {ASSET_TABS.map(t => {
          const active = assetTab === t.id;
          return (
            <button key={t.id} onClick={() => setAssetTab(t.id)} style={{
              padding: '8px 18px', borderRadius: 8, cursor: 'pointer', border: 'none', whiteSpace: 'nowrap',
              background: active ? 'var(--accent)' : 'transparent',
              color: active ? '#0a0e27' : 'var(--text-muted)',
              fontFamily: 'var(--font-mono)', fontSize: '0.72rem', fontWeight: active ? 700 : 400,
              transition: 'all 150ms',
            }}>
              {t.icon} {t.label}
            </button>
          );
        })}
      </div>

      {assetTab === 'stocks'    && <StocksPanel   livePf={livePf} qr={qr} initialState={initialState} simulationId={simulationId} />}
      {assetTab === 'crypto'    && <CryptoPanel   livePf={livePf} qr={qr} onAddToQueue={onAddToQueue} sharedQueue={sharedQueue} onClearQueue={onClearQueue} />}
      {assetTab === 'gold'      && <GoldPanel      livePf={livePf} qr={qr} />}
      {assetTab === 'stop_loss' && <StopLossPanel  livePf={livePf} qr={qr} initialState={initialState} stopLossOrders={stopLossOrders} setStopLossOrders={setStopLossOrders} notify={notify} />}
    </div>
  );
}
