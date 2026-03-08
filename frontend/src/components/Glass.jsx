/**
 * Glass.jsx — shared wrapper that uses liquid-glass-react where it makes
 * sense (cards, panels, modals, sidebars) and falls back to a CSS-only
 * frosted style for tiny atoms (chips, badges, tooltips).
 *
 * Usage:
 *   import Glass from './Glass'
 *   <Glass>…content…</Glass>
 *   <Glass card>…</Glass>        ← adds card padding/radius defaults
 *   <Glass modal>…</Glass>       ← heavy blur, bigger radius
 *   <Glass subtle>…</Glass>      ← very light tint (stat tiles, rows)
 */
import React from 'react';
import LiquidGlass from 'liquid-glass-react';

export default function Glass({
  children,
  card,
  modal,
  subtle,
  className = '',
  style = {},
  onClick,
  ...rest
}) {
  // Presets
  const presets = modal
    ? { displacementScale: 70, blurAmount: 0.12, saturation: 160, aberrationIntensity: 2.5, elasticity: 0.30, cornerRadius: 28 }
    : subtle
    ? { displacementScale: 30, blurAmount: 0.03, saturation: 120, aberrationIntensity: 0.8, elasticity: 0.10, cornerRadius: 14 }
    : card
    ? { displacementScale: 52, blurAmount: 0.07, saturation: 145, aberrationIntensity: 1.6, elasticity: 0.20, cornerRadius: 20 }
    : { displacementScale: 52, blurAmount: 0.07, saturation: 145, aberrationIntensity: 1.6, elasticity: 0.20, cornerRadius: 20 };

  return (
    <LiquidGlass
      {...presets}
      padding="0px"
      className={className}
      style={{ width: '100%', ...style }}
      onClick={onClick}
      {...rest}
    >
      {children}
    </LiquidGlass>
  );
}
