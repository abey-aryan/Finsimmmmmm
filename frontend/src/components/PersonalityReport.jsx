import React from 'react';
import { TopAppBar, BottomNavBar } from './Navigation';
import { useTheme } from '../context/ThemeContext';
import { Card, Badge, Button, SectionHeader } from './UILibrary';

export const PersonalityReport = () => {
  const { isDark } = useTheme();

  const archetype = {
    name: 'Ethical Stalwart',
    subtitle: 'Ethical Stalwart',
    description: 'Your financial decisions mirror a rare synthesis of long-term stability and unwavering social governance. You prioritize the ecosystem over the ego.',
    traits: ['Eco-Conscious', 'Risk-Averse'],
    score: 89,
    percentile: 92,
    netWorthChange: '$428.5k',
    netWorthPercent: 12.4,
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCi6CyTpD4Fo-lOl0S-3PdbdPyNEoJI1UstjQKiH7NCUWBrqctjIZciVYfh7Ty62f-u0p6JYSD-9JqwfMCvBdfB1DKsF_szZa51dpgnbleJamDPwURo0mHibNIjTxPfolIM_TiUjcRMVVuyCEVqYflBqx4iW6sPig4unlpR4agzp9tmPgBu8OSHsHcJSMYB2Qf52wl_vRVVQoBkabqa20DYIdCHvsyna0FV-u0IlwGEm2tLs5bzspM08vK3Anwlep4V8uYGAJ0RWA',
  };

  const ethicalScores = [
    { label: 'Social Governance', value: 64, color: 'tertiary' },
    { label: 'Eco Impact', value: 38, color: 'error' },
  ];

  const lifeEvents = [
    {
      icon: 'home',
      color: 'blue',
      title: 'Real Estate Pivot',
      desc: 'Down payment allocated',
      amount: '-$12.4k',
      type: 'expense',
    },
    {
      icon: 'school',
      color: 'emerald',
      title: 'Scholarship Yield',
      desc: 'Dividend reinvestment',
      amount: '+$4.2k',
      type: 'income',
    },
  ];

  const threats = [
    {
      icon: 'gpp_maybe',
      title: "Phishing Attempt: 'Legacy Bank'",
      desc: 'Neutralized by 2FA',
      date: 'MAY 14',
      severity: 'error',
    },
    {
      icon: 'warning',
      title: 'Pump & Dump Alert',
      desc: 'Avoided high-risk crypto',
      date: 'AUG 02',
      severity: 'warning',
    },
  ];

  return (
    <div className={`min-h-screen ${isDark ? 'bg-background' : 'bg-background'} pb-24 ${isDark ? 'dark' : ''}`}>
      <TopAppBar />

      <main className="pt-28 px-6 max-w-5xl mx-auto space-y-8">
        {/* Hero Section: Investor Archetype */}
        <section className="relative bg-primary-container/20 rounded-xl p-8 overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full -mr-20 -mt-20 blur-3xl"></div>
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-8">
            <div className="space-y-4 max-w-xl">
              <Badge variant="primary">Investor Archetype</Badge>
              <h1 className={`text-4xl md:text-5xl font-bold italic leading-tight ${isDark ? 'text-on-surface' : 'text-on-surface'}`}>
                {archetype.name}
              </h1>
              <p className={`text-lg leading-relaxed ${isDark ? 'text-on-surface-variant' : 'text-on-surface-variant'}`}>
                {archetype.description}
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                {archetype.traits.map((trait, idx) => (
                  <span
                    key={idx}
                    className={`px-4 py-2 rounded-lg border ${isDark ? 'bg-surface border-outline-variant/30 text-on-surface' : 'bg-surface border-outline-variant/30 text-on-surface'} text-sm font-semibold flex items-center gap-2`}
                  >
                    <span className="material-symbols-outlined text-primary text-lg">
                      {idx === 0 ? 'eco' : 'shield'}
                    </span>
                    {trait}
                  </span>
                ))}
              </div>
            </div>

            {/* Circular Profile Image */}
            <div className="relative w-72 h-72 md:w-96 md:h-96 group">
              <div className="absolute inset-0 bg-primary/20 blur-[100px] rounded-full animate-pulse"></div>
              <img
                alt="Ethical growth"
                className={`w-full h-full object-cover rounded-full shadow-lg border-4 border-surface p-2 ${
                  isDark ? 'border-surface' : 'border-surface'
                }`}
                src={archetype.image}
              />
            </div>
          </div>
        </section>

        {/* Bento Grid: Stats & Breakdown */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Ethical Score Gauge */}
          <Card
            className={`flex flex-col items-center justify-between min-h-[350px] ${isDark ? 'bg-surface-container-highest' : 'bg-surface-container-highest'}`}
          >
            <h3 className={`text-xs font-bold uppercase tracking-widest self-start ${isDark ? 'text-on-surface-variant' : 'text-on-surface-variant'}`}>
              Ethical Score
            </h3>
            <div className="relative w-48 h-48 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90">
                <circle
                  className={isDark ? 'text-surface-container-highest/30' : 'text-surface-container-highest/30'}
                  cx="96"
                  cy="96"
                  fill="transparent"
                  r="88"
                  stroke="currentColor"
                  strokeWidth="12"
                ></circle>
                <circle
                  className={isDark ? 'text-primary' : 'text-primary'}
                  cx="96"
                  cy="96"
                  fill="transparent"
                  r="88"
                  stroke="currentColor"
                  strokeDasharray="553"
                  strokeDashoffset="110"
                  strokeLinecap="round"
                  strokeWidth="12"
                ></circle>
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className={`text-5xl font-bold ${isDark ? 'text-on-surface' : 'text-on-surface'}`}>
                  {archetype.score}
                </span>
                <span className={`text-[10px] font-bold uppercase tracking-widest ${isDark ? 'text-primary' : 'text-primary'}`}>
                  A+ Grade
                </span>
              </div>
            </div>
            <p className={`text-sm text-center ${isDark ? 'text-on-surface-variant' : 'text-on-surface-variant'} px-4`}>
              Your portfolio outperforms {archetype.percentile}% of users in ESG metrics.
            </p>
          </Card>

          {/* Net Worth Growth Chart */}
          <Card className={`md:col-span-2 overflow-hidden relative ${isDark ? 'bg-surface-container' : 'bg-surface-container'}`}>
            <div className="flex justify-between items-start mb-12">
              <div>
                <h3 className={`text-xs font-bold uppercase tracking-widest ${isDark ? 'text-on-surface-variant' : 'text-on-surface-variant'}`}>
                  Net Worth Growth
                </h3>
                <p className={`text-3xl font-bold mt-1 ${isDark ? 'text-on-surface' : 'text-on-surface'}`}>
                  +{archetype.netWorthChange}{' '}
                  <span className={`text-sm font-normal ${isDark ? 'text-primary' : 'text-primary'}`}>
                    +{archetype.netWorthPercent}%
                  </span>
                </p>
              </div>
              <div className="flex gap-2">
                <button className={`px-3 py-1 text-[10px] font-bold rounded-lg uppercase tracking-widest ${isDark ? 'bg-white/5 text-on-surface-variant' : 'bg-white/5 text-on-surface-variant'}`}>
                  6M
                </button>
                <button className={`px-3 py-1 text-[10px] font-bold rounded-lg uppercase tracking-widest ${isDark ? 'bg-primary/20 text-primary' : 'bg-primary/20 text-primary'}`}>
                  1Y
                </button>
              </div>
            </div>

            {/* Mini Bar Chart */}
            <div className="flex items-end justify-between h-48 gap-4 px-4">
              {[30, 45, 65, 90, 55, 75, 100].map((height, idx) => (
                <div key={idx} className="flex-1 group relative">
                  <div
                    className={`w-full rounded-t-lg relative overflow-hidden ${
                      idx === 3
                        ? isDark
                          ? 'bg-primary/20 border-x border-t border-primary/30'
                          : 'bg-primary/20 border-x border-t border-primary/30'
                        : isDark
                        ? 'bg-surface-container-highest/40'
                        : 'bg-surface-container-highest/40'
                    }`}
                    style={{ height: `${height}%` }}
                  >
                    <div
                      className={`absolute inset-0 ${
                        idx === 3
                          ? isDark
                            ? 'bg-gradient-to-t from-primary/60 to-transparent'
                            : 'bg-gradient-to-t from-primary/60 to-transparent'
                          : isDark
                          ? 'bg-gradient-to-t from-primary/40 to-transparent'
                          : 'bg-gradient-to-t from-primary/40 to-transparent'
                      }`}
                    />
                    {idx === 3 && (
                      <div className="absolute top-0 left-0 w-full h-1 bg-white/40"></div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Secondary Grid: Life Events & Threats */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Life Events */}
          <Card className={isDark ? 'bg-surface-container' : 'bg-surface-container'}>
            <SectionHeader
              title="Life Events Impact"
              icon="event_note"
              className="mb-4"
            />
            <div className="space-y-4">
              {lifeEvents.map((event, idx) => (
                <div key={idx} className={`flex justify-between items-center p-3 rounded-lg ${isDark ? 'bg-white/5' : 'bg-white/5'}`}>
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center ${
                        event.color === 'blue'
                          ? isDark
                            ? 'bg-blue-900/20'
                            : 'bg-blue-100'
                          : isDark
                          ? 'bg-emerald-900/20'
                          : 'bg-emerald-100'
                      }`}
                    >
                      <span
                        className={`material-symbols-outlined ${
                          event.color === 'blue'
                            ? isDark
                              ? 'text-blue-400'
                              : 'text-blue-600'
                            : isDark
                            ? 'text-emerald-400'
                            : 'text-emerald-600'
                        }`}
                      >
                        {event.icon}
                      </span>
                    </div>
                    <div>
                      <p className={`font-bold text-sm ${isDark ? 'text-on-surface' : 'text-on-surface'}`}>
                        {event.title}
                      </p>
                      <p className={`text-xs ${isDark ? 'text-on-surface-variant' : 'text-on-surface-variant'}`}>
                        {event.desc}
                      </p>
                    </div>
                  </div>
                  <span className={`font-bold ${event.type === 'income' ? 'text-primary' : 'text-error'}`}>
                    {event.amount}
                  </span>
                </div>
              ))}
            </div>
          </Card>

          {/* Threat Management */}
          <Card className={`${isDark ? 'bg-tertiary-container/10 border border-tertiary/10' : 'bg-tertiary-container/10 border border-tertiary/10'}`}>
            <SectionHeader
              title="Threat Management"
              icon="gpp_maybe"
              className="mb-4"
            />
            <div className="space-y-3">
              {threats.map((threat, idx) => (
                <div key={idx} className="flex items-center gap-4 group cursor-pointer">
                  <div
                    className={`w-2 h-2 rounded-full ${
                      threat.severity === 'error' ? 'bg-error' : 'bg-tertiary'
                    }`}
                  ></div>
                  <div className="flex-1">
                    <p className={`text-sm font-bold ${isDark ? 'text-on-surface' : 'text-on-surface'}`}>
                      {threat.title}
                    </p>
                    <p className={`text-xs ${isDark ? 'text-on-surface-variant' : 'text-on-surface-variant'}`}>
                      {threat.desc}
                    </p>
                  </div>
                  <span className={`text-[10px] font-bold ${isDark ? 'text-stone-400' : 'text-stone-400'}`}>
                    {threat.date}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Call to Action / Summary Card */}
        <section
          className={`rounded-xl p-10 flex flex-col md:flex-row items-center justify-between gap-8 ${
            isDark ? 'bg-stone-900 text-white' : 'bg-stone-900 text-white'
          }`}
        >
          <div className="space-y-4">
            <h2 className="text-3xl font-bold italic">The path ahead is lush.</h2>
            <p className={`text-stone-400 max-w-md`}>
              Your ethical foundation provides a stable soil for the next quarter. We recommend diversifying into
              Regenerative Agriculture for Q4.
            </p>
            <Button className="bg-primary text-on-primary flex items-center gap-2">
              Refine Strategy
              <span className="material-symbols-outlined">arrow_forward</span>
            </Button>
          </div>
          <div className="w-full md:w-1/3 aspect-video rounded-lg overflow-hidden grayscale hover:grayscale-0 transition-all duration-700">
            <img
              alt="Nature strategy"
              className="w-full h-full object-cover"
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuCl03GLR1cIiVN9P8wNmYjXV3zYRYe7F-A1N6DpqVg8l9mtUbAYU93lB_20oQ51yTmc25uaecruLbvJaLBsXtTi9OmH2OiQdhHPsUUQWg4wwvC9oPdlfYj8m6Z9wcnfANnJI_0hN0cTf7NIWA6g38flihjjbPKSDX_miE6vrkP5y91LoMMUPiBTSgFLtprYfcjXBt90BtdHXz17BCkp7pNUV9QjX1fFXecRyPcgHlssH7Aplrp6HAxcB1pRWx9l4KlDCZSbbhqJuQ"
            />
          </div>
        </section>
      </main>

      <BottomNavBar activeTab="profile" />
    </div>
  );
};

export default PersonalityReport;

function TypeProbabilities({ probs }) {
  if (!probs || !Object.keys(probs).length) return null;
  const sorted = Object.entries(probs).sort((a, b) => b[1] - a[1]);
  const colors = ['var(--accent)','var(--green)','var(--purple)','var(--gold)','var(--red)'];
  return (
    <div className="card" style={{ marginBottom: 24 }}>
      <div className="card-title" style={{ marginBottom: 16 }}>// ML Type Probability Distribution</div>
      {sorted.map(([name, prob], i) => (
        <div key={name} style={{ marginBottom: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{name}</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: colors[i] }}>{(prob * 100).toFixed(1)}%</span>
          </div>
          <div style={{ height: 5, background: 'var(--bg-2)', borderRadius: 3, overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${prob * 100}%`, background: colors[i], borderRadius: 3, transition: 'width 0.6s ease' }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function PersonalityReport({ report, onNewSim }) {
  if (!report) return null;
  const pr = report.personality_report || report;
  const tax = report.tax_efficiency || {};
  const fs  = report.final_stats || {};
  const { personality, description, strengths, weaknesses,
          recommendations, panic_index, risk_appetite, discipline_score,
          behavioral_stats, score_grades, type_probabilities, stats } = pr;

  // ML model name takes priority — it's based on actual action-by-action analysis
  // Fall back to rule-based personality if ML not available
  const mlName = pr.ml_investor_name || '';
  const mlDesc = pr.ml_description || '';
  const mlStrengths = pr.ml_strengths || [];
  const mlWeaknesses = pr.ml_weaknesses || [];
  const mlRecs = pr.ml_recommendations || [];

  // Single unified name: prefer ML classification (more accurate), fall back to rule-based
  const primaryName = mlName || personality || 'Unknown';
  const primaryDesc = mlName ? mlDesc : (description || '');
  const primaryStrengths = mlName ? mlStrengths : (strengths || []);
  const primaryWeaknesses = mlName ? mlWeaknesses : (weaknesses || []);
  const primaryRecs = mlName ? mlRecs : (recommendations || []);

  // Show rule-based as secondary label only when it differs
  const secondaryName = (mlName && personality && mlName !== personality) ? personality : null;

  const emoji = TYPE_ICONS[primaryName] || TYPE_ICONS[personality] || '📊';
  const bs = behavioral_stats || stats || {};
  const grades = score_grades || {};

  return (
    <div className="fade-in" style={{ maxWidth: 960, margin: '0 auto' }}>
      {/* Hero */}
      <div className="card" style={{ textAlign: 'center', padding: '48px 40px', marginBottom: 24, background: 'linear-gradient(160deg, var(--surface), var(--surface-2))', borderColor: 'var(--accent)44' }}>
        <div style={{ fontSize: '5rem', marginBottom: 16 }}>{emoji}</div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--accent)', letterSpacing: '0.3em', textTransform: 'uppercase', marginBottom: 8 }}>Your Investor Personality</div>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.2rem', fontWeight: 800, marginBottom: 16 }}>{primaryName}</div>
        <div style={{ color: 'var(--text-secondary)', maxWidth: 580, margin: '0 auto', lineHeight: 1.7, fontSize: '0.95rem' }}>{primaryDesc}</div>
        {secondaryName && (
          <div style={{ marginTop: 14, padding: '6px 16px', background: 'var(--surface-2)', borderRadius: 20, display: 'inline-block', border: '1px solid var(--border)' }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--text-muted)' }}>Rule-based profile: </span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--text-secondary)' }}>{secondaryName}</span>
          </div>
        )}
      </div>

      {/* Top stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
        {[
          { label: 'Final Net Worth',  val: fmt(fs?.final_net_worth),  color: (fs?.final_net_worth??0)>=0?'var(--green)':'var(--red)' },
          { label: 'Total Return',     val: `${(fs?.total_return_pct??0)>=0?'+':''}${(fs?.total_return_pct??0).toFixed(1)}%`, color: (fs?.total_return_pct??0)>=0?'var(--green)':'var(--red)' },
          { label: 'Ethical Score',    val: `${(fs?.ethical_score??100).toFixed(0)}/100`, color: (fs?.ethical_score??100)>=80?'var(--green)':'var(--gold)' },
          { label: 'Tax Efficiency',   val: tax?.grade || 'N/A', color: 'var(--purple)' },
        ].map(item => (
          <div key={item.label} className="card" style={{ textAlign: 'center' }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.5rem', color: item.color, marginBottom: 4 }}>{item.val}</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.6rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>{item.label}</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginBottom: 24 }}>
        {/* Gauges */}
        <div className="card">
          <div className="card-title" style={{ marginBottom: 20 }}>// Behavioral Analytics</div>
          <GaugeBar label="Panic Index"       value={panic_index??0}     color="var(--red)"    grade={grades?.panic_index} />
          <GaugeBar label="Risk Appetite"     value={risk_appetite??0}   color="var(--orange)" grade={grades?.risk_appetite} />
          <GaugeBar label="Trading Discipline"value={discipline_score??0}color="var(--green)"  grade={grades?.discipline} />
          {tax?.score != null && <GaugeBar label="Tax Efficiency" value={tax.score} color="var(--purple)" grade={tax.grade} />}
          <div className="separator" />
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.1em' }}>Raw Counts</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {[
              { label: 'Panic Sells',   val: bs?.panic_sells??0,            warn: (bs?.panic_sells??0)>2 },
              { label: 'FOMO Buys',     val: bs?.fomo_buys??0,              warn: (bs?.fomo_buys??0)>2 },
              { label: 'Disc. Holds',   val: bs?.disciplined_holds??0,       good: true },
              { label: 'Leverage',      val: bs?.leverage_events??bs?.leverage_instances??0, warn: (bs?.leverage_events??0)>2 },
              { label: 'Violations',    val: bs?.ethical_violations??0,      warn: (bs?.ethical_violations??0)>0 },
              { label: 'Crash Resist.', val: `${bs?.crash_resilience_pct??0}%`, good: true },
            ].map(item => (
              <div key={item.label} style={{ background: 'var(--bg-2)', borderRadius: 8, padding: 10 }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.1rem', color: item.warn?'var(--red)':item.good?'var(--green)':'var(--accent)', marginBottom: 2 }}>{item.val}</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.62rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em' }}>{item.label}</div>
              </div>
            ))}
          </div>
        </div>
        {/* S + W */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <div className="card-title" style={{ marginBottom: 14, color: 'var(--green)' }}>✅ Strengths</div>
            {primaryStrengths.map((s,i) => <div key={i} style={{ display:'flex', gap:10, padding:'10px 14px', background:'var(--green-dim)', borderRadius:8, marginBottom:8 }}><span style={{color:'var(--green)'}}>▸</span><span style={{fontSize:'0.85rem'}}>{s}</span></div>)}
          </div>
          <div className="card">
            <div className="card-title" style={{ marginBottom: 14, color: 'var(--red)' }}>⚠️ Blind Spots</div>
            {primaryWeaknesses.map((w,i) => <div key={i} style={{ display:'flex', gap:10, padding:'10px 14px', background:'var(--red-dim)', borderRadius:8, marginBottom:8 }}><span style={{color:'var(--red)'}}>▸</span><span style={{fontSize:'0.85rem'}}>{w}</span></div>)}
          </div>
        </div>
      </div>

      {type_probabilities && Object.keys(type_probabilities).length > 0 && <TypeProbabilities probs={type_probabilities} />}

      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card-title" style={{ marginBottom: 16, color: 'var(--accent)' }}>💡 Personalized Recommendations</div>
        {primaryRecs.map((r,i) => (
          <div key={i} style={{ display:'flex', gap:16, padding:'14px 16px', background:'var(--surface-2)', borderRadius:10, marginBottom:12 }}>
            <div style={{ fontFamily:'var(--font-display)', fontSize:'1rem', color:'var(--accent)', minWidth:28, fontWeight:700 }}>0{i+1}</div>
            <div style={{ fontSize:'0.875rem', lineHeight:1.6 }}>{r}</div>
          </div>
        ))}
      </div>

      {tax?.insights?.length > 0 && (
        <div className="card" style={{ marginBottom: 24 }}>
          <div className="card-title" style={{ marginBottom: 12 }}>// Tax Efficiency Insights</div>
          {tax.insights.map((t,i) => <div key={i} className="alert alert-info">{t}</div>)}
          <div style={{ fontFamily:'var(--font-mono)', fontSize:'0.78rem', color:'var(--text-secondary)', marginTop:8 }}>
            Effective rate: <span style={{color:'var(--text-primary)'}}>{((tax.effective_rate??0)*100).toFixed(1)}%</span>
            {' '}· Score: <span style={{color:'var(--purple)'}}>{tax.score}/100</span>
          </div>
        </div>
      )}

      <button className="btn btn-primary btn-lg w-full" onClick={onNewSim}>Start New Simulation →</button>
    </div>
  );
}
