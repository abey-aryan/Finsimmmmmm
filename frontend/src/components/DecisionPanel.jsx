import React, { useState, useEffect } from 'react';
import { apiCall } from '../App';

const ASSET_TYPES = [
  { value: 'stocks', label: '📈 Stocks', color: 'var(--green)' },
  { value: 'gold', label: '🥇 Gold', color: 'var(--gold)' },
  { value: 'other', label: '🏗️ Alternative Assets', color: 'var(--purple)' },
];

const QUICK_AMOUNTS = [5000, 10000, 25000, 50000];

export default function DecisionPanel({ simulationId, quarterResult, pendingLifeEvents, onProcessQuarter, processing }) {
  const [actions, setActions] = useState([]);
  const [lifeEventResponses, setLifeEventResponses] = useState({});
  const [fraudActions, setFraudActions] = useState([]);
  const [selectedFraud, setSelectedFraud] = useState(null);
  const [showFraudPanel, setShowFraudPanel] = useState(false);
  const [buildingAction, setBuildingAction] = useState({ action: 'hold', asset_type: 'stocks', amount: '' });
  const [activeLifeEvents, setActiveLifeEvents] = useState(pendingLifeEvents || []);

  useEffect(() => {
    setActiveLifeEvents(pendingLifeEvents || []);
  }, [pendingLifeEvents]);

  useEffect(() => {
    apiCall('/fraud/actions').then(d => setFraudActions(d.fraud_actions || []));
  }, []);

  const addAction = () => {
    if (buildingAction.action === 'hold') {
      setActions(prev => [...prev, { action: 'hold', asset_type: 'stocks', amount: 0 }]);
      return;
    }
    const amt = parseFloat(buildingAction.amount);
    if (!amt || amt <= 0) return;
    setActions(prev => [...prev, { ...buildingAction, amount: amt }]);
    setBuildingAction(prev => ({ ...prev, amount: '' }));
  };

  const removeAction = idx => setActions(prev => prev.filter((_, i) => i !== idx));

  const handleSubmit = () => {
    const actionsToSend = actions.length > 0 ? actions : [{ action: 'hold', asset_type: 'stocks', amount: 0 }];
    onProcessQuarter(actionsToSend, lifeEventResponses, selectedFraud ? { action_id: selectedFraud } : null);
    setActions([]);
    setSelectedFraud(null);
  };

  const riskColor = risk => {
    if (risk === 'very_high') return 'var(--red)';
    if (risk === 'high') return '#ff8c00';
    if (risk === 'medium') return 'var(--gold)';
    return '#84cc16';
  };

  return (
    <div className="fade-in" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
      {/* ── Left: Action Builder ── */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div className="card">
          <div className="card-title" style={{ marginBottom: 20 }}>// Build Your Quarterly Actions</div>

          {/* Action type */}
          <div style={{ marginBottom: 16 }}>
            <div className="form-label">Action Type</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              {['buy', 'sell', 'hold', 'take_loan', 'repay_debt'].map(a => (
                <button key={a} onClick={() => setBuildingAction(p => ({ ...p, action: a }))}
                  style={{
                    background: buildingAction.action === a ? 'var(--accent-dim)' : 'var(--bg-2)',
                    border: `1px solid ${buildingAction.action === a ? 'var(--accent)' : 'var(--border)'}`,
                    borderRadius: 8, padding: '8px 6px', cursor: 'pointer', color: buildingAction.action === a ? 'var(--accent)' : 'var(--text-secondary)',
                    fontFamily: 'var(--font-mono)', fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.05em',
                    transition: 'var(--transition)',
                  }}>
                  {a.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>

          {/* Asset type */}
          {!['hold', 'repay_debt'].includes(buildingAction.action) && (
            <div style={{ marginBottom: 16 }}>
              <div className="form-label">Asset</div>
              <div style={{ display: 'flex', gap: 8 }}>
                {ASSET_TYPES.map(at => (
                  <button key={at.value} onClick={() => setBuildingAction(p => ({ ...p, asset_type: at.value }))}
                    style={{
                      flex: 1, background: buildingAction.asset_type === at.value ? `${at.color}22` : 'var(--bg-2)',
                      border: `1px solid ${buildingAction.asset_type === at.value ? at.color : 'var(--border)'}`,
                      borderRadius: 8, padding: '8px', cursor: 'pointer', color: buildingAction.asset_type === at.value ? at.color : 'var(--text-secondary)',
                      fontFamily: 'var(--font-mono)', fontSize: '0.72rem', transition: 'var(--transition)',
                    }}>
                    {at.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Amount */}
          {buildingAction.action !== 'hold' && (
            <div style={{ marginBottom: 16 }}>
              <div className="form-label">Amount ($)</div>
              <input
                className="form-input"
                type="number"
                placeholder="Enter amount..."
                value={buildingAction.amount}
                onChange={e => setBuildingAction(p => ({ ...p, amount: e.target.value }))}
              />
              <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                {QUICK_AMOUNTS.map(amt => (
                  <button key={amt} onClick={() => setBuildingAction(p => ({ ...p, amount: amt.toString() }))}
                    style={{ flex: 1, background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 6, padding: '5px', cursor: 'pointer', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)', fontSize: '0.7rem', transition: 'var(--transition)' }}
                    onMouseEnter={e => e.currentTarget.style.color = 'var(--accent)'}
                    onMouseLeave={e => e.currentTarget.style.color = 'var(--text-secondary)'}>
                    ${(amt / 1000).toFixed(0)}k
                  </button>
                ))}
              </div>
            </div>
          )}

          <button className="btn btn-secondary w-full" onClick={addAction}>+ Add Action</button>
        </div>

        {/* ── Action Queue ── */}
        {actions.length > 0 && (
          <div className="card">
            <div className="card-title" style={{ marginBottom: 12 }}>// Action Queue ({actions.length})</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {actions.map((a, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', background: 'var(--bg-2)', borderRadius: 8 }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>
                    <span style={{ color: a.action === 'buy' ? 'var(--green)' : a.action === 'sell' ? 'var(--red)' : 'var(--accent)', textTransform: 'uppercase', marginRight: 8 }}>{a.action}</span>
                    <span style={{ color: 'var(--text-secondary)' }}>{a.asset_type} </span>
                    {a.amount > 0 && <span style={{ color: 'var(--text-primary)' }}>${a.amount.toLocaleString()}</span>}
                  </div>
                  <button onClick={() => removeAction(i)} style={{ background: 'none', border: 'none', color: 'var(--red)', cursor: 'pointer', fontSize: '1rem' }}>×</button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ── Right: Life Events + Fraud + Submit ── */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* Life events */}
        {activeLifeEvents.length > 0 && (
          <div className="card" style={{ borderColor: 'var(--gold)44' }}>
            <div className="card-title" style={{ marginBottom: 16, color: 'var(--gold)' }}>⚡ Life Events — Decisions Required</div>
            {activeLifeEvents.map(ev => (
              <div key={ev.id} style={{ marginBottom: 20 }}>
                <div style={{ fontWeight: 600, marginBottom: 4 }}>{ev.title}</div>
                <div style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', marginBottom: 12 }}>{ev.description}</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.85rem', color: ev.financial_impact < 0 ? 'var(--red)' : 'var(--green)', marginBottom: 10 }}>
                  Financial Impact: {ev.financial_impact < 0 ? '-' : '+'}${Math.abs(ev.financial_impact).toLocaleString()}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {(ev.choices || []).map(choice => (
                    <button key={choice.id}
                      onClick={() => setLifeEventResponses(p => ({ ...p, [ev.id]: choice.id }))}
                      style={{
                        background: lifeEventResponses[ev.id] === choice.id ? 'var(--accent-dim)' : 'var(--bg-2)',
                        border: `1px solid ${lifeEventResponses[ev.id] === choice.id ? 'var(--accent)' : 'var(--border)'}`,
                        borderRadius: 8, padding: '10px 14px', cursor: 'pointer', textAlign: 'left', transition: 'var(--transition)',
                      }}>
                      <div style={{ color: lifeEventResponses[ev.id] === choice.id ? 'var(--accent)' : 'var(--text-primary)', fontSize: '0.85rem', fontWeight: 500 }}>{choice.label}</div>
                      <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: 2 }}>{choice.consequence}</div>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ── Ethical Decision Panel ── */}
        <div className="card" style={{ borderColor: 'var(--red)33' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <div className="card-title" style={{ color: 'var(--red)' }}>// Grey Zone Actions</div>
            <button className="btn btn-ghost btn-sm" onClick={() => setShowFraudPanel(!showFraudPanel)}
              style={{ fontSize: '0.75rem', color: 'var(--red)' }}>
              {showFraudPanel ? 'Hide' : 'Show'} Options
            </button>
          </div>
          <div style={{ color: 'var(--text-muted)', fontSize: '0.78rem', marginBottom: 12, fontStyle: 'italic' }}>
            ⚠️ These actions carry audit risk. Consequences may be severe. This is educational — financial crimes destroy lives.
          </div>

          {showFraudPanel && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {fraudActions.map(fa => (
                <button key={fa.id} onClick={() => setSelectedFraud(selectedFraud === fa.id ? null : fa.id)}
                  style={{
                    background: selectedFraud === fa.id ? 'rgba(255,69,96,0.12)' : 'var(--bg-2)',
                    border: `1px solid ${selectedFraud === fa.id ? 'var(--red)' : 'var(--border)'}`,
                    borderRadius: 8, padding: '12px 14px', cursor: 'pointer', textAlign: 'left', transition: 'var(--transition)',
                  }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ color: 'var(--text-primary)', fontSize: '0.85rem', fontWeight: 500 }}>{fa.title}</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: riskColor(fa.risk_level), border: `1px solid ${riskColor(fa.risk_level)}44`, borderRadius: 4, padding: '2px 6px' }}>
                      {fa.risk_level.toUpperCase()}
                    </span>
                  </div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginBottom: 6 }}>{fa.description}</div>
                  <div style={{ display: 'flex', gap: 16 }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--green)' }}>{fa.financial_benefit_hint}</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--red)' }}>{fa.audit_probability_hint}</span>
                  </div>
                </button>
              ))}
              {selectedFraud && (
                <div style={{ padding: '8px 12px', background: 'rgba(255,69,96,0.08)', border: '1px solid var(--red)', borderRadius: 8, fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--red)' }}>
                  ⚠️ Grey action queued: {fraudActions.find(f => f.id === selectedFraud)?.title}
                </div>
              )}
            </div>
          )}
        </div>

        {/* ── Submit quarter ── */}
        <div className="card" style={{ borderColor: 'var(--green)33' }}>
          <div className="card-title" style={{ marginBottom: 12 }}>// Advance Quarter</div>
          <div style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', marginBottom: 16 }}>
            {actions.length === 0
              ? 'No actions queued — will HOLD all positions this quarter.'
              : `${actions.length} action(s) queued. Ready to process.`}
            {selectedFraud && <span style={{ color: 'var(--red)' }}> + 1 grey-zone action.</span>}
          </div>
          <button className="btn btn-success w-full btn-lg" onClick={handleSubmit} disabled={processing}>
            {processing ? <><span className="spinner" /> Processing Quarter…</> : 'Process Quarter →'}
          </button>
        </div>
      </div>
    </div>
  );
}
