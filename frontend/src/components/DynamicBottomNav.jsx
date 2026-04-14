import React, { useState } from 'react';

/**
 * DynamicBottomNav
 * Modern bottom navigation bar with 3D effects and smooth transitions
 */
export default function DynamicBottomNav({ tabs, activeTab, onTabChange, isActive }) {
  const [hoveredTab, setHoveredTab] = useState(null);

  if (!isActive) return null;

  const tabIcons = {
    'Portfolio': '💼',
    'Trade': '📊',
    'Advanced Trading': '🚀',
    'Decisions': '⚡',
    'Education': '🎓',
    'Chart': '📈',
    'Leaderboard': '🏆',
    'Report': '📋',
  };

  return (
    <nav
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        height: 80,
        background: 'linear-gradient(180deg, rgba(15,17,23,0.0) 0%, rgba(15,17,23,0.95) 50%, rgba(15,17,23,1) 100%)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderTop: '1px solid rgba(99,179,237,0.15)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        padding: '0 24px 16px',
        zIndex: 99,
        WebkitUserSelect: 'none',
      }}
    >
      {tabs.map((tab) => {
        const isActive = tab === activeTab;
        const isHovered = tab === hoveredTab;

        return (
          <button
            key={tab}
            onClick={() => onTabChange(tab)}
            onMouseEnter={() => setHoveredTab(tab)}
            onMouseLeave={() => setHoveredTab(null)}
            style={{
              position: 'relative',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 4,
              padding: '8px 16px',
              background: isActive
                ? 'linear-gradient(135deg, rgba(34,211,238,0.2) 0%, rgba(34,211,238,0.1) 100%)'
                : isHovered
                ? 'rgba(34,211,238,0.07)'
                : 'transparent',
              border: isActive ? '1px solid rgba(34,211,238,0.4)' : '1px solid transparent',
              borderRadius: 14,
              cursor: 'pointer',
              transition: 'all 260ms cubic-bezier(0.34,1.56,0.64,1)',
              transform: isHovered ? 'translateY(-4px) scale(1.05)' : 'translateY(0)',
              filter: isActive ? 'drop-shadow(0 8px 24px rgba(34,211,238,0.22))' : 'drop-shadow(0 0px 0px transparent)',
              outline: 'none',
              whiteSpace: 'nowrap',
              minWidth: 60,
              fontFamily: 'var(--font-display)',
              fontSize: '0.72rem',
              fontWeight: isActive ? 700 : 600,
              color: isActive ? 'var(--accent)' : isHovered ? 'var(--text-primary)' : 'var(--text-muted)',
              letterSpacing: isActive ? '0.08em' : '0.04em',
            }}
          >
            {/* 3D Icon effect */}
            <span
              style={{
                fontSize: '1.4rem',
                display: 'block',
                transform: isActive ? 'rotate(12deg) scale(1.2)' : isHovered ? 'rotate(6deg) scale(1.1)' : 'rotate(0deg) scale(1)',
                transition: 'transform 260ms cubic-bezier(0.34,1.56,0.64,1)',
                textShadow: isActive ? '0 4px 12px rgba(34,211,238,0.35)' : 'none',
              }}
            >
              {tabIcons[tab] || '•'}
            </span>

            {/* Label */}
            <span style={{ fontSize: '0.65rem', letterSpacing: '0.02em' }}>{tab}</span>

            {/* Active indicator - glowing line */}
            {isActive && (
              <div
                style={{
                  position: 'absolute',
                  bottom: -8,
                  height: 2,
                  width: '60%',
                  background: 'linear-gradient(90deg, transparent 0%, var(--accent) 50%, transparent 100%)',
                  borderRadius: 1,
                  boxShadow: '0 0 12px var(--accent), 0 0 24px rgba(34,211,238,0.45)',
                  animation: 'glow 2s ease-in-out infinite',
                }}
              />
            )}
          </button>
        );
      })}

      <style>{`
        @keyframes glow {
          0%, 100% { box-shadow: 0 0 8px var(--accent), 0 0 16px rgba(99,179,237,0.4); }
          50% { box-shadow: 0 0 16px var(--accent), 0 0 32px rgba(99,179,237,0.6); }
        }
      `}</style>
    </nav>
  );
}
