import React from 'react';
import '../styles/penalty-display.css';

const PenaltyDisplay = ({ penalties = [], ethicalScore = 100, wealth = 0, difficultyLevel = 'intermediate' }) => {
  if (!penalties || penalties.length === 0) {
    return null;
  }

  const totalPenalty = penalties.reduce((sum, p) => sum + (p.penalty || 0), 0);
  const ethicalDamage = penalties.reduce((sum, p) => sum + (p.ethical_score_damage || 0), 0);

  const getPenaltyIcon = (type) => {
    if (type === 'fraud') return '⚠️';
    if (type === 'grey_zone') return '⚡';
    if (type === 'scam') return '🎣';
    return '📊';
  };

  const getPenaltyColor = (riskLevel) => {
    if (riskLevel === 'very_high' || riskLevel === 'high') return 'penalty-critical';
    if (riskLevel === 'medium' || riskLevel === 'grey_medium' || riskLevel === 'grey_high') return 'penalty-warning';
    return 'penalty-info';
  };

  const shouldShowDetailedView = difficultyLevel === 'advanced';
  const shouldShowSimpleView = difficultyLevel === 'beginner';

  return (
    <div className="penalty-display-container">
      {/* Summary Alert */}
      <div className={`penalty-alert ${totalPenalty === 0 ? 'alert-success' : 'alert-danger'}`}>
        <div className="alert-icon">
          {totalPenalty === 0 ? '✅' : '⚠️'}
        </div>
        <div className="alert-content">
          <div className="alert-title">
            {totalPenalty === 0
              ? 'No Penalties This Quarter'
              : `Penalties Imposed: -$${totalPenalty.toLocaleString('en-US', { fixed: 2 })}`}
          </div>
          {totalPenalty > 0 && (
            <div className="alert-subtitle">
              Ethical Score Impact: -{ethicalDamage} points
            </div>
          )}
        </div>
      </div>

      {/* Detailed Penalties List */}
      {penalties.map((penalty, idx) => (
        <div key={idx} className={`penalty-card ${getPenaltyColor(penalty.risk_level)}`}>
          <div className="penalty-header">
            <div className="penalty-icon">
              {getPenaltyIcon(penalty.penalty_type || 'fraud')}
            </div>
            <div className="penalty-title-section">
              <h4 className="penalty-action-title">
                {penalty.action_title || 'Regulatory Action'}
              </h4>
              {penalty.detected && (
                <span className="penalty-badge caught">CAUGHT</span>
              )}
              {!penalty.detected && (
                <span className="penalty-badge evaded">UNDETECTED</span>
              )}
            </div>
          </div>

          {penalty.detected && (
            <div className="penalty-details">
              <div className="penalty-detail-row">
                <span className="detail-label">Penalty Amount:</span>
                <span className="detail-value penalty-amount">
                  -${(penalty.penalty || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
              </div>

              <div className="penalty-detail-row">
                <span className="detail-label">Risk Level:</span>
                <span className={`detail-value risk-${penalty.risk_level}`}>
                  {penalty.risk_level?.toUpperCase().replace('_', ' ')}
                </span>
              </div>

              {penalty.consequences && penalty.consequences.length > 0 && (
                <div className="penalty-consequences">
                  <span className="detail-label">Consequences:</span>
                  <ul className="consequences-list">
                    {penalty.consequences.map((consequence, cidx) => (
                      <li key={cidx}>{consequence}</li>
                    ))}
                  </ul>
                </div>
              )}

              {shouldShowDetailedView && penalty.narrative && (
                <div className="penalty-narrative">
                  <p>{penalty.narrative}</p>
                </div>
              )}

              <div className="penalty-detail-row">
                <span className="detail-label">Ethical Score Damage:</span>
                <span className="detail-value damage-amount">
                  -{penalty.ethical_score_damage || 0} pts
                </span>
              </div>
            </div>
          )}

          {!penalty.detected && (
            <div className="penalty-evaded-notice">
              {penalty.narrative && (
                <p className="evaded-narrative">{penalty.narrative}</p>
              )}
              {penalty.delayed_risk && (
                <div className="delayed-risk-warning">
                  ⏰ {penalty.delayed_risk}
                </div>
              )}
            </div>
          )}
        </div>
      ))}

      {/* Ethical Score Indicator */}
      {shouldShowDetailedView && (
        <div className="ethical-score-indicator">
          <div className="score-label">Ethical Score</div>
          <div className="score-bar">
            <div
              className={`score-fill ${ethicalScore >= 70 ? 'good' : ethicalScore >= 40 ? 'warning' : 'critical'}`}
              style={{ width: `${ethicalScore}%` }}
            >
              {ethicalScore}%
            </div>
          </div>
          <div className="score-interpretation">
            {ethicalScore >= 80 && '✅ Excellent ethical standing'}
            {ethicalScore >= 60 && ethicalScore < 80 && '⚠️ Moderate ethical concerns'}
            {ethicalScore >= 40 && ethicalScore < 60 && '⚠️ Significant ethical issues'}
            {ethicalScore < 40 && '🚨 Critical ethical violations'}
          </div>
        </div>
      )}

      {/* Wealth Impact Summary */}
      {shouldShowDetailedView && totalPenalty > 0 && (
        <div className="wealth-impact">
          <div className="impact-label">Portfolio Impact</div>
          <div className="impact-row">
            <span>Before Penalties:</span>
            <span className="impact-value">
              ${(wealth + totalPenalty).toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </span>
          </div>
          <div className="impact-divider">−</div>
          <div className="impact-row">
            <span>Penalties:</span>
            <span className="impact-value penalty">
              −${totalPenalty.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </span>
          </div>
          <div className="impact-divider">=</div>
          <div className="impact-row final">
            <span>Current Wealth:</span>
            <span className="impact-value current">
              ${wealth.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </span>
          </div>
          <div className="impact-percentage">
            {((totalPenalty / (wealth + totalPenalty)) * 100).toFixed(2)}% portfolio reduction
          </div>
        </div>
      )}

      {/* Learning Tips for Beginners */}
      {shouldShowSimpleView && totalPenalty === 0 && (
        <div className="penalty-tip">
          <div className="tip-icon">💡</div>
          <div className="tip-content">
            <strong>Great job!</strong> This quarter you made ethical choices.
            Keep building good investing habits!
          </div>
        </div>
      )}

      {shouldShowSimpleView && totalPenalty > 0 && (
        <div className="penalty-lesson">
          <div className="lesson-icon">📚</div>
          <div className="lesson-content">
            <strong>Learning Moment:</strong> This quarter you faced consequences for your decisions.
            Remember: ethical investing builds long-term wealth.
          </div>
        </div>
      )}
    </div>
  );
};

export default PenaltyDisplay;
