import React, { useState, useEffect, useCallback } from 'react';
import { apiCall, useAuth, useDifficulty } from '../App';
import Portfolio from './Portfolio';
import DecisionPanel from './DecisionPanel';
import WealthChart from './WealthChart';
import PersonalityReport from './PersonalityReport';
import Leaderboard from './Leaderboard';
import EducationPanel from './EducationPanel';
import ScamAlert from './ScamAlert';
import AchievementToast from './AchievementToast';
import PenaltyDisplay from './PenaltyDisplay';
import AdvancedInvestorDashboard from './AdvancedInvestorDashboard';

const fmt = n => Math.round(n || 0).toLocaleString();

export default function Dashboard({ simulationId, onExit, initialState }) {

  const { user, logout } = useAuth();
  const difficulty = useDifficulty();

  const [qr, setQr] = useState(null);
  const [bs, setBs] = useState(null);
  const [hist, setHist] = useState([]);
  const [livePf, setLivePf] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [tab, setTab] = useState('Portfolio');
  const [processing, setProc] = useState(false);
  const [notif, setNotif] = useState(null);

  const [pendingActions, setPendingActions] = useState([]);
  const [lifeEventResponses, setLifeEventResponses] = useState({});
  const [fraudAction, setFraudAction] = useState(null);
  const [greyZoneAction, setGreyZoneAction] = useState(null);
  const [scamResponse, setScamResponse] = useState(null);
  const [quizAnswer, setQuizAnswer] = useState(null);

  // 🔥 STOP LOSS STATE
  const [stopLossOrders, setStopLossOrders] = useState({});
  const [selectedStock, setSelectedStock] = useState('');
  const [dropPercent, setDropPercent] = useState(10);

  const notify = (msg, type = 'info') => {
    setNotif({ msg, type });
    setTimeout(() => setNotif(null), 3000);
  };

  const addToQueue = (action) => {
    setPendingActions(prev => [...prev, action]);
  };

  // 🔥 FETCH DATA - Initial Resume
  useEffect(() => {
    if (!simulationId) return;

    setLoading(true);
    setError(null);

    apiCall(`/simulation/${simulationId}/resume`)
      .then(d => {
        setQr(d.quarter_result);
        setBs(d.balance_sheet);
        setHist(d.wealth_history || []);
        setLoading(false);
      })
      .catch(err => {
        console.error('Failed to load simulation:', err);
        setError(err?.detail || 'Failed to load simulation');
        setLoading(false);
      });
  }, [simulationId]);

  // 🔥 FETCH LIVE PORTFOLIO DATA
  useEffect(() => {
    if (!simulationId) return;

    const fetchLiveData = () => {
      apiCall(`/simulation/${simulationId}/stocks`)
        .then(setLivePf)
        .catch(err => console.error('Failed to fetch live portfolio:', err));
    };

    fetchLiveData();
    const intervalId = setInterval(fetchLiveData, 10000);
    return () => clearInterval(intervalId);
  }, [simulationId]);

  const pf = livePf || qr?.portfolio || initialState?.initial_portfolio;

  // 🔥 STOP LOSS CREATE
  const handleCreateStopLoss = () => {
    if (!selectedStock) return;

    const current = livePf?.prices?.[selectedStock] || 0;
    const trigger = current * (1 - dropPercent / 100);

    setStopLossOrders(prev => ({
      ...prev,
      [selectedStock]: trigger,
    }));

    notify(`Stop-loss set for ${selectedStock}`, 'info');
  };

  const removeStopLoss = (ticker) => {
    setStopLossOrders(prev => {
      const copy = { ...prev };
      delete copy[ticker];
      return copy;
    });
  };

  // 🔥 AUTO TRIGGER
  useEffect(() => {
    if (!livePf?.prices) return;

    Object.entries(stopLossOrders).forEach(([ticker, trigger]) => {
      const current = livePf.prices[ticker];

      if (current <= trigger) {
        notify(`Stop-loss triggered: ${ticker}`, 'warning');

        addToQueue({
          action: 'sell',
          ticker,
          quantity: pf.stock_holdings[ticker],
        });

        removeStopLoss(ticker);
      }
    });
  }, [livePf]);

  // 🔥 PROCESS QUARTER
  const processQuarter = async () => {
    if (pendingActions.length === 0) {
      notify('No actions to process', 'warning');
      return;
    }

    setProc(true);
    setError(null);

    try {
      const payload = {
        simulation_id: simulationId,
        actions: pendingActions,
        life_event_responses: lifeEventResponses,
        fraud_action: fraudAction,
        grey_zone_action: greyZoneAction,
        scam_response: scamResponse,
        quiz_answer: quizAnswer,
      };

      const response = await apiCall('/simulation/process-quarter', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      // Update state with new quarter data
      if (response.quarter_result) {
        setQr(response.quarter_result);
        notify(`Q${response.quarter_result.quarter} processed ✓`, 'success');
      }
      if (response.balance_sheet) {
        setBs(response.balance_sheet);
      }
      if (response.wealth_history) {
        setHist(response.wealth_history);
      }

      // Reset action queues
      setPendingActions([]);
      setLifeEventResponses({});
      setFraudAction(null);
      setGreyZoneAction(null);
      setScamResponse(null);
      setQuizAnswer(null);

      // Check if simulation is complete
      if (response.is_complete) {
        notify('Simulation Complete! 🎉', 'success');
        setTimeout(() => onExit?.(), 2000);
      }

    } catch (err) {
      const errorMsg = err?.detail || err?.message || 'Failed to process quarter';
      console.error('Process quarter error:', err);
      setError(errorMsg);
      notify(errorMsg, 'danger');
    }

    setProc(false);
  };

  // 🎨 STYLES
  const labelStyle = {
    fontSize: '0.7rem',
    marginBottom: 4,
  };

  const inputStyle = {
    width: '100%',
    padding: 8,
    border: '1px solid #ccc',
    borderRadius: 6,
  };

  const orderStyle = {
    display: 'flex',
    justifyContent: 'space-between',
    padding: 10,
    border: '1px solid #ddd',
    borderRadius: 6,
  };

  return (
    <div style={{ padding: 20 }}>

      {/* HEADER */}
      <div style={{ marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2>Dashboard</h2>
          {qr && <p style={{fontSize: '0.9rem', color: '#666'}}>Q{qr.quarter} • Net Worth: ${fmt(qr.net_worth)}</p>}
        </div>
        <button onClick={onExit} style={{ padding: '8px 16px', background: '#ff6b6b', color: 'white', border: 'none', borderRadius: 6, cursor: 'pointer' }}>
          Exit Simulation
        </button>
      </div>

      {/* ERROR STATE */}
      {error && (
        <div style={{ padding: 12, background: '#ffe0e0', color: '#c92a2a', borderRadius: 6, marginBottom: 16 }}>
          ⚠️ {error}
        </div>
      )}

      {/* LOADING STATE */}
      {loading && (
        <div style={{ padding: 40, textAlign: 'center', color: '#666' }}>
          ⏳ Loading simulation...
        </div>
      )}

      {/* MAIN CONTENT */}
      {!loading && qr && (
        <>
          {/* NAV TABS */}
          <div style={{ marginBottom: 20, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {['Portfolio', 'Trade', 'Decisions', 'Chart', 'Leaderboard', 'Profile', 'Education'].map(t => (
              <button 
                key={t} 
                onClick={() => setTab(t)}
                style={{
                  padding: '8px 16px',
                  background: tab === t ? '#3b9eff' : '#f0f0f0',
                  color: tab === t ? 'white' : 'black',
                  border: 'none',
                  borderRadius: 6,
                  cursor: 'pointer',
                  fontWeight: tab === t ? 'bold' : 'normal',
                }}
              >
                {t}
              </button>
            ))}
          </div>

          {/* TOAST NOTIFICATION */}
          {notif && (
            <div style={{
              position: 'fixed',
              top: 20,
              right: 20,
              padding: 12,
              background: notif.type === 'danger' ? '#ff6b6b' : notif.type === 'success' ? '#51cf66' : '#3b9eff',
              color: 'white',
              borderRadius: 6,
              zIndex: 9999,
            }}>
              {notif.msg}
            </div>
          )}

          {/* PORTFOLIO TAB */}
          {tab === 'Portfolio' && (
            <Portfolio balanceSheet={bs} quarterResult={qr} wealthHistory={hist} />
          )}

          {/* TRADE TAB */}
          {tab === 'Trade' && (
            <div style={{ background: '#f9f9f9', padding: 16, borderRadius: 8 }}>
              <h3>📊 Stop Loss Orders</h3>
              
              {/* Create Stop Loss */}
              <div style={{ marginBottom: 20, padding: 16, background: 'white', borderRadius: 6, border: '1px solid #ddd' }}>
                <h4>Create New Stop Loss Order</h4>
                
                <div style={{ marginBottom: 12 }}>
                  <label style={labelStyle}>Select Stock</label>
                  <select
                    value={selectedStock}
                    onChange={(e) => setSelectedStock(e.target.value)}
                    style={inputStyle}
                  >
                    <option value="">-- Select a stock --</option>
                    {livePf?.stock_holdings && Object.entries(livePf.stock_holdings).map(([ticker, holdings]) => (
                      <option key={ticker} value={ticker}>
                        {ticker} ({holdings?.shares || 0} shares @ ${holdings?.current_price?.toFixed(2) || '0.00'})
                      </option>
                    ))}
                  </select>
                </div>

                <div style={{ marginBottom: 12 }}>
                  <label style={labelStyle}>Drop Percentage</label>
                  <select
                    value={dropPercent}
                    onChange={(e) => setDropPercent(Number(e.target.value))}
                    style={inputStyle}
                  >
                    <option value={5}>5%</option>
                    <option value={10}>10%</option>
                    <option value={15}>15%</option>
                    <option value={20}>20%</option>
                    <option value={25}>25%</option>
                  </select>
                </div>

                <button 
                  onClick={handleCreateStopLoss}
                  style={{ padding: '10px 20px', background: '#3b9eff', color: 'white', border: 'none', borderRadius: 6, cursor: 'pointer', fontWeight: 'bold' }}
                >
                  Set Stop Loss Order
                </button>
              </div>

              {/* Active Stop Loss Orders */}
              {Object.keys(stopLossOrders).length > 0 ? (
                <div style={{ background: 'white', padding: 16, borderRadius: 6, border: '1px solid #ddd' }}>
                  <h4>✓ Active Orders ({Object.keys(stopLossOrders).length})</h4>
                  {Object.entries(stopLossOrders).map(([ticker, triggerPrice]) => (
                    <div key={ticker} style={{ display: 'flex', justifyContent: 'space-between', padding: 12, borderBottom: '1px solid #eee', alignItems: 'center' }}>
                      <div>
                        <strong>{ticker}</strong>
                        <div style={{ fontSize: '0.85rem', color: '#666' }}>Trigger: ${triggerPrice.toFixed(2)}</div>
                      </div>
                      <button 
                        onClick={() => removeStopLoss(ticker)}
                        style={{ padding: '6px 12px', background: '#ff6b6b', color: 'white', border: 'none', borderRadius: 4, cursor: 'pointer' }}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ background: 'white', padding: 16, borderRadius: 6, textAlign: 'center', color: '#999', border: '1px dashed #ddd' }}>
                  No active stop-loss orders
                </div>
              )}
            </div>
          )}

          {/* DECISIONS TAB */}
          {tab === 'Decisions' && (
            <div style={{ background: '#f9f9f9', padding: 16, borderRadius: 8 }}>
              <DecisionPanel 
                onProcessQuarter={processQuarter} 
                pendingActions={pendingActions}
                addToQueue={addToQueue}
                processing={processing}
              />
              
              {/* PROCESS BUTTON */}
              <div style={{ marginTop: 20, textAlign: 'center' }}>
                <button 
                  onClick={processQuarter}
                  disabled={processing || pendingActions.length === 0}
                  style={{
                    padding: '12px 40px',
                    background: processing || pendingActions.length === 0 ? '#ccc' : '#51cf66',
                    color: 'white',
                    border: 'none',
                    borderRadius: 8,
                    cursor: processing || pendingActions.length === 0 ? 'not-allowed' : 'pointer',
                    fontWeight: 'bold',
                    fontSize: '1rem',
                  }}
                >
                  {processing ? '⏳ Processing...' : `✓ Process Quarter (${pendingActions.length} actions)`}
                </button>
              </div>
            </div>
          )}

          {/* CHART TAB */}
          {tab === 'Chart' && (
            <WealthChart wealthHistory={hist} />
          )}

          {/* LEADERBOARD TAB */}
          {tab === 'Leaderboard' && (
            <Leaderboard />
          )}

          {/* PROFILE TAB */}
          {tab === 'Profile' && (
            <PersonalityReport quarterResult={qr} />
          )}

          {/* EDUCATION TAB */}
          {tab === 'Education' && (
            <EducationPanel 
              newsFeed={qr?.news_feed || []}
              mentorAdvice={qr?.mentor_advice}
              quizData={qr?.quiz}
              onQuizAnswer={setQuizAnswer}
              quizAnswer={quizAnswer}
            />
          )}
        </>
      )}

    </div>
  );
}