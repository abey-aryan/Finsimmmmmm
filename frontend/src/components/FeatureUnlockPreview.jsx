import React from 'react';

/**
 * FeatureUnlockPreview
 * Shows what features unlock in the next quarter
 * Displayed subtly in the dashboard nav or as a tooltip
 */
export default function FeatureUnlockPreview({ nextUnlock, experienceLevel }) {
  if (!nextUnlock) return null;

  const featureLabels = {
    basic_stocks: '📈 Basic Stock Trading',
    stock_strategies: '🎯 Advanced Strategies (Stop Loss, DCA)',
    gold: '🏆 Gold Trading',
    leverage: '🔥 Leverage & Loans',
    all_assets: '💎 All Asset Classes (Crypto, Bonds, Real Estate)',
    advanced_tools: '🛠️ Advanced Analysis Tools',
    backtesting: '📊 Backtesting & Scenario Analysis',
  };

  const emoji = {
    basic_stocks: '📈',
    stock_strategies: '🎯',
    gold: '🏆',
    leverage: '🔥',
    all_assets: '💎',
    advanced_tools: '🛠️',
    backtesting: '📊',
  };

  return (
    <div
      style={{
        background: 'linear-gradient(135deg, rgba(72,187,120,0.1), rgba(99,179,237,0.1))',
        border: '1px solid rgba(72,187,120,0.25)',
        borderRadius: 10,
        padding: '10px 14px',
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        fontSize: '0.75rem',
        color: 'var(--text-secondary)',
        fontFamily: 'var(--font-mono)',
        maxWidth: 320,
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
      }}
      title={`Next unlock in Quarter ${nextUnlock.quarter}: ${nextUnlock.features.join(', ')}`}
    >
      <span style={{ fontSize: '1.0rem', flexShrink: 0 }}>🔓</span>
      <span style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        Q{nextUnlock.quarter}:{' '}
        {nextUnlock.features
          .slice(0, 2)
          .map((f) => (
            <span key={f} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              {emoji[f] || '✨'} {featureLabels[f]?.split('(')[0]?.trim()?.split(' ')?.slice(0, 2)?.join(' ')}
            </span>
          ))}
        {nextUnlock.features.length > 2 && `+${nextUnlock.features.length - 2}`}
      </span>
    </div>
  );
}
