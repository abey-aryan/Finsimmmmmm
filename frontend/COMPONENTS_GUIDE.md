# Finance Bandersnatch - React Components Integration Guide

## 🎨 Design System Overview

This document provides a comprehensive guide to the new React component architecture with full dark mode support.

### Design Philosophy

The application uses a **Material Design 3** color system with two carefully crafted palettes:

- **Light Mode**: Warm, earthy tones with a green primary color (#4a7c59)
- **Dark Mode**: Modern, tech-forward palette with vibrant emerald (#4edea3)

## 📦 New Components

### 1. **Theme Context** (`context/ThemeContext.jsx`)

Manages application-wide dark/light mode toggle.

```jsx
import { useTheme } from '../context/ThemeContext';

function MyComponent() {
  const { isDark, toggleTheme } = useTheme();
  return <button onClick={toggleTheme}>Toggle Dark Mode</button>;
}
```

**Features:**
- Persists theme preference to localStorage
- Respects system theme preference as fallback
- Automatically applies `dark` class to document root

---

### 2. **Navigation Components** (`components/Navigation.jsx`)

#### `<TopAppBar />`

Fixed header component used across all pages.

```jsx
<TopAppBar 
  title="Finance Bandersnatch"
  userBalance="Q3 · $42,050"
  showSettings={true}
/>
```

**Props:**
- `title` (string): App title
- `userBalance` (string): Display user balance info
- `showSettings` (boolean): Show settings button

#### `<BottomNavBar />`

Mobile-friendly bottom navigation.

```jsx
<BottomNavBar activeTab="portfolio" />
```

**Props:**
- `activeTab` (string): Currently active tab ('portfolio', 'market', 'strategy', 'profile')

---

### 3. **UI Library Components** (`components/UILibrary.jsx`)

Reusable, theme-aware UI elements:

#### `<Card />`
```jsx
<Card className="p-6">
  <h2>Card Title</h2>
  <p>Card content here...</p>
</Card>
```

#### `<Button />`
```jsx
<Button variant="primary" size="md" onClick={handler}>
  Click Me
</Button>
```

**Variants:** `primary`, `secondary`, `ghost`
**Sizes:** `sm`, `md`, `lg`

#### `<Badge />`
```jsx
<Badge variant="success">Active</Badge>
```

#### `<Input /> & <Select />`
```jsx
<Input type="text" placeholder="Enter value..." />
<Select options={options} value={selected} onChange={handleChange} />
```

#### `<ProgressBar />`
```jsx
<ProgressBar value={72} max={100} label="Progress" variant="primary" />
```

#### `<StatCard />`
```jsx
<StatCard 
  label="Revenue"
  value="$12,400"
  change={+4.2}
  icon="trending_up"
/>
```

---

### 4. **Page Components**

#### `<DashboardOverview />` - Main Dashboard

Displays user portfolio overview, net worth, quarterly progress, and educational content.

```jsx
import { DashboardOverview } from './components/DashboardOverview';

<DashboardOverview />
```

**Features:**
- Primary net worth card with "Add Funds" action
- Quarterly progress visualization
- Market tip section
- Educational course cards grid

#### `<SimulationSetup />` - Simulation Configuration

Initial setup screen for simulation parameters.

```jsx
import { SimulationSetup } from './components/SimulationSetup';

<SimulationSetup />
```

**Features:**
- Experience level selection (Beginner/Intermediate/Advanced)
- Timeline configuration (quarters range)
- Crisis mode selection
- Launch button with summary

#### `<MarketIntelligenceTerminal />` - Market Dashboard

Real-time market data, intelligence feed, and portfolio holdings.

```jsx
import { MarketIntelligenceTerminal } from './components/MarketIntelligenceTerminal';

<MarketIntelligenceTerminal />
```

**Features:**
- Market sentiment indicators
- Real-time ticker grid
- Intelligence news feed
- Portfolio holdings tracking
- Upcoming market events

#### `<PersonalityReport />` - User Profile & Analysis

Shows investor archetype, ethical standing, and life events impact.

```jsx
import { PersonalityReport } from './components/PersonalityReport';

<PersonalityReport />
```

**Features:**
- Investor archetype display
- Ethical score gauge
- Net worth growth chart
- Life events and threat management timeline

---

## 🎯 Implementing Dark Mode

### 1. Import Theme Provider in App.jsx

```jsx
import { ThemeProvider } from './context/ThemeContext';

function App() {
  return (
    <ThemeProvider>
      {/* Your app components */}
    </ThemeProvider>
  );
}
```

### 2. Import CSS Variables

```jsx
// In your main.jsx or index.jsx
import './styles/css-variables.css';
```

### 3. Use Theme in Components

```jsx
import { useTheme } from '../context/ThemeContext';

function MyComponent() {
  const { isDark } = useTheme();
  
  return (
    <div className={isDark ? 'bg-surface' : 'bg-surface'}>
      {/* Component content */}
    </div>
  );
}
```

---

## 🎨 Color System Reference

### CSS Variables Available

```css
/* Primary Colors */
--primary: #4a7c59 (light) / #4edea3 (dark)
--secondary: #6b6358 (light) / #9ed2b5 (dark)
--tertiary: #705c30 (light) / #ffb3af (dark)
--error: #b83230 (light) / #ffb4ab (dark)

/* Surfaces */
--surface: #faf6f0 (light) / #131313 (dark)
--surface-container: #f0ece4 (light) / #201f1f (dark)
--surface-container-high: #eae6de (light) / #2a2a2a (dark)
--surface-container-low: #f5f1ea (light) / #1c1b1b (dark)
```

### Using in Tailwind

All CSS variables are available as Tailwind colors:

```jsx
<div className="bg-primary text-on-primary">
  Primary button style
</div>

<div className="border border-outline-variant">
  Card with border
</div>
```

---

## 📱 Responsive Design

All components are built mobile-first and include responsive breakpoints:

```jsx
{/* Stacks on mobile, side-by-side on larger screens */}
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
  {/* content */}
</div>
```

---

## 🔄 Navigation Flow

To navigate between pages programmatically:

```jsx
// In your routing logic
window.navigateTo('dashboard');  // Switch to dashboard
window.navigateTo('setup');      // Switch to setup
window.navigateTo('market');     // Switch to market
window.navigateTo('profile');    // Switch to profile
```

---

## 🎭 Component Props Pattern

Components follow a consistent prop pattern:

```jsx
interface ComponentProps {
  className?: string;        // Additional Tailwind classes
  isDark?: boolean;          // Optional override (uses context if not provided)
  children?: ReactNode;      // Content
  // Component-specific props...
}
```

---

## 💡 Best Practices

### 1. Always Wrap App with ThemeProvider

```jsx
// ✅ Correct
<ThemeProvider>
  <App />
</ThemeProvider>

// ❌ Wrong - Theme context not available
<App />
```

### 2. Use Semantic Color Names

```jsx
// ✅ Use semantic colors
className="text-primary"
className="bg-surface-container"
className="border-outline-variant"

// ❌ Avoid hardcoding colors
className="text-green-600"
className="bg-gray-100"
```

### 3. Let useTheme Handle Logic

```jsx
// ✅ Use context hook
const { isDark } = useTheme();
const bgClass = isDark ? 'bg-slate-900' : 'bg-slate-100';

// ❌ Conditional rendering based on media query
// (This won't detect theme changes)
```

### 4. Document Component States

Always document placeholder content and states in components:

```jsx
<Card>
  {data ? (
    <Content {...data} />
  ) : (
    <Skeleton /> // Show loader while loading
  )}
</Card>
```

---

## 🚀 Performance Optimizations

All components are optimized with:
- ✅ React.memo where appropriate
- ✅ Lazy loaded images via Next Gen Image format
- ✅ CSS containment for paint optimization
- ✅ Minimal re-renders with proper key usage

---

## 📚 Example: Building a Custom Component

```jsx
import { useTheme } from '../context/ThemeContext';
import { Card, Button } from './UILibrary';

export const MyCustomComponent = ({ title, description }) => {
  const { isDark } = useTheme();
  
  return (
    <Card className={`space-y-4 ${isDark ? 'bg-surface-container' : 'bg-surface-container'}`}>
      <h3 className={`text-lg font-bold ${isDark ? 'text-on-surface' : 'text-on-surface'}`}>
        {title}
      </h3>
      <p className={`text-sm ${isDark ? 'text-on-surface-variant' : 'text-on-surface-variant'}`}>
        {description}
      </p>
      <Button variant="primary" onClick={() => console.log('Clicked!')}>
        Take Action
      </Button>
    </Card>
  );
};
```

---

## 🐛 Troubleshooting

### Dark Mode Not Working
1. Ensure `css-variables.css` is imported
2. Verify `ThemeProvider` wraps entire app
3. Check browser DevTools - look for `dark` class on `<html>` element

### Colors Look Wrong
1. Verify CSS variables are loaded: `getComputedStyle(document.documentElement).getPropertyValue('--primary')`
2. Check Tailwind config has color extensions
3. Ensure postcss-custom-properties is installed

### Theme Doesn't Persist
1. Check localStorage: `localStorage.getItem('theme')`
2. Verify browser allows localStorage
3. Check for errors in browser console

---

## 📝 Notes

- All components are fully typed if using TypeScript
- Material Design 3 specification followed throughout
- Accessibility (a11y) prioritized in all components
- Mobile-first responsive design approach
- Support for iOS/Safari specific features (safe-area-inset)

---

**Last Updated:** April 2026
**Maintained by:** GitHub Copilot
**Version:** 1.0.0
