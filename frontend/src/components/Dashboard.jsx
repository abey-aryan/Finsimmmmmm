import React, { useState, useEffect } from 'react';
import { apiCall, useAuth } from '../App';
import Portfolio from './Portfolio';
import QuarterReport from './QuarterReport';
import DecisionPanel from './DecisionPanel';
import WealthChart from './WealthChart';
import PersonalityReport from './PersonalityReport';
import Leaderboard from './Leaderboard';

const TABS = ['Portfolio', 'Decisions', 'Chart', 'Report', 'Leaderboard'];

export default function Dashboard({ simulationId, sessionKey, onExit }) {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('Portfolio');
  const [quarterResult, setQuarterResult] = useState(null);
  const [balanceSheet, setBalanceSheet] = useState(null);
  const [wealthHistory, setWealthHistory] = useState([]);
  const [processing, setProcessing] = useState(false);
  const [showReport, setShowReport] = useState(null); // quarter report modal
  const [finalReport, setFinalReport] = useState(null);
  const [currentQuarter, setCurrentQuarter] = useState(1);
  const [currentYear, setCurrentYear] = useState(2024);
  const [notification, setNotification] = useState(null);
  const [pendingLifeEvents, setPendingLifeEvents] = useState([]);

  const notify = (msg, type = 'info') => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 4000);
  };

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
      setPendingLifeEvents([]);

      // Check for life events needing responses
      if (data.quarter_result.life_events?.length > 0) {
        setPendingLifeEvents(data.quarter_result.life_events);
      }

      const sentiment = data.quarter_result.market_conditions?.sentiment;
      const pnl = data.quarter_result.quarterly_pnl;
      if (sentiment === 'crash') notify('⚠️ Market crash! Check your balance sheet.', 'danger');
      else if (pnl > 0) notify(`📈 Net worth +$${pnl.toLocaleString(undefined, {maximumFractionDigits:0})} this quarter!`, 'success');
      else notify(`📉 Net worth -$${Math.abs(pnl).toLocaleString(undefined, {maximumFractionDigits:0})} this quarter.`, 'warning');

    } catch (e) {
      notify(e.detail || 'Error processing quarter.', 'danger');
    } finally {
      setProcessing(false);
    }
  };

  const endSimulation = async () => {
    if (!window.confirm('End simulation and see your final investor personality report?')) return;
    setProcessing(true);
    try {
      const data = await apiCall(`/simulation/${simulationId}/end`, { method: 'POST' });
      setFinalReport(data);
      setActiveTab('Report');
    } catch (e) {
      notify(e.detail || 'Error ending simulation.', 'danger');
    } finally {
      setProcessing(false);
    }
  };

  const sentiment = quarterResult?.market_conditions?.sentiment || 'neutral';
  const netWorth = quarterResult?.net_worth ?? balanceSheet?.metrics?.net_worth ?? 0;
  const pnl = quarterResult?.quarterly_pnl ?? 0;

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* ── Top Nav ── */}
      <nav style={{
        background: 'var(--bg-1)',
        borderBottom: '1px solid var(--border)',
        padding: '0 24px',
        display: 'flex',
        alignItems: 'center',
        height: 56,
        gap: 24,
        position: 'sticky',
        top: 0,
        zIndex: 100,
      }}>
        <div className="auth-logo" style={{ margin: 0, fontSize: '0.9rem' }}>BANDERSNATCH</div>

        <div style={{ display: 'flex', gap: 4, flex: 1 }}>
          {TABS.map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              style={{
                background: activeTab === tab ? 'var(--surface-3)' : 'transparent',
                border: 'none',
                color: activeTab === tab ? 'var(--accent)' : 'var(--text-muted)',
                padding: '6px 14px',
                borderRadius: 8,
                fontFamily: 'var(--font-mono)',
                fontSize: '0.75rem',
                cursor: 'pointer',
                transition: 'var(--transition)',
                letterSpacing: '0.05em',
              }}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Quarter badge */}
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
          Q{currentQuarter} {currentYear}
        </div>

        {/* Sentiment badge */}
        <span className={`badge badge-${sentiment}`}>{sentiment.toUpperCase()}</span>

        {/* Net worth pill */}
        <div style={{
          background: 'var(--surface-2)',
          border: '1px solid var(--border)',
          borderRadius: 8,
          padding: '4px 12px',
          fontFamily: 'var(--font-mono)',
          fontSize: '0.8rem',
        }}>
          <span style={{ color: 'var(--text-muted)' }}>NW </span>
          <span style={{ color: netWorth >= 0 ? 'var(--green)' : 'var(--red)' }}>
            ${netWorth.toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </span>
        </div>

        <button className="btn btn-ghost btn-sm" onClick={logout} style={{ fontSize: '0.75rem' }}>
          Sign out
        </button>
      </nav>

      {/* ── Notification Toast ── */}
      {notification && (
        <div style={{
          position: 'fixed',
          top: 70,
          right: 24,
          zIndex: 999,
          background: 'var(--surface)',
          border: `1px solid ${notification.type === 'success' ? 'var(--green)' : notification.type === 'danger' ? 'var(--red)' : 'var(--gold)'}`,
          borderRadius: 12,
          padding: '12px 20px',
          fontFamily: 'var(--font-mono)',
          fontSize: '0.8rem',
          color: notification.type === 'success' ? 'var(--green)' : notification.type === 'danger' ? 'var(--red)' : 'var(--gold)',
          boxShadow: 'var(--shadow)',
          animation: 'fadeIn 0.3s ease',
          maxWidth: 360,
        }}>
          {notification.msg}
        </div>
      )}

      {/* ── Main Content ── */}
      <div style={{ flex: 1, padding: '24px', maxWidth: 1200, margin: '0 auto', width: '100%' }}>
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
          <WealthChart wealthHistory={wealthHistory} />
        )}
        {activeTab === 'Report' && (
          finalReport
            ? <PersonalityReport report={finalReport} onNewSim={onExit} />
            : (
              <div className="card" style={{ textAlign: 'center', padding: 60 }}>
                <div style={{ fontSize: '3rem', marginBottom: 16 }}>📊</div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', marginBottom: 8 }}>No Report Yet</div>
                <p style={{ color: 'var(--text-secondary)', marginBottom: 24 }}>
                  Play at least a few quarters then end the simulation to see your investor personality analysis.
                </p>
                <button className="btn btn-danger" onClick={endSimulation} disabled={processing}>
                  {processing ? <span className="spinner" /> : 'End Simulation & See Report'}
                </button>
              </div>
            )
        )}
        {activeTab === 'Leaderboard' && <Leaderboard />}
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
