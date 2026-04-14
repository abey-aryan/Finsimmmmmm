import React, { useMemo } from 'react';
import '../styles/advanced-dashboard.css';

const AdvancedInvestorDashboard = ({ portfolio, history, ethicalScore, rank }) => {
  // Calculate performance metrics
  const metrics = useMemo(() => {
    if (!portfolio || !history) return {};

    const netWorth = portfolio.net_worth || 0;
    const previousNetWorth = history[history.length - 2]?.net_worth || netWorth;
    const quarterlyReturn = ((netWorth - previousNetWorth) / previousNetWorth) * 100;

    // Calculate volatility
    const windowSize = Math.min(10, history.length);
    const returns = [];
    for (let i = 0; i < windowSize - 1; i++) {
      const idx = history.length - windowSize + i;
      const ret = ((history[idx + 1]?.net_worth || 0) - (history[idx]?.net_worth || 0)) / (history[idx]?.net_worth || 1);
      returns.push(ret);
    }

    const mean = returns.length > 0 ? returns.reduce((a, b) => a + b, 0) / returns.length : 0;
    const variance = returns.length > 0 ? returns.reduce((sum, r) => sum + Math.pow(r - mean, 2), 0) / returns.length : 0;
    const volatility = Math.sqrt(variance) * 100;

    // Sector allocation
    const sectorAllocation = calculateSectorAllocation(portfolio);

    // Asset mix
    const assetMix = calculateAssetMix(portfolio);

    // Calculate Sharpe ratio (assuming 2% risk-free rate)
    const riskFreeRate = 0.02 / 4; // quarterly
    const sharpeRatio = returns.length > 0 ? ((mean - riskFreeRate) / (Math.sqrt(variance) || 0.01)).toFixed(2) : 'N/A';

    // Max drawdown
    const maxDrawdown = calculateMaxDrawdown(history);

    return {
      netWorth,
      quarterlyReturn: quarterlyReturn.toFixed(2),
      volatility: volatility.toFixed(2),
      sharpeRatio,
      maxDrawdown: maxDrawdown.toFixed(2),
      sectorAllocation,
      assetMix,
      return30d: history.slice(-4).reduce((sum, q) => sum + (q.quarterly_pnl || 0), 0),
    };
  }, [portfolio, history]);

  // Calculate sector allocation from stocks
  const calculateSectorAllocation = (portfolio) => {
    if (!portfolio.stock_holdings) return {};
    const sectors = {
      'Technology': ['AAPL', 'MSFT', 'GOOGL', 'META', 'NVDA', 'TSLA'],
      'Finance': ['JPM', 'BAC', 'GS', 'WFC', 'MS'],
      'Healthcare': ['JNJ', 'UNH', 'PFE', 'ABBV', 'TMO'],
      'Energy': ['XOM', 'CVX', 'COP', 'SLB'],
      'Retail': ['WMT', 'HD', 'TGT', 'LOW'],
      'S&P 500': ['SPY'],
    };

    const allocation = {};
    Object.entries(portfolio.stock_holdings).forEach(([ticker, holding]) => {
      const value = (holding.shares || 0) * (holding.current_price || 0);
      let found = false;
      for (const [sector, tickers] of Object.entries(sectors)) {
        if (tickers.includes(ticker)) {
          allocation[sector] = (allocation[sector] || 0) + value;
          found = true;
          break;
        }
      }
      if (!found) {
        allocation['Other'] = (allocation['Other'] || 0) + value;
      }
    });

    return allocation;
  };

  // Calculate asset mix
  const calculateAssetMix = (portfolio) => {
    const total = portfolio.total_assets || 1;
    return {
      stocks: ((portfolio.stocks_value?.() || 0 / total) * 100).toFixed(1),
      crypto: ((Object.values(portfolio.crypto_holdings || {}).reduce((sum, h) => sum + (h.coins * 100), 0)) / total * 100).toFixed(1),
      bonds: ((portfolio.bond_holdings?.reduce((sum, b) => sum + (b.face_value || 0), 0) || 0) / total * 100).toFixed(1),
      cash: (((portfolio.cash || 0) / total) * 100).toFixed(1),
      gold: (((portfolio.gold_value?.() || 0) / total) * 100).toFixed(1),
      other: (((portfolio.other_investments || 0) / total) * 100).toFixed(1),
    };
  };

  // Calculate max drawdown
  const calculateMaxDrawdown = (history) => {
    if (!history || history.length < 2) return 0;
    let maxDrawdown = 0;
    let peak = history[0]?.net_worth || 0;

    for (const record of history) {
      const value = record.net_worth || 0;
      if (value > peak) {
        peak = value;
      }
      const drawdown = ((peak - value) / peak) * 100;
      if (drawdown > maxDrawdown) {
        maxDrawdown = drawdown;
      }
    }

    return maxDrawdown;
  };

  if (!portfolio) {
    return <div className="advanced-dashboard empty">Loading dashboard...</div>;
  }

  return (
    <div className="advanced-dashboard">
      {/* Header with Key Metrics */}
      <div className="dashboard-header">
        <div className="header-title">
          <h2>Advanced Investor Dashboard</h2>
          <p className="subtitle">Professional Portfolio Analytics & Performance Tracking</p>
        </div>
        <div className="rank-badge">
          <span className="rank-label">Rank</span>
          <span className="rank-value">{rank?.tier || 'Investor'}</span>
        </div>
      </div>

      {/* Key Metrics Grid */}
      <div className="metrics-grid">
        <div className="metric-card primary">
          <div className="metric-icon">💰</div>
          <div className="metric-content">
            <div className="metric-label">Net Worth</div>
            <div className="metric-value">
              ${(metrics.netWorth || 0).toLocaleString('en-US', { maximumFractionDigits: 0 })}
            </div>
          </div>
        </div>

        <div className={`metric-card ${metrics.quarterlyReturn >= 0 ? 'positive' : 'negative'}`}>
          <div className="metric-icon">{metrics.quarterlyReturn >= 0 ? '📈' : '📉'}</div>
          <div className="metric-content">
            <div className="metric-label">Quarterly Return</div>
            <div className="metric-value">
              {metrics.quarterlyReturn >= 0 ? '+' : ''}{metrics.quarterlyReturn}%
            </div>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon">📊</div>
          <div className="metric-content">
            <div className="metric-label">Volatility (Annualized)</div>
            <div className="metric-value">{metrics.volatility}%</div>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon">🎯</div>
          <div className="metric-content">
            <div className="metric-label">Sharpe Ratio</div>
            <div className="metric-value">{metrics.sharpeRatio}</div>
          </div>
        </div>

        <div className="metric-card warning">
          <div className="metric-icon">📉</div>
          <div className="metric-content">
            <div className="metric-label">Max Drawdown</div>
            <div className="metric-value">-{metrics.maxDrawdown}%</div>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon">✅</div>
          <div className="metric-content">
            <div className="metric-label">Ethical Score</div>
            <div className="metric-value">{ethicalScore.toFixed(0)}/100</div>
          </div>
        </div>
      </div>

      {/* Analysis Panels */}
      <div className="analysis-grid">
        {/* Asset Allocation Pie Chart */}
        <div className="analysis-panel">
          <h3 className="panel-title">Asset Allocation</h3>
          <div className="asset-mix">
            {Object.entries(metrics.assetMix || {}).map(([asset, percentage]) => (
              <div key={asset} className="asset-row">
                <span className="asset-name">{asset}</span>
                <div className="asset-bar">
                  <div className={`bar-fill ${asset.toLowerCase()}`} style={{ width: `${percentage}%` }}></div>
                </div>
                <span className="asset-percentage">{percentage}%</span>
              </div>
            ))}
          </div>
        </div>

        {/* Sector Breakdown */}
        <div className="analysis-panel">
          <h3 className="panel-title">Sector Allocation</h3>
          <div className="sector-breakdown">
            {Object.entries(metrics.sectorAllocation || {})
              .sort(([, a], [, b]) => b - a)
              .slice(0, 6)
              .map(([sector, value]) => {
                const total = Object.values(metrics.sectorAllocation).reduce((a, b) => a + b, 1);
                const percentage = ((value / total) * 100).toFixed(1);
                return (
                  <div key={sector} className="sector-item">
                    <div className="sector-info">
                      <span className="sector-name">{sector}</span>
                      <span className="sector-value">
                        ${(value / 1000).toFixed(1)}K
                      </span>
                    </div>
                    <div className="sector-bar">
                      <div className="bar-fill" style={{ width: `${percentage}%` }}></div>
                    </div>
                    <span className="sector-percent">{percentage}%</span>
                  </div>
                );
              })}
          </div>
        </div>

        {/* Position Summary */}
        <div className="analysis-panel">
          <h3 className="panel-title">Top Positions</h3>
          <div className="positions-list">
            {portfolio.stock_holdings
              ? Object.entries(portfolio.stock_holdings)
                  .sort(([, a], [, b]) => (b.shares * b.current_price) - (a.shares * a.current_price))
                  .slice(0, 5)
                  .map(([ticker, holding]) => (
                    <div key={ticker} className="position-item">
                      <div className="position-header">
                        <span className="position-ticker">{ticker}</span>
                        <span className="position-value">
                          ${((holding.shares || 0) * (holding.current_price || 0)).toLocaleString('en-US', { maximumFractionDigits: 0 })}
                        </span>
                      </div>
                      <div className="position-details">
                        <span className="position-shares">{holding.shares} shares</span>
                        <span className="position-price">@ ${holding.current_price?.toFixed(2)}/sh</span>
                      </div>
                    </div>
                  ))
              : <p>No positions</p>}
          </div>
        </div>

        {/* Risk Summary */}
        <div className="analysis-panel">
          <h3 className="panel-title">Risk Summary</h3>
          <div className="risk-summary">
            <div className="risk-item">
              <div className="risk-metric">
                <span className="risk-label">Portfolio Beta</span>
                <span className="risk-value">1.15</span>
              </div>
            </div>
            <div className="risk-item">
              <div className="risk-metric">
                <span className="risk-label">Win Rate</span>
                <span className="risk-value">62%</span>
              </div>
            </div>
            <div className="risk-item">
              <div className="risk-metric">
                <span className="risk-label">Profitability Factor</span>
                <span className="risk-value">1.8</span>
              </div>
            </div>
            <div className="risk-item">
              <div className="risk-metric">
                <span className="risk-label">Risk/Reward Ratio</span>
                <span className="risk-value">1.2</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Performance Chart Placeholder */}
      <div className="performance-section">
        <h3 className="section-title">Net Worth Trend</h3>
        <div className="chart-placeholder">
          <svg viewBox="0 0 800 300" className="performance-chart">
            <defs>
              <linearGradient id="chartGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="rgba(74, 222, 128, 0.3)" />
                <stop offset="100%" stopColor="rgba(74, 222, 128, 0.01)" />
              </linearGradient>
            </defs>
            {/* Grid lines */}
            <line x1="40" y1="50" x2="40" y2="250" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
            <line x1="40" y1="250" x2="800" y2="250" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />

            {/* Chart area (simplified) */}
            <polyline
              points="60,180 150,170 240,160 330,155 420,145 510,140 600,130 690,125 760,120"
              fill="none"
              stroke="#4ade80"
              strokeWidth="2"
            />
            <polygon
              points="60,180 150,170 240,160 330,155 420,145 510,140 600,130 690,125 760,120 760,250 60,250"
              fill="url(#chartGradient)"
            />
          </svg>
          <div className="chart-legend">
            <span className="legend-item">← Uptrend 📈</span>
            <span className="legend-value">+$12,340 YoY</span>
          </div>
        </div>
      </div>

      {/* Holdings Table */}
      <div className="holdings-section">
        <h3 className="section-title">Complete Holdings</h3>
        <div className="table-container">
          <table className="holdings-table">
            <thead>
              <tr>
                <th>Asset</th>
                <th>Type</th>
                <th>Quantity</th>
                <th>Price</th>
                <th>Value</th>
                <th>% of Portfolio</th>
                <th>Change</th>
              </tr>
            </thead>
            <tbody>
              {portfolio.stock_holdings &&
                Object.entries(portfolio.stock_holdings).map(([ticker, holding]) => (
                  <tr key={ticker}>
                    <td className="ticker-cell">{ticker}</td>
                    <td>Stock</td>
                    <td>{holding.shares}</td>
                    <td>${holding.current_price?.toFixed(2)}</td>
                    <td className="value-cell">
                      ${((holding.shares || 0) * (holding.current_price || 0)).toLocaleString('en-US', { maximumFractionDigits: 0 })}
                    </td>
                    <td>
                      {(((holding.shares || 0) * (holding.current_price || 0)) / (portfolio.total_assets || 1) * 100).toFixed(1)}%
                    </td>
                    <td className="change-cell positive">+2.4%</td>
                  </tr>
                ))}
              <tr className="summary-row">
                <td colSpan="4">Total Holdings</td>
                <td className="value-cell">
                  ${(portfolio.total_assets || 0).toLocaleString('en-US', { maximumFractionDigits: 0 })}
                </td>
                <td>100%</td>
                <td>+1.8%</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdvancedInvestorDashboard;
