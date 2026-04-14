# 🎮 Difficulty Levels System

## Overview

The Finance Bandersnatch difficulty system provides personalized learning experiences based on player experience level. As players progress through quarters, new features unlock progressively, making the learning curve smooth and engaging.

## Experience Levels

### 🟢 **BEGINNER**
- **For**: Players new to finance/investing
- **Dashboard**: Minimal, focused interface
- **Features**:
  - Quarters 1: Basic stocks only (buy/sell/hold)
  - Quarter 2: Stock strategies (stop-loss, DCA)
  - Quarter 3: Gold trading, leverage
  - Quarter 4+: All features unlocked
- **Available Tabs** (progressive):
  - Q1-2: Portfolio, Trade, Decisions, Education
  - Q3+: ... + Chart
  - Q4+: ... + Leaderboard
- **Metrics**: Simple (net worth, daily P&L only)
- **Guidance**: High - lots of helpful tooltips and suggestions
- **Best for**: Learning fundamentals, building confidence

### 🟡 **INTERMEDIATE**
- **For**: Players with basic finance knowledge
- **Dashboard**: Balanced complexity
- **Features**:
  - Q1: All asset classes available (crypto, bonds, real estate)
  - Q2+: Advanced metrics visible
- **Available Tabs** (from Q1):
  - Portfolio, Trade, Decisions, Education, Chart, Leaderboard
  - Q3+: Advanced Trading tab unlocks
- **Metrics**: Complex (P&L %, tax details, sector allocation, risk metrics)
- **Guidance**: Medium - selective helpful hints
- **Best for**: Intermediate players wanting flexibility

### 🔴 **ADVANCED**
- **For**: Experienced investors, competitive players
- **Dashboard**: Comprehensive professional interface
- **Features**:
  - Q1: Full suite available
  - All advanced tools enabled (backtesting data, API considerations)
- **Available Tabs** (from Q1):
  - Portfolio, Advanced Trading, Decisions, Chart, Leaderboard
- **Metrics**: All metrics, Greek letters, advanced analytics
- **Guidance**: Minimal - let them figure it out
- **Best for**: Power users, competitive leaderboard players

## Feature Unlock Schedule

### Beginner Path
```
Quarter 1  → Basic Stocks (buy/sell/hold)
Quarter 2  → Stock Strategies (stop-loss, DCA)  
Quarter 3  → Gold & Leverage
Quarter 4+ → Everything Unlocked (Crypto, Bonds, Real Estate)
```

### Intermediate Path
```
Quarter 1+ → All Assets & Strategies Available
           → Standard Metrics (P&L %, Tax, Sector)
```

### Advanced Path
```
Quarter 1+ → Full Professional Dashboard
           → All Features Enabled
           → Advanced Metrics & Analytics
```

## UI/UX Changes Based on Difficulty

### Dashboard Complexity

| Aspect | Beginner | Intermediate | Advanced |
|--------|----------|-------------|----------|
| **Tab Count** | 4-6 (progressive) | 6-7 | 6 (dense) |
| **Metrics Shown** | 3-5 key metrics | 8-12 metrics | 15+ metrics |
| **Advanced Tools** | Hidden until Q3+ | Always visible | Always visible |
| **Tooltips** | Extensive | Moderate | Minimal |
| **Suggestions** | Frequent | Occasional | None |
| **Chart Complexity** | Simple line chart | Multi-line, flags | Advanced technical |

### Action Availability

**Beginner Q1**:
```
✓ buy/sell/hold
✗ take_loan (added Q3)
✗ crypto, bonds, real estate
```

**Intermediate Q1**:
```
✓ buy/sell/hold
✓ take_loan, repay_debt
✓ buy_crypto, sell_crypto
✓ buy_bond
✓ buy_real_estate
✓ set_stop_loss, set_dca
```

**Advanced Q1**:
```
✓ ALL actions
✓ Advanced features (backtesting, scenario analysis)
```

## API Implementation

### Get Difficulty Configuration
```
GET /api/difficulty/config?simulation_id=<id>
```

**Response**:
```json
{
  "experience_level": "beginner",
  "current_quarter": 2,
  "dashboard_complexity": "minimal",
  "available_tabs": ["Portfolio", "Trade", "Decisions", "Education"],
  "unlocked_features": ["basic_stocks", "stock_strategies"],
  "available_actions": ["buy", "sell", "hold"],
  "show_metrics": {
    "complex_metrics": false,
    "advanced_trading": false,
    "sector_allocation": false,
    "tax_details": false
  },
  "guidance": {
    "guidance_level": "high",
    "suggestion_frequency": "high"
  },
  "next_unlock": {
    "quarter": 3,
    "features": ["gold", "leverage"]
  }
}
```

### Action Filtering
When processing quarter, the backend automatically filters invalid actions based on the user's experience level and quarter count.

## Frontend Integration

### useDifficulty Hook
```javascript
import { useDifficulty } from '../App';

function MyComponent() {
  const difficulty = useDifficulty();
  
  // Check if feature is available
  if (difficulty?.show_metrics.advanced_trading) {
    return <AdvancedTradingPanel />;
  }
  
  // Show available tabs
  const tabs = difficulty?.available_tabs || [];
  
  // Get next unlock
  if (difficulty?.next_unlock) {
    return <FeatureUnlockPreview nextUnlock={difficulty.next_unlock} />;
  }
}
```

## Text Readability Improvements

### CSS Enhancements (global.css)
- **Base font size**: 16px (up from 14px)
- **Line height**: 1.7 (up from 1.6)
- **Letter spacing**: Added 0.3px for body text
- **Form inputs**: 0.95rem font with 1.5 line height
- **Labels**: 0.75rem (up from 0.60rem), improved contrast
- **Buttons**: 0.90rem (up from 0.82rem), bolder text
- **Card titles**: 0.80rem with 600 weight (up from 0.62rem 400)
- **Headings**: Proper scale (h1: clamp(1.8rem, 5vw, 2.8rem))
- **Paragraphs**: 0.95rem with 1.8 line height

### Color Contrast Improvements
- Form labels: `--text-secondary` (better contrast than `--text-muted`)
- Button text: Increased font-weight to 600-700
- Navigation tabs: Better hover states

## Progressive Learning Journey

### Beginner Journey
1. **Month 1 (Q1-Q2)**: Learn buy/sell mechanics, understand market impact
2. **Month 2-3 (Q3-Q4)**: Discover advanced strategies, try gold/leverage
3. **Month 4+ (Q4+)**: Full suite unlocked, ready for intermediate

### Intermediate Journey
1. **Immediate**: Full feature access, but guided suggestions help
2. **Key learning**: Tax efficiency, sector allocation, risk management
3. **Progression**: Climb leaderboard, refine strategies

### Advanced Journey
1. **Immediate**: Professional dashboard, no handholding
2. **Focus**: Optimal returns, competitive scoring
3. **Tools**: Advanced metrics, scenario analysis

## Configuration Files

### Backend: `difficulty_engine.py`

The difficulty engine defines:
- Experience level enums
- Configuration blocks (BEGINNER_CONFIG, INTERMEDIATE_CONFIG, ADVANCED_CONFIG)
- Helper functions:
  - `get_difficulty_config(level)` 
  - `get_available_tabs(level, quarter)`
  - `get_unlocked_features(level, quarter)`
  - `filter_actions_by_difficulty(actions, level, quarter)`
  - `get_dashboard_view(level, quarter)`

### Frontend: `App.jsx` & `Dashboard.jsx`

- `DifficultyContext`: Provides difficulty config to all components
- `useDifficulty()` hook: Access difficulty in any component
- Dashboard tab filtering: Shows only available tabs

## Future Enhancements

1. **Dynamic Difficulty Adjustment**: Increase difficulty if player performs well
2. **Achievement-based Unlocks**: Special features for completing certain goals
3. **Seasonal Challenges**: Limited-time advanced scenarios
4. **Custom Difficulty**: Allow players to set their own difficulty curve
5. **Performance Analytics**: Show learners how they compare to their cohort
6. **Adaptive Guidance**: AI-powered tooltips based on player behavior

## Example: Adding a New Feature

To add a new feature with difficulty gating:

### 1. Update `difficulty_engine.py`
```python
BEGINNER_CONFIG["feature_unlock_schedule"][5] = ["new_feature"]
INTERMEDIATE_CONFIG["feature_unlock_schedule"][1].append("new_feature")
ADVANCED_CONFIG["feature_unlock_schedule"][1].append("new_feature")
```

### 2. Update Dashboard/Component
```javascript
const difficulty = useDifficulty();
const hasFeature = difficulty?.unlocked_features.includes("new_feature");

if (hasFeature) {
  return <NewFeatureComponent />;
}

// Show coming soon or locked state
return <LockedFeaturePlaceholder />;
```

### 3. Add Backend Filtering (if needed)
```python
def process_quarter(...):
    actions = filter_actions_by_difficulty(actions, user.experience_level, sim.current_quarter)
```

---

**Last Updated**: Q4 2024  
**Version**: 2.0 (Full Difficulty System)
