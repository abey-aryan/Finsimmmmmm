import React, { useState, useEffect } from 'react';

const STEPS = [
  {
    id: 'welcome',
    tag: 'INTRODUCTION',
    title: 'What is Finance Bandersnatch?',
    icon: '🌐',
    color: 'var(--accent)',
    colorDim: 'var(--accent-dim)',
    summary: 'A branching financial simulation. Every quarter, every choice — shapes your financial future.',
    content: [
      {
        type: 'intro',
        text: 'Finance Bandersnatch is a financial flight simulator. You live a financial life across 20 quarters (5 years), making real decisions — invest, borrow, dodge scams, survive crises — and see exactly how your behaviour shapes your wealth.',
      },
      {
        type: 'grid',
        items: [
          { icon: '📈', label: '20 Quarters', desc: '5 simulated years of decisions' },
          { icon: '🧠', label: 'Behavioral AI', desc: 'Tracks your investor personality' },
          { icon: '⚡', label: 'Live Markets', desc: 'Real market regimes: crash to boom' },
          { icon: '🏆', label: 'Leaderboard', desc: 'Ranked by wealth + ethics + tax' },
        ],
      },
      {
        type: 'callout',
        icon: '💡',
        color: 'var(--accent)',
        text: "Unlike other finance apps, here you don't just watch charts — you make every call under real market pressure.",
      },
    ],
  },
  {
    id: 'lifemode',
    tag: 'STEP 1',
    title: 'Choose Your Life Mode',
    icon: '🎭',
    color: 'var(--purple)',
    colorDim: 'var(--purple-dim)',
    summary: 'Your starting wealth, salary, and debt — pick a life that challenges you.',
    content: [
      {
        type: 'text',
        text: "Your Life Mode sets your starting financial position. It isn't just a difficulty level — it's a completely different set of constraints, opportunities, and risks.",
      },
      {
        type: 'modes',
        items: [
          { icon: '💼', name: 'Corporate Employee', cash: '$13k–$37k', debt: '$10k–$50k', salary: '$70k–$100k/yr', tip: 'Stable income, low risk. Best starting point for new players.' },
          { icon: '🛡️', name: 'Conservative Investor', cash: '$30k–$70k', debt: '$2k–$18k', salary: '$60k–$80k/yr', tip: 'Head start in cash and gold. The challenge is beating inflation.' },
          { icon: '🏖️', name: 'Retiree', cash: '$40k–$120k', debt: '~$0', salary: '$23k–$33k/yr (pension)', tip: 'Wealth preservation is everything. One big crash can end it.' },
          { icon: '🏛️', name: 'Inheritor', cash: '$40k–$200k', debt: '$0', salary: '$25k–$65k/yr', tip: 'Rich start, low financial literacy. Easy to squander fast.' },
          { icon: '🛵', name: 'Gig Worker', cash: '$1k–$7k', debt: '$6k–$30k', salary: '$16k–$48k/yr (variable)', tip: 'Income swings 40–180% per quarter. Budget tightly.' },
          { icon: '🏪', name: 'Small Business Owner', cash: '$5k–$35k', debt: '$30k–$150k', salary: '$40k–$110k/yr', tip: 'High variance income. Asset-rich but heavily leveraged.' },
          { icon: '🌍', name: 'Immigrant Worker', cash: '$3k–$13k', debt: '$4k–$20k', salary: '$34k–$62k/yr', tip: 'Remittances drain $2.5k/quarter automatically. Plan around it.' },
          { icon: '🎓', name: 'Recent Graduate', cash: '$0–$4k', debt: '$30k–$100k', salary: '$34k–$70k/yr', tip: 'Sky-high student debt, no savings. First goal: stop the bleeding.' },
          { icon: '🚀', name: 'Startup Founder', cash: '$2k–$18k', debt: '$40k–$120k', salary: '$20k–$60k/yr', tip: 'High variance. Could 10x or go bankrupt within 5 quarters.' },
          { icon: '👩‍👧', name: 'Single Parent', cash: '$2k–$10k', debt: '$15k–$55k', salary: '$46k–$70k/yr', tip: 'Childcare costs $4.5k/quarter automatically. Zero safety net.' },
          { icon: '📈', name: 'Aggressive Trader', cash: '$1k–$9k', debt: '$15k–$65k', salary: '$40k–$80k/yr', tip: 'Leverage plays. High reward, ruin risk is very real.' },
          { icon: '⛓️', name: 'Debt Heavy', cash: '$1k–$5k', debt: '$100k–$200k', salary: '$45k–$65k/yr', tip: 'Extreme mode. Every decision is survival-first.' },
          { icon: '₿', name: 'Crypto Native', cash: '$1k–$5k', debt: '$10k–$40k', salary: '$40k–$90k/yr', tip: 'Starts with BTC + ETH. Swings 2x harder than stocks.' },
        ],
      },
      {
        type: 'callout',
        icon: '🎯',
        color: 'var(--purple)',
        text: 'Beginner tip: Start with Corporate Employee or Conservative Investor to learn the system before trying high-variance modes.',
      },
    ],
  },
  {
    id: 'crisis',
    tag: 'STEP 2',
    title: 'Pick Your Crisis Pack',
    icon: '🌪️',
    color: 'var(--gold)',
    colorDim: 'var(--gold-dim)',
    summary: 'The macro environment your simulation runs in. Same choices — completely different outcomes.',
    content: [
      {
        type: 'text',
        text: "The Crisis Pack sets the economic backdrop for your entire simulation. The same investment strategy that works in a Tech Boom can destroy you in a Financial Crisis. This is the biggest differentiator between runs.",
      },
      {
        type: 'crises',
        items: [
          { icon: '🌐', name: 'Normal', color: 'var(--green)', desc: 'Mixed conditions. Crashes happen but recover. Great for learning.', regimes: ['bull', 'neutral', 'bear', 'crash', 'boom'] },
          { icon: '🤖', name: 'Tech Boom', color: 'var(--accent)', desc: 'Extended bull runs. Growth stocks surge. But a crash is always coming.', regimes: ['boom', 'boom', 'bull', 'bull', 'crash'] },
          { icon: '🌿', name: 'Green Transition', color: 'var(--green)', desc: 'Clean tech and EV surge. Oil majors collapse. Good overall growth.', regimes: ['bull', 'bull', 'boom', 'neutral', 'bear'] },
          { icon: '💸', name: 'Hyperinflation', color: 'var(--gold)', desc: 'Gold outperforms. Cash loses value rapidly. Debt becomes deadly.', regimes: ['bull', 'neutral', 'bear', 'crash', 'bear'] },
          { icon: '📉', name: 'Stagflation', color: 'var(--gold)', desc: 'High inflation + stagnant growth. The worst combo for investors.', regimes: ['bear', 'neutral', 'bear', 'crash', 'neutral'] },
          { icon: '❄️', name: 'Crypto Winter', color: 'var(--accent)', desc: 'Crypto collapses 80%+. Contagion spreads into tech stocks.', regimes: ['bear', 'neutral', 'bear', 'neutral', 'bull'] },
          { icon: '⚔️', name: 'War Economy', color: '#fb923c', desc: 'High volatility. Gold and energy hold. Consumer stocks suffer.', regimes: ['neutral', 'bear', 'bear', 'crash', 'neutral'] },
          { icon: '💥', name: 'Financial Crisis', color: 'var(--red)', desc: 'Extended bear and crash cycles. Staying liquid beats chasing returns.', regimes: ['crash', 'crash', 'bear', 'bear', 'neutral'] },
          { icon: '🦠', name: 'Pandemic', color: '#ff4d6d', desc: 'Lockdowns + supply chain collapse. Triple volatility. Extreme mode.', regimes: ['crash', 'crash', 'bear', 'neutral', 'boom'] },
        ],
      },
      {
        type: 'callout',
        icon: '📊',
        color: 'var(--gold)',
        text: 'The AI market model generates conditions based on your crisis pack each quarter — no two runs play exactly the same.',
      },
    ],
  },
  {
    id: 'investing',
    tag: 'STEP 3',
    title: 'How to Invest Each Quarter',
    icon: '💰',
    color: 'var(--green)',
    colorDim: 'var(--green-dim)',
    summary: 'Each quarter you choose one primary action. Here\'s what each does and when to use it.',
    content: [
      {
        type: 'text',
        text: "Each quarter the market moves and you make decisions. You receive your salary automatically. Then you allocate capital across asset classes using actions. Understanding what each does is the core of the game.",
      },
      {
        type: 'actions',
        items: [
          {
            action: 'BUY STOCKS', icon: '📈', color: 'var(--green)',
            when: 'Bull / boom markets, undervalued sectors',
            avoid: 'After a crash when sentiment is still bearish',
            tip: 'Pick specific tickers. Each has a sector and volatility profile.',
          },
          {
            action: 'BUY GOLD', icon: '🪙', color: 'var(--gold)',
            when: 'Crisis / hyperinflation / market uncertainty',
            avoid: 'Tech boom — gold often falls when stocks surge',
            tip: 'Gold is insurance, not growth. Keep 10–20% max.',
          },
          {
            action: 'HOLD', icon: '✋', color: 'var(--accent)',
            when: 'Crash or bear market — staying calm earns the Disciplined Investor badge',
            avoid: 'Extended boom when you have no exposure',
            tip: 'Holding through a crash is the single hardest and most rewarded behaviour.',
          },
          {
            action: 'TAKE LOAN', icon: '🏦', color: 'var(--purple)',
            when: 'Pre-boom when you want to amplify gains',
            avoid: 'Crash or bear market — leverage accelerates losses',
            tip: 'Loans carry interest. Every quarter you owe. One wrong call = spiral.',
          },
          {
            action: 'BUY CRYPTO', icon: '₿', color: '#fb923c',
            when: 'High risk appetite — BTC/ETH in bull, altcoins in boom',
            avoid: 'Financial crisis — crypto crashes harder than stocks',
            tip: 'Highest potential returns. Also highest loss potential. Max 5–10% of portfolio.',
          },
          {
            action: 'BUY BONDS', icon: '📄', color: 'var(--text-secondary)',
            when: 'Defensive positioning — bear / crash markets',
            avoid: 'Boom — bonds will underperform significantly',
            tip: 'Stable income, low growth. A safe harbour during downturns.',
          },
        ],
      },
    ],
  },
  {
    id: 'events',
    tag: 'STEP 4',
    title: 'Life Events & Scams',
    icon: '⚡',
    color: 'var(--red)',
    colorDim: 'var(--red-dim)',
    summary: 'Random events will hit you every quarter. How you respond matters as much as your investments.',
    content: [
      {
        type: 'text',
        text: "Finance isn't just markets. Life happens. Every quarter you may face unexpected events that demand decisions — some test your financial resilience, others your ethics.",
      },
      {
        type: 'events',
        items: [
          {
            type: 'LIFE EVENTS', icon: '🎲', color: 'var(--accent)',
            examples: ['Medical emergency → drain cash reserves', 'Inheritance → unexpected windfall', 'Job loss → salary cut for 2 quarters', 'Market insider tip → ethical dilemma'],
            tip: 'Life events are unavoidable. Keep an emergency cash buffer of 10–15%.',
          },
          {
            type: 'SCAM ALERTS', icon: '⚠️', color: 'var(--gold)',
            examples: ['Pump-and-dump scheme (high return promise)', 'Fake invoice fraud', 'Ponzi scheme with guaranteed returns', 'Insider trading opportunity'],
            tip: 'Scams are presented neutrally — you won\'t always know it\'s a scam until after. Red flags are revealed post-choice.',
          },
          {
            type: 'GREY ZONE', icon: '🔮', color: 'var(--purple)',
            examples: ['Tax avoidance (legal but aggressive)', 'Regulatory grey areas', 'Insider information (career risk)'],
            tip: 'Ethical violations accumulate into your Shadow Operator score and hurt your final leaderboard ranking.',
          },
        ],
      },
      {
        type: 'callout',
        icon: '🛡️',
        color: 'var(--red)',
        text: 'Always keep 10–20% in cash. Life events will drain you at the worst possible moment — usually right before a recovery.',
      },
    ],
  },
  {
    id: 'scoring',
    tag: 'STEP 5',
    title: 'Scoring & Personality',
    icon: '🏆',
    color: '#a78bfa',
    colorDim: 'rgba(167,139,250,0.12)',
    summary: 'You\'re scored on 4 dimensions. Your trading behaviour builds a real investor personality profile.',
    content: [
      {
        type: 'text',
        text: "The leaderboard score is composite — raw wealth isn't everything. A disciplined, tax-efficient, ethical investor will beat a reckless one even if the reckless player ends with higher net worth.",
      },
      {
        type: 'scoring',
        items: [
          { label: 'Net Worth Growth', weight: '40%', color: 'var(--green)', desc: 'Final minus initial net worth, percentage return' },
          { label: 'Risk-Adjusted Return', weight: '30%', color: 'var(--accent)', desc: 'Return relative to the volatility you took on' },
          { label: 'Tax Efficiency', weight: '15%', color: 'var(--gold)', desc: 'How well you minimised tax through legal strategies' },
          { label: 'Ethical Score', weight: '15%', color: 'var(--purple)', desc: 'Clean decisions — scams avoided, violations minimal' },
        ],
      },
      {
        type: 'personalities',
        label: 'Your trading behaviour earns you one of 6 investor types:',
        items: [
          { icon: '🏛️', name: 'Warren Buffett Disciple', color: 'var(--green)', desc: 'Held through crashes, compounded quietly' },
          { icon: '😬', name: 'Nervous Saver', color: 'var(--accent)', desc: 'Fled too often, missed the recoveries' },
          { icon: '🎰', name: 'Reckless Risk-Taker', color: 'var(--red)', desc: 'Leveraged and overleveraged' },
          { icon: '🌊', name: 'FOMO Buyer', color: 'var(--gold)', desc: 'Chased every pump, bought the top' },
          { icon: '🌀', name: 'Emotional Whiplash', color: '#fb923c', desc: 'Panic sold then FOMO bought, repeatedly' },
          { icon: '🕶️', name: 'Shadow Operator', color: 'var(--purple)', desc: 'Found the grey areas and pushed them' },
        ],
      },
    ],
  },
  {
    id: 'tips',
    tag: 'PRO TIPS',
    title: 'Core Strategy Rules',
    icon: '🎓',
    color: 'var(--green)',
    colorDim: 'var(--green-dim)',
    summary: 'The rules that separate top leaderboard players from everyone else.',
    content: [
      {
        type: 'tips',
        items: [
          { num: '01', tip: 'Never sell into a crash', detail: 'The AI tracks panic sells. One crash-sale tanks your discipline score permanently.' },
          { num: '02', tip: 'Keep 15% in cash always', detail: 'Life events and scams drain cash at the worst moment. Liquidity is your safety net.' },
          { num: '03', tip: 'Read the AI Advisor column', detail: 'After each quarter, the right-side panel shows reasoning about your market. Use it.' },
          { num: '04', tip: 'Gold in crisis, stocks in boom', detail: 'Switch asset allocation based on the market sentiment shown at the top of each quarter.' },
          { num: '05', tip: 'Leverage only pre-boom', detail: 'Loans amplify both gains and losses. Only use them when sentiment is shifting bullish.' },
          { num: '06', tip: 'Avoid all scams — even clever ones', detail: 'Ethical score is 15% of your rank. One scam accepted can drop you 10+ leaderboard positions.' },
          { num: '07', tip: "Use Stop-Loss and DCA", detail: 'Set stop-losses before volatile quarters. Dollar-cost average into positions over multiple quarters.' },
          { num: '08', tip: 'Check the Education tab', detail: 'Each quarter unlocks new financial concepts. Reading them earns XP toward rank promotion.' },
        ],
      },
    ],
  },
];

const REGIME_COLORS = { boom: '#ffcc44', bull: '#22d98a', neutral: 'rgba(255,255,255,0.35)', bear: '#fb923c', crash: '#f43f5e' };

export default function HowToPlay({ onDone }) {
  const [active, setActive] = useState(0);
  const [seen, setSeen] = useState(new Set([0]));
  const [animating, setAnimating] = useState(false);

  const go = (idx) => {
    if (animating || idx === active) return;
    setAnimating(true);
    setTimeout(() => {
      setActive(idx);
      setSeen(prev => new Set([...prev, idx]));
      setAnimating(false);
    }, 180);
  };

  const next = () => { if (active < STEPS.length - 1) go(active + 1); };
  const prev = () => { if (active > 0) go(active - 1); };

  const step = STEPS[active];
  const isLast = active === STEPS.length - 1;

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-0)', display: 'flex', flexDirection: 'column' }}>

      {/* ── Top bar ── */}
      <div style={{
        position: 'sticky', top: 0, zIndex: 100,
        background: 'rgba(2,4,8,0.85)', backdropFilter: 'blur(20px)',
        borderBottom: '1px solid var(--border)',
        padding: '0 24px', display: 'flex', alignItems: 'center', gap: 0, height: 52,
      }}>
        {/* Logo */}
        <span style={{
          fontFamily: 'var(--font-display)', fontWeight: 900, fontSize: '0.85rem',
          letterSpacing: '0.18em', color: 'var(--accent)', marginRight: 32, flexShrink: 0,
        }}>BANDERSNATCH</span>

        {/* Step pills — scrollable */}
        <div style={{ display: 'flex', gap: 4, flex: 1, overflowX: 'auto', scrollbarWidth: 'none' }}>
          {STEPS.map((s, i) => (
            <button key={s.id} onClick={() => go(i)} style={{
              flexShrink: 0, padding: '4px 12px', borderRadius: 20,
              border: i === active ? `1px solid ${s.color}` : '1px solid transparent',
              background: i === active ? `${s.colorDim || s.color + '18'}` : 'transparent',
              color: i === active ? s.color : seen.has(i) ? 'var(--text-secondary)' : 'var(--text-muted)',
              fontFamily: 'var(--font-mono)', fontSize: '0.60rem', letterSpacing: '0.08em',
              cursor: 'pointer', transition: 'all 180ms', whiteSpace: 'nowrap',
            }}>
              {seen.has(i) && i !== active ? '✓ ' : ''}{s.tag}
            </button>
          ))}
        </div>

        {/* Progress fraction */}
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--text-muted)', flexShrink: 0, marginLeft: 16 }}>
          {active + 1} / {STEPS.length}
        </span>
      </div>

      {/* ── Progress bar ── */}
      <div style={{ height: 2, background: 'var(--surface-2)' }}>
        <div style={{
          height: '100%', background: `linear-gradient(90deg, ${step.color}, ${step.color}88)`,
          width: `${((active + 1) / STEPS.length) * 100}%`,
          transition: 'width 400ms cubic-bezier(0.4,0,0.2,1)',
          boxShadow: `0 0 8px ${step.color}66`,
        }} />
      </div>

      {/* ── Main content ── */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', maxWidth: 880, margin: '0 auto', width: '100%', padding: '40px 24px 100px' }}>

        {/* Section header */}
        <div style={{ marginBottom: 36, opacity: animating ? 0 : 1, transform: animating ? 'translateY(12px)' : 'none', transition: 'all 220ms ease' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
            <span style={{ fontSize: '0.60rem', fontFamily: 'var(--font-mono)', color: step.color, letterSpacing: '0.18em', textTransform: 'uppercase', border: `1px solid ${step.color}44`, padding: '3px 10px', borderRadius: 20 }}>{step.tag}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 12 }}>
            <span style={{ fontSize: '2.2rem' }}>{step.icon}</span>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(1.6rem, 4vw, 2.4rem)', fontWeight: 800, margin: 0, color: 'var(--text-primary)', lineHeight: 1.1 }}>
              {step.title}
            </h1>
          </div>
          <p style={{ fontFamily: 'var(--font-body)', fontSize: '1.05rem', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.6 }}>
            {step.summary}
          </p>
        </div>

        {/* Content blocks */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, opacity: animating ? 0 : 1, transition: 'opacity 220ms ease' }}>
          {step.content.map((block, bi) => (
            <ContentBlock key={bi} block={block} stepColor={step.color} />
          ))}
        </div>
      </div>

      {/* ── Bottom nav ── */}
      <div style={{
        position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 100,
        background: 'rgba(2,4,8,0.92)', backdropFilter: 'blur(20px)',
        borderTop: '1px solid var(--border)',
        padding: '14px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
      }}>
        {/* Dot indicators */}
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          {STEPS.map((s, i) => (
            <button key={i} onClick={() => go(i)} style={{
              width: i === active ? 20 : 6, height: 6, borderRadius: 3, border: 'none',
              background: i === active ? s.color : seen.has(i) ? 'var(--surface-3)' : 'var(--surface-2)',
              cursor: 'pointer', transition: 'all 300ms', padding: 0,
            }} />
          ))}
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          {active > 0 && (
            <button onClick={prev} style={{
              background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text-secondary)',
              borderRadius: 10, padding: '9px 20px', cursor: 'pointer',
              fontFamily: 'var(--font-mono)', fontSize: '0.72rem', transition: 'all 160ms',
            }}
            onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--border-bright)'}
            onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
            >← Previous</button>
          )}

          {isLast ? (
            <button onClick={onDone} style={{
              background: 'var(--accent)', color: '#fff', border: 'none',
              borderRadius: 10, padding: '9px 28px', cursor: 'pointer',
              fontFamily: 'var(--font-mono)', fontSize: '0.72rem', fontWeight: 600,
              boxShadow: '0 2px 16px rgba(59,158,255,0.40)', letterSpacing: '0.08em',
              transition: 'all 160ms',
            }}
            onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-1px)'; e.currentTarget.style.boxShadow = '0 4px 22px rgba(59,158,255,0.55)'; }}
            onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = '0 2px 16px rgba(59,158,255,0.40)'; }}
            >Start Simulation →</button>
          ) : (
            <button onClick={next} style={{
              background: `linear-gradient(135deg, ${step.color}, ${step.color}bb)`,
              color: '#fff', border: 'none',
              borderRadius: 10, padding: '9px 22px', cursor: 'pointer',
              fontFamily: 'var(--font-mono)', fontSize: '0.72rem', fontWeight: 600,
              letterSpacing: '0.06em', transition: 'all 160ms',
              boxShadow: `0 2px 14px ${step.color}44`,
            }}
            onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-1px)'; e.currentTarget.style.boxShadow = `0 4px 20px ${step.color}66`; }}
            onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = `0 2px 14px ${step.color}44`; }}
            >Next →</button>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Content block renderer ────────────────────────────────────────────────

function ContentBlock({ block, stepColor }) {
  if (block.type === 'intro') {
    return (
      <p style={{ fontSize: '1rem', color: 'var(--text-secondary)', lineHeight: 1.75, margin: 0, padding: '16px 20px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12 }}>
        {block.text}
      </p>
    );
  }

  if (block.type === 'text') {
    return (
      <p style={{ fontSize: '0.97rem', color: 'var(--text-secondary)', lineHeight: 1.75, margin: 0 }}>
        {block.text}
      </p>
    );
  }

  if (block.type === 'callout') {
    return (
      <div style={{
        display: 'flex', gap: 12, alignItems: 'flex-start',
        padding: '14px 18px', borderRadius: 12,
        background: `rgba(128,128,255,0.08)`,
        border: `1px solid rgba(128,128,255,0.30)`,
      }}>
        <span style={{ fontSize: '1.1rem', flexShrink: 0, marginTop: 1 }}>{block.icon}</span>
        <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.65 }}>{block.text}</p>
      </div>
    );
  }

  if (block.type === 'grid') {
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 12 }}>
        {block.items.map((item, i) => (
          <div key={i} style={{ padding: '16px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, textAlign: 'center' }}>
            <div style={{ fontSize: '1.6rem', marginBottom: 8 }}>{item.icon}</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.70rem', color: 'var(--text-primary)', fontWeight: 600, marginBottom: 4 }}>{item.label}</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{item.desc}</div>
          </div>
        ))}
      </div>
    );
  }

  if (block.type === 'modes') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {block.items.map((item, i) => (
          <div key={i} style={{ display: 'flex', gap: 14, alignItems: 'flex-start', padding: '14px 16px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, transition: 'border-color 160ms' }}
            onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--border-bright)'}
            onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
          >
            <span style={{ fontSize: '1.5rem', flexShrink: 0 }}>{item.icon}</span>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 4, flexWrap: 'wrap' }}>
                <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-primary)' }}>{item.name}</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.60rem', color: 'var(--green)', background: 'var(--green-dim)', padding: '2px 7px', borderRadius: 10 }}>{item.cash}</span>
                {item.debt !== '$0' && <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.60rem', color: 'var(--red)', background: 'var(--red-dim)', padding: '2px 7px', borderRadius: 10 }}>debt {item.debt}</span>}
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.60rem', color: 'var(--accent)', background: 'var(--accent-dim)', padding: '2px 7px', borderRadius: 10 }}>{item.salary}</span>
              </div>
              <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted)' }}>{item.tip}</p>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (block.type === 'crises') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {block.items.map((item, i) => (
          <div key={i} style={{ display: 'flex', gap: 14, alignItems: 'flex-start', padding: '14px 16px', background: 'var(--surface)', border: `1px solid rgba(128,128,255,0.20)`, borderRadius: 12 }}>
            <span style={{ fontSize: '1.4rem', flexShrink: 0 }}>{item.icon}</span>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 6, flexWrap: 'wrap' }}>
                <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.95rem', color: item.color }}>{item.name}</span>
                <div style={{ display: 'flex', gap: 3 }}>
                  {item.regimes.map((r, ri) => (
                    <span key={ri} style={{ width: 28, height: 8, borderRadius: 4, background: REGIME_COLORS[r] || '#666', opacity: 0.85 }} title={r} />
                  ))}
                </div>
              </div>
              <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{item.desc}</p>
            </div>
          </div>
        ))}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
          {Object.entries(REGIME_COLORS).map(([r, c]) => (
            <span key={r} style={{ display: 'flex', alignItems: 'center', gap: 5, fontFamily: 'var(--font-mono)', fontSize: '0.60rem', color: c }}>
              <span style={{ width: 10, height: 10, borderRadius: 2, background: c, display: 'inline-block' }} />{r}
            </span>
          ))}
        </div>
      </div>
    );
  }

  if (block.type === 'actions') {
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 12 }}>
        {block.items.map((item, i) => (
          <div key={i} style={{ padding: '16px', background: 'var(--surface)', border: `1px solid rgba(128,128,255,0.25)`, borderRadius: 12 }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 10 }}>
              <span style={{ fontSize: '1.2rem' }}>{item.icon}</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', fontWeight: 600, color: item.color, letterSpacing: '0.10em' }}>{item.action}</span>
            </div>
            <div style={{ marginBottom: 6 }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.58rem', color: 'var(--green)', display: 'block', marginBottom: 2 }}>✓ USE WHEN</span>
              <span style={{ fontSize: '0.80rem', color: 'var(--text-secondary)' }}>{item.when}</span>
            </div>
            <div style={{ marginBottom: 8 }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.58rem', color: 'var(--red)', display: 'block', marginBottom: 2 }}>✗ AVOID WHEN</span>
              <span style={{ fontSize: '0.80rem', color: 'var(--text-secondary)' }}>{item.avoid}</span>
            </div>
            <div style={{ padding: '8px 10px', background: 'var(--bg-1)', borderRadius: 8, fontSize: '0.76rem', color: 'var(--text-muted)', borderLeft: `3px solid ${item.color}` }}>
              {item.tip}
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (block.type === 'events') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {block.items.map((item, i) => (
          <div key={i} style={{ padding: '16px', background: 'var(--surface)', border: `1px solid rgba(128,128,255,0.20)`, borderRadius: 12 }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 10 }}>
              <span style={{ fontSize: '1.1rem' }}>{item.icon}</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.63rem', fontWeight: 600, color: item.color, letterSpacing: '0.12em' }}>{item.type}</span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
              {item.examples.map((ex, ei) => (
                <span key={ei} style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', background: 'var(--bg-1)', padding: '3px 9px', borderRadius: 8, border: '1px solid var(--border)' }}>{ex}</span>
              ))}
            </div>
            <div style={{ padding: '8px 10px', background: 'var(--bg-1)', borderRadius: 8, fontSize: '0.78rem', color: 'var(--text-muted)', borderLeft: `3px solid ${item.color}` }}>
              {item.tip}
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (block.type === 'scoring') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {block.items.map((item, i) => (
          <div key={i} style={{ display: 'flex', gap: 14, alignItems: 'center', padding: '12px 16px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12 }}>
            <div style={{ flexShrink: 0, textAlign: 'center', minWidth: 48 }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.1rem', fontWeight: 700, color: item.color }}>{item.weight}</div>
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.70rem', color: item.color, marginBottom: 3 }}>{item.label}</div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{item.desc}</div>
            </div>
            <div style={{ width: 80, height: 6, background: 'var(--surface-2)', borderRadius: 3, flexShrink: 0 }}>
              <div style={{ width: item.weight, height: '100%', background: item.color, borderRadius: 3, opacity: 0.75 }} />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (block.type === 'personalities') {
    return (
      <div>
        <p style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--text-muted)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 12 }}>{block.label}</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 10 }}>
          {block.items.map((p, i) => (
            <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '10px 14px', background: 'var(--surface)', border: `1px solid rgba(128,128,255,0.20)`, borderRadius: 10 }}>
              <span style={{ fontSize: '1.2rem', flexShrink: 0 }}>{p.icon}</span>
              <div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.62rem', color: p.color, marginBottom: 2 }}>{p.name}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{p.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (block.type === 'tips') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {block.items.map((item, i) => (
          <div key={i} style={{
            display: 'flex', gap: 16, alignItems: 'flex-start',
            padding: '14px 16px', background: 'var(--surface)', border: '1px solid var(--border)',
            borderRadius: 12, transition: 'border-color 160ms',
          }}
          onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--border-bright)'}
          onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
          >
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--text-muted)', flexShrink: 0, marginTop: 2, minWidth: 22 }}>{item.num}</span>
            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4 }}>{item.tip}</div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>{item.detail}</div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return null;
}
