import React, { useState, useEffect } from 'react';
import { apiCall, useAuth } from '../App';
import Portfolio from './Portfolio';
import QuarterReport from './QuarterReport';
import DecisionPanel from './DecisionPanel';
import WealthChart from './WealthChart';
import PersonalityReport from './PersonalityReport';
import Leaderboard from './Leaderboard';

// Tabs visible DURING active simulation
const ACTIVE_TABS = ['Portfolio', 'Decisions', 'Chart', 'Leaderboard'];
// Tabs visible AFTER simulation ends
const ENDED_TABS = ['Report', 'Chart', 'Leaderboard'];

const SENTIMENT_COLORS = {
  crash: 'var(--red)', bear: '#ff8c00', neutral: 'var(--text-secondary)',
  bull: 'var(--green)', boom: '#00ffaa',
};

export default function Dashboard({ simulationId, sessionKey, onExit }) {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('Portfolio');
  const [quarterResult, setQuarterResult] = useState(null);
  const [balanceSheet, setBalanceSheet] = useState(null);
  const [wealthHistory, setWealthHistory] = useState([]);
  const [processing, setProcessing] = useState(false);
  const [showReport, setShowReport] = useState(null);
  const [finalReport, setFinalReport] = useState(null);
  const [simulationEnded, setSimulationEnded] = useState(false);
  const [currentQuarter, setCurrentQuarter] = useState(1);
  const [currentYear, setCurrentYear] = useState(2024);
  const [notification, setNotification] = useState(null);
  const [pendingLifeEvents, setPendingLifeEvents] = useState([]);
  const [marketTicker, setMarketTicker] = useState([]);

  const notify = (msg, type = 'info') => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 5000);
  };

  // Build scrolling market ticker from price changes
  useEffect(() => {
    if (!quarterResult?.market_conditions?.stock_price_changes) return;
    const changes = quarterResult.market_conditions.stock_price_changes;
    const items = Object.entries(changes).map(([ticker, pct]) => ({
      ticker, pct, up: pct >= 0,
    }));
    setMarketTicker(items);
  }, [quarterResult]);

  const processQuarter = async (actions = [], lifeEventResponses = {}, fraudAction = null) => {
    setProcessing(true);
    try {
      const data = await apiCall('/simulation/process-quarter', {
        method: 'POST',
        body: JSON.stringify({
          simulation_id: simulationId,
          actions,
          life_event_responses: lifeEventResponses,
          fraud_action: fraudAction,
        }),
      });
      setQuarterResult(data.quarter_result);
      setBalanceSheet(data.balance_sheet);
      setWealthHistory(data.wealth_history);
      setCurrentQuarter(data.quarter_result.quarter);
      setCurrentYear(data.quarter_result.year);
      setShowReport(data);
      setPendingLifeEvents(data.quarter_result.life_events?.length > 0 ? data.quarter_result.life_events : []);

      const sentiment = data.quarter_result.market_conditions?.sentiment;
      const pnl = data.quarter_result.quarterly_pnl;
      if (sentiment === 'crash') notify('💥 MARKET CRASH — check your positions immediately!', 'danger');
      else if (pnl > 0) notify(`📈 +$${pnl.toLocaleString(undefined, {maximumFractionDigits:0})} net worth this quarter`, 'success');
      else notify(`📉 -$${Math.abs(pnl).toLocaleString(undefined, {maximumFractionDigits:0})} net worth this quarter`, 'warning');
    } catch (e) {
      notify(e.detail || 'Error processing quarter.', 'danger');
    } finally {
      setProcessing(false);
    }
  };

  const endSimulation = async () => {
    if (!window.confirm('End simulation? This is permanent — your results will be saved to the leaderboard.')) return;
    setProcessing(true);
    try {
      const data = await apiCall(`/simulation/${simulationId}/end`, { method: 'POST' });
      setFinalReport(data);
      setSimulationEnded(true);
      setActiveTab('Report');
      notify('🏁 Simulation complete — your investor profile is ready!', 'success');
    } catch (e) {
      notify(e.detail || 'Error ending simulation.', 'danger');
    } finally {
      setProcessing(false);
    }
  };

  const sentiment = quarterResult?.market_conditions?.sentiment || 'neutral';
  const netWorth = quarterResult?.net_worth ?? balanceSheet?.metrics?.net_worth ?? 0;
  const pnl = quarterResult?.quarterly_pnl ?? 0;
  const tabs = simulationEnded ? ENDED_TABS : ACTIVE_TABS;

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg-0)' }}>

      {/* ── Top Nav ── */}
      <nav style={{
        background: 'var(--bg-1)', borderBottom: '1px solid var(--border)',
        padding: '0 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        minHeight: 52, gap: 16, position: 'sticky', top: 0, zIndex: 100, flexWrap: 'wrap',
      }}>
        <div className="auth-logo" style={{ margin: 0, fontSize: '0.85rem', letterSpacing: '0.1em' }}>BANDERSNATCH</div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 4, flex: '1 1 auto' }}>
          {tabs.map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)} style={{
              background: activeTab === tab ? 'var(--surface-3)' : 'transparent',
              border: 'none',
              color: activeTab === tab ? 'var(--accent)' : 'var(--text-muted)',
              padding: '5px 12px', borderRadius: 8,
              fontFamily: 'var(--font-mono)', fontSize: '0.72rem',
              cursor: 'pointer', letterSpacing: '0.05em',
            }}>{tab.toUpperCase()}</button>
          ))}
        </div>

        {/* Quarter */}
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
          Q{currentQuarter} {currentYear}
        </div>

        {/* Sentiment */}
        <span style={{
          fontFamily: 'var(--font-mono)', fontSize: '0.7rem', fontWeight: 700,
          color: SENTIMENT_COLORS[sentiment],
          border: `1px solid ${SENTIMENT_COLORS[sentiment]}44`,
          padding: '3px 8px', borderRadius: 6,
        }}>{sentiment.toUpperCase()}</span>

        {/* Net worth */}
        <div style={{
          background: 'var(--surface-2)', border: '1px solid var(--border)',
          borderRadius: 8, padding: '4px 10px',
          fontFamily: 'var(--font-mono)', fontSize: '0.78rem',
        }}>
          <span style={{ color: 'var(--text-muted)', fontSize: '0.65rem' }}>NW </span>
          <span style={{ color: netWorth >= 0 ? 'var(--green)' : 'var(--red)', fontWeight: 700 }}>
            ${netWorth.toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </span>
          {pnl !== 0 && (
            <span style={{ color: pnl > 0 ? 'var(--green)' : 'var(--red)', fontSize: '0.65rem', marginLeft: 6 }}>
              {pnl > 0 ? '▲' : '▼'}{Math.abs(pnl).toLocaleString(undefined, {maximumFractionDigits:0})}
            </span>
          )}
        </div>

        {/* Right-aligned buttons */}
        <div style={{ display: 'flex', gap: 8, marginLeft: 'auto' }}>
          {!simulationEnded && (
            <button className="btn btn-danger btn-sm" onClick={endSimulation} disabled={processing}
              style={{ fontSize: '0.7rem', padding: '4px 10px', whiteSpace: 'nowrap' }}>
              End Sim
            </button>
          )}
          <button className="btn btn-ghost btn-sm" onClick={logout} style={{ fontSize: '0.7rem', whiteSpace: 'nowrap' }}>
            Sign out
          </button>
        </div>
      </nav>

      {/* ── Market Ticker Strip ── */}
      {marketTicker.length > 0 && (
        <div style={{
          background: 'var(--bg-1)', borderBottom: '1px solid var(--border)',
          overflow: 'hidden', height: 28, display: 'flex', alignItems: 'center',
        }}>
          <div style={{
            display: 'flex', gap: 32, paddingLeft: '100%',
            animation: 'ticker 30s linear infinite',
            whiteSpace: 'nowrap',
          }}>
            {[...marketTicker, ...marketTicker].map((item, i) => (
              <span key={i} style={{
                fontFamily: 'var(--font-mono)', fontSize: '0.7rem',
                color: item.up ? 'var(--green)' : 'var(--red)',
              }}>
                {item.ticker} {item.up ? '▲' : '▼'}{Math.abs(item.pct).toFixed(2)}%
              </span>
            ))}
          </div>
          <style>{`
            @keyframes ticker { from { transform: translateX(0); } to { transform: translateX(-50%); } }
          `}</style>
        </div>
      )}

      {/* ── Simulation Ended Banner ── */}
      {simulationEnded && (
        <div style={{
          background: 'linear-gradient(90deg, rgba(0,212,255,0.1), rgba(0,255,136,0.1))',
          border: '1px solid var(--accent)44',
          padding: '12px 24px', textAlign: 'center',
          fontFamily: 'var(--font-mono)', fontSize: '0.8rem',
          color: 'var(--accent)',
        }}>
          🏁 Simulation ended — reviewing your investor profile and results
          <button onClick={onExit} style={{
            marginLeft: 24, background: 'var(--accent-dim)', border: '1px solid var(--accent)',
            borderRadius: 6, padding: '4px 12px', cursor: 'pointer',
            color: 'var(--accent)', fontFamily: 'var(--font-mono)', fontSize: '0.72rem',
          }}>New Simulation</button>
        </div>
      )}

      {/* ── Toast ── */}
      {notification && (
        <div style={{
          position: 'fixed', top: 65, right: 24, zIndex: 999,
          background: 'var(--surface)',
          border: `1px solid ${notification.type === 'success' ? 'var(--green)' : notification.type === 'danger' ? 'var(--red)' : 'var(--gold)'}`,
          borderRadius: 12, padding: '12px 20px',
          fontFamily: 'var(--font-mono)', fontSize: '0.78rem',
          color: notification.type === 'success' ? 'var(--green)' : notification.type === 'danger' ? 'var(--red)' : 'var(--gold)',
          boxShadow: 'var(--shadow)', maxWidth: 380,
          animation: 'fadeIn 0.3s ease',
        }}>{notification.msg}</div>
      )}

      {/* ── Main Content ── */}
      <div style={{ flex: 1, padding: '20px 24px', maxWidth: 1280, margin: '0 auto', width: '100%' }}>

        {/* ── ACTIVE SIMULATION TABS ── */}
        {!simulationEnded && (
          <>
            {activeTab === 'Portfolio' && (
              <Portfolio
                balanceSheet={balanceSheet}
                quarterResult={quarterResult}
                wealthHistory={wealthHistory}
                simulationId={simulationId}
                onEndSimulation={endSimulation}
                processing={processing}
              />
            )}
            {activeTab === 'Decisions' && (
              <DecisionPanel
                simulationId={simulationId}
                quarterResult={quarterResult}
                pendingLifeEvents={pendingLifeEvents}
                onProcessQuarter={processQuarter}
                processing={processing}
              />
            )}
            {activeTab === 'Chart' && (
              <WealthChart wealthHistory={wealthHistory} quarterResult={quarterResult} />
            )}
            {activeTab === 'Leaderboard' && <Leaderboard />}
          </>
        )}

        {/* ── POST-SIMULATION TABS ── */}
        {simulationEnded && (
          <>
            {activeTab === 'Report' && finalReport && (
              <PersonalityReport report={finalReport} onNewSim={onExit} />
            )}
            {activeTab === 'Chart' && (
              <WealthChart wealthHistory={wealthHistory} quarterResult={quarterResult} finalReport={finalReport} />
            )}
            {activeTab === 'Leaderboard' && <Leaderboard highlightUser={user?.name} />}
          </>
        )}
      </div>

      {/* ── Quarter Report Modal ── */}
      {showReport && (
        <div className="modal-overlay" onClick={() => setShowReport(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <QuarterReport data={showReport} onClose={() => setShowReport(null)} />
          </div>
        </div>
      )}
    </div>
  );
}
