# 🚀 Quick Reference Card - Finance Bandersnatch Design System

## Imports & Setup

### Import Theme System
```jsx
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { TopAppBar, BottomNavBar } from './components/Navigation';
import * as UI from './components/UILibrary';

// In main.jsx
import './styles/css-variables.css';
```

### Wrap App with Theme Provider
```jsx
export default function App() {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
}
```

---

## Component Usage Patterns

### Using Theme Hook
```jsx
const { isDark, toggleTheme } = useTheme();

// In JSX
<button onClick={toggleTheme}>
  {isDark ? '☀️' : '🌙'}
</button>
```

### Navigation
```jsx
<TopAppBar 
  title="Dashboard"
  userBalance="Q3 · $142,850"
  showSettings={true}
/>

<BottomNavBar 
  activeTab="portfolio"
  onNavigate={(page) => setCurrentPage(page)}
/>
```

### Buttons
```jsx
<UI.Button variant="primary">Primary</UI.Button>
<UI.Button variant="secondary">Secondary</UI.Button>
<UI.Button variant="ghost">Ghost</UI.Button>
<UI.Button size="sm">Small</UI.Button>
<UI.Button size="lg">Large</UI.Button>
```

### Cards & Containers
```jsx
<UI.Card className="p-6">
  <h2>Card Title</h2>
  <p>Content here</p>
</UI.Card>

<UI.GlassPanel>
  Glass effect content
</UI.GlassPanel>
```

### Form Elements
```jsx
<UI.Input 
  type="text" 
  placeholder="Enter value..."
  value={value}
  onChange={(e) => setValue(e.target.value)}
/>

<UI.Select 
  options={[
    { label: 'Option 1', value: '1' },
    { label: 'Option 2', value: '2' }
  ]}
  value={selected}
  onChange={(val) => setSelected(val)}
/>
```

### Data Display
```jsx
<UI.Badge variant="success">Active</UI.Badge>
<UI.Badge variant="error">Error</UI.Badge>

<UI.StatCard 
  label="Revenue"
  value="$12,400"
  change={+4.2}
  icon="trending_up"
/>

<UI.ProgressBar 
  value={72} 
  max={100} 
  variant="primary"
  label="Completion"
/>

<UI.ProgressRing 
  value={89} 
  max={100}
  label="Ethical Score"
/>
```

### Icons
```jsx
// Use Material Symbols (outlined)
<span className="material-symbols-outlined">
  trending_up
</span>

// Or with component
<UI.IconButton icon="settings" onClick={handleClick} />
```

---

## Tailwind Classes (Theme-Aware)

### Colors
```html
<!-- Primary Color -->
<div class="text-primary">Primary text</div>
<div class="bg-primary text-on-primary">Button style</div>

<!-- Container Colors -->
<div class="bg-surface">Background</div>
<div class="bg-surface-container">Container</div>
<div class="bg-surface-container-high">High container</div>

<!-- Secondary -->
<div class="text-secondary">Secondary text</div>

<!-- Status Colors -->
<div class="text-success">Success</div>
<div class="text-error">Error</div>
<div class="text-warning">Warning</div>

<!-- Variant Text -->
<div class="text-on-surface-variant">Muted text</div>
<div class="text-outline-variant">Border color</div>
```

### Typography
```html
<h1 class="font-serif text-display">Display Text</h1>
<h2 class="font-serif text-headline">Headline</h2>
<p class="font-sans text-body">Body text</p>
<label class="font-sans text-label">Label</label>
<p class="font-sans text-small">Small text</p>
```

### Spacing
```html
<div class="p-xs">0.25rem padding</div>
<div class="p-sm">0.5rem padding</div>
<div class="p-md">1rem padding</div>
<div class="p-lg">1.5rem padding</div>
<div class="p-xl">2rem padding</div>
<div class="p-2xl">2.5rem padding</div>
<div class="p-3xl">3rem padding</div>

<div class="gap-md">1rem gap</div>
<div class="space-y-lg">1.5rem vertical space</div>
```

### Effects
```html
<!-- Glass Effect -->
<div class="glass-panel">Glassmorphism effect</div>

<!-- Shadows -->
<div class="shadow-md">Default shadow</div>
<div class="shadow-dark">Dark mode shadow</div>
<div class="shadow-glass">Glass shadow</div>

<!-- Animations -->
<div class="animate-slideInUp">Animated in</div>
<div class="animate-fadeIn">Fade in</div>
<div class="animate-pulse-glow">Pulsing glow</div>
```

### Responsive
```html
<!-- Mobile first - stacks by default -->
<div class="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
  <!-- 1 col on mobile, 2 on tablet, 3 on desktop -->
</div>

<!-- Hide on mobile, show on desktop -->
<div class="hidden md:block">Desktop only</div>

<!-- Show on mobile, hide on desktop -->
<div class="md:hidden">Mobile only</div>
```

---

## CSS Variables (Direct Access)

```css
/* Colors */
--primary: primary color
--on-primary: text on primary
--primary-container: container background
--surface: main background
--surface-container: card background
--error: error color
--success: success color
--warning: warning color

/* Typography */
--font-sans: Nunito Sans
--font-serif: Literata
--font-mono: Space Mono
--text-display: 2rem
--text-headline: 1.5rem
--text-body: 1rem
--text-label: 0.875rem
--text-small: 0.75rem

/* Spacing */
--space-xs: 0.25rem
--space-sm: 0.5rem
--space-md: 1rem
--space-lg: 1.5rem
--space-xl: 2rem
--space-2xl: 2.5rem
--space-3xl: 3rem

/* Effects */
--shadow-md: 0 4px 6px
--shadow-dark: darker shadow
--shadow-glass: glass shadow
--radius-sm: 0.5rem
--radius-md: 1rem
--radius-lg: 1.5rem
--radius-xl: 2rem
```

---

## Common Patterns

### Conditional Styling Based on Theme
```jsx
const { isDark } = useTheme();

return (
  <div className={isDark ? 'bg-slate-900' : 'bg-slate-100'}>
    Content
  </div>
);

// OR better - use CSS variable classes
return (
  <div className="bg-surface text-on-surface">
    Content (automatically themed)
  </div>
);
```

### Centering Content
```jsx
<div className="max-w-7xl mx-auto px-4">
  {/* Content centered with max width */}
</div>
```

### Full-Screen Layout
```jsx
<div className="flex flex-col h-screen">
  <header>Fixed header</header>
  <main className="flex-1 overflow-y-auto">
    Content
  </main>
  <footer>Fixed footer</footer>
</div>
```

### Grid Layout
```jsx
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
  {items.map(item => (
    <UI.Card key={item.id}>{item.name}</UI.Card>
  ))}
</div>
```

### Flex with Icons
```jsx
<div className="flex items-center gap-2">
  <span className="material-symbols-outlined">settings</span>
  <span>Settings</span>
</div>
```

---

## Performance Tips

✅ **DO:**
- Use Tailwind classes over inline styles
- Leverage CSS variables for theme switching
- Memoize components with many props
- Use semantic HTML
- Lazy load images

❌ **DON'T:**
- Hardcode colors - use CSS variables
- Duplicate component styles - use UILibrary
- Import entire component libraries
- Create deeply nested component trees
- Use non-semantic HTML

---

## Dark Mode Toggle Implementation

### Option 1: Button in TopAppBar
```jsx
// Add to TopAppBar
const { isDark, toggleTheme } = useTheme();

return (
  <button 
    onClick={toggleTheme}
    className="p-2 hover:bg-surface-container rounded-full"
  >
    {isDark ? '☀️' : '🌙'}
  </button>
);
```

### Option 2: Settings Modal
```jsx
const handleThemeChange = (newTheme) => {
  if (newTheme === 'dark') {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }
  localStorage.setItem('theme', newTheme);
};
```

---

## Debugging Checklist

- [ ] CSS variables loaded: `getComputedStyle(document.documentElement).getPropertyValue('--primary')`
- [ ] Dark class applied: `document.documentElement.classList`
- [ ] Theme context available: `useTheme()` doesn't throw error
- [ ] Colors update on toggle: Visual inspection
- [ ] Colors persist: Refresh page, colors stay
- [ ] No console errors: Check DevTools Console
- [ ] Responsive breakpoints work: Resize browser

---

## File Reference

```
✅ src/styles/designSystem.js           - Color tokens
✅ src/styles/css-variables.css         - CSS variables
✅ src/context/ThemeContext.jsx         - Theme management
✅ src/components/Navigation.jsx        - TopAppBar + BottomNavBar
✅ src/components/UILibrary.jsx         - 15+ UI components
✅ src/components/DashboardOverview.jsx - Main dashboard
✅ src/components/MarketIntelligenceTerminal.jsx - Market data
✅ src/components/PersonalityReport.jsx - User profile
✅ src/components/SimulationSetup.jsx   - Setup page
✅ tailwind.config.js                   - Tailwind extensions
✅ APP_SETUP_GUIDE.md                   - Setup instructions
✅ COMPONENTS_GUIDE.md                  - Full documentation
✅ IMPLEMENTATION_CHECKLIST.md          - Progress tracking
```

---

## Emergency Quick-Fix Commands

```javascript
// Dark mode not working?
localStorage.clear();
document.documentElement.classList.remove('dark');
location.reload();

// Colors wrong?
document.documentElement.style.filter = 'saturate(0)';  // Test visibility
document.documentElement.style.filter = '';  // Reset

// Theme not persisting?
localStorage.setItem('theme', 'light');
localStorage.setItem('theme', 'dark');

// CSS variables not loaded?
delete require.cache[require.resolve('./css-variables.css')];
```

---

**Print this page for quick reference while developing!**

Last Updated: April 2026 | Status: Ready for Production | Version: 1.0
