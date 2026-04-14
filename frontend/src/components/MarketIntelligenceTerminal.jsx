import React, { useState } from 'react';
import { TopAppBar, BottomNavBar } from './Navigation';
import { useTheme } from '../context/ThemeContext';
import { Card, SectionHeader, StatCard, Button } from './UILibrary';

export const MarketIntelligenceTerminal = () => {
  const { isDark } = useTheme();
  const [activeTab, setActiveTab] = useState('intelligence');

  const tabs = [
    { id: 'intelligence', label: 'Market Intelligence', icon: 'info' },
    { id: 'decisions', label: 'Decisions', icon: 'checklist' },
    { id: 'charts', label: 'Live Charts', icon: 'trending_up' },
    { id: 'leaderboard', label: 'Leaderboard', icon: 'leaderboard' },
    { id: 'education', label: 'Education', icon: 'school' },
  ];

  const tickers = [
    { symbol: 'AAPL', price: '$192.53', change: '+1.4%', positive: true },
    { symbol: 'NVDA', price: '$483.15', change: '+4.2%', positive: true },
    { symbol: 'TSLA', price: '$238.45', change: '-0.8%', positive: false },
    { symbol: 'MSFT', price: '$374.07', change: '+0.9%', positive: true },
    { symbol: 'AMZN', price: '$145.18', change: '+2.1%', positive: true },
    { symbol: 'GOOGL', price: '$132.40', change: '-1.2%', positive: false },
    { symbol: 'META', price: '$334.22', change: '+0.4%', positive: true },
    { symbol: 'BRK.B', price: '$358.90', change: '0.0%', positive: false },
    { symbol: 'JPM', price: '$152.04', change: '+1.1%', positive: true },
    { symbol: 'V', price: '$245.10', change: '-0.5%', positive: false },
    { symbol: 'BTC', price: '$44,205', change: '+3.8%', positive: true },
    { symbol: 'ETH', price: '$2,291', change: '+2.4%', positive: true },
  ];

  const holdings = [
    { symbol: 'NVDA', shares: '12 Shares', value: '$5,797.80', gain: '+$420.20 (7.8%)', positive: true },
    { symbol: 'AAPL', shares: '25 Shares', value: '$4,813.25', gain: '+$112.50 (2.4%)', positive: true },
    { symbol: 'BTC', shares: '0.42 Coins', value: '$18,566.10', gain: '-$240.15 (-1.3%)', positive: false },
  ];

  const news = [
    { time: '12:04 PM', title: "Federal Reserve minutes suggest 'patience' on further rate moves.", preview: 'Markets reacting positively to dovish tone...' },
    { time: '11:45 AM', title: 'Tech sector leads morning rally amid AI breakthrough news.', preview: 'Nvidia (NVDA) surges 4.2% in pre-market...' },
    { time: '10:30 AM', title: 'Oil prices stabilize after supply cut reassurance.', preview: 'Brent crude holding steady at $84.50...' },
    { time: '09:15 AM', title: 'Retail sales data beats expectations for third month.', preview: '' },
  ];

  return (
    <div className={`min-h-screen ${isDark ? 'bg-background' : 'bg-background'} ${isDark ? 'dark' : ''}`}>
      <TopAppBar />

      <main className="pt-24 px-4 md:px-8 max-w-7xl mx-auto pb-12">
        {/* Sub-Tabs */}
        <div className={`flex overflow-x-auto gap-2 pb-4 mb-6 no-scrollbar`}>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-5 py-2 rounded-full text-sm font-bold whitespace-nowrap transition-all ${
                activeTab === tab.id
                  ? isDark
                    ? 'bg-primary text-on-primary'
                    : 'bg-primary text-on-primary'
                  : isDark
                  ? 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'
                  : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 'intelligence' && (
          <div className="grid grid-cols-12 gap-6 pb-12">
            {/* Left Column: Market Intelligence & News */}
            <div className="col-span-12 lg:col-span-4 flex flex-col gap-6">
              {/* Sentiment & Intelligence Bento */}
              <Card className={isDark ? 'bg-surface-container' : 'bg-surface-container'}>
                <h2 className={`text-lg font-bold italic mb-4 ${isDark ? 'text-primary' : 'text-primary'}`}>
                  Market Intelligence
                </h2>
                <div className="grid grid-cols-2 gap-4">
                  <div className={`p-4 rounded-lg flex flex-col gap-1 border ${isDark ? 'bg-surface-bright border-primary/5' : 'bg-surface-bright border-primary/5'}`}>
                    <span className="text-xs font-bold text-stone-500 uppercase">Sentiment</span>
                    <span className={`text-2xl font-bold ${isDark ? 'text-tertiary' : 'text-tertiary'}`}>Greed 74</span>
                    <div className="w-full h-1.5 bg-surface-variant rounded-full mt-2">
                      <div className={`h-full ${isDark ? 'bg-tertiary' : 'bg-tertiary'} rounded-full`} style={{ width: '74%' }}></div>
                    </div>
                  </div>
                  <div className={`p-4 rounded-lg flex flex-col gap-1 border ${isDark ? 'bg-surface-bright border-primary/5' : 'bg-surface-bright border-primary/5'}`}>
                    <span className="text-xs font-bold text-stone-500 uppercase">CPI Inflation</span>
                    <span className={`text-2xl font-bold ${isDark ? 'text-error' : 'text-error'}`}>3.2%</span>
                    <span className="text-[10px] text-on-surface-variant font-semibold">↑ 0.1% Prev Month</span>
                  </div>
                  <div className={`col-span-2 p-4 rounded-lg border ${isDark ? 'bg-primary/5 border-primary/10' : 'bg-primary/5 border-primary/10'}`}>
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-xs font-bold text-primary uppercase">Risk Exposure</span>
                      <span className="material-symbols-outlined text-primary text-sm">shield</span>
                    </div>
                    <p className="text-sm text-on-surface leading-relaxed italic">
                      "Global markets stabilizing as central banks signal potential rate pauses in Q4."
                    </p>
                  </div>
                </div>
              </Card>

              {/* News Feed */}
              <Card className={`flex flex-col flex-grow border ${isDark ? 'bg-surface-container border-outline-variant/30' : 'bg-surface-container border-outline-variant/30'}`}>
                <div className="flex justify-between items-center mb-4 pb-4 border-b border-white/5">
                  <h2 className={`text-lg font-bold italic ${isDark ? 'text-primary' : 'text-primary'}`}>
                    Intelligence Feed
                  </h2>
                  <span className={`text-xs font-bold px-2 py-1 rounded ${isDark ? 'bg-tertiary/10 text-tertiary' : 'bg-tertiary/10 text-tertiary'}`}>
                    LIVE
                  </span>
                </div>
                <div className="space-y-4 overflow-y-auto max-h-[400px]">
                  {news.map((item, idx) => (
                    <div key={idx} className={`group border-l-2 border-primary/30 pl-4 py-1 hover:border-primary transition-all`}>
                      <span className="text-[10px] font-bold text-stone-400">{item.time}</span>
                      <h3 className={`text-sm font-bold ${isDark ? 'text-on-surface group-hover:text-primary' : 'text-on-surface group-hover:text-primary'} transition-colors`}>
                        {item.title}
                      </h3>
                      {item.preview && (
                        <p className="text-xs text-on-surface-variant mt-1">{item.preview}</p>
                      )}
                    </div>
                  ))}
                </div>
              </Card>
            </div>

            {/* Middle Column: Live Prices & Tickers */}
            <div className="col-span-12 lg:col-span-5 flex flex-col gap-6">
              <Card className={isDark ? 'bg-surface-bright' : 'bg-surface-bright'}>
                <div className="flex justify-between items-center mb-6">
                  <h2 className={`text-xl font-bold italic ${isDark ? 'text-primary' : 'text-primary'}`}>
                    Live Tickers ({tickers.length})
                  </h2>
                  <div className="flex gap-2">
                    <button className="material-symbols-outlined text-stone-400 hover:text-primary">search</button>
                    <button className="material-symbols-outlined text-stone-400 hover:text-primary">filter_list</button>
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 overflow-y-auto max-h-[700px]">
                  {tickers.map((ticker, idx) => (
                    <div key={idx} className={`p-3 rounded-lg border transition-colors cursor-pointer ${isDark ? 'bg-surface-container border-outline-variant/20 hover:border-primary/40' : 'bg-surface-container border-outline-variant/20 hover:border-primary/40'}`}>
                      <div className="flex justify-between items-start">
                        <span className="text-xs font-extrabold text-on-surface">{ticker.symbol}</span>
                        <span className={`text-[10px] font-bold ${ticker.positive ? 'text-primary' : 'text-error'}`}>
                          {ticker.change}
                        </span>
                      </div>
                      <span className="text-lg font-bold text-on-surface block mt-1">{ticker.price}</span>
                    </div>
                  ))}
                </div>
              </Card>
            </div>

            {/* Right Column: Holdings & Portfolio Analytics */}
            <div className="col-span-12 lg:col-span-3 flex flex-col gap-6">
              {/* My Holdings */}
              <Card className={isDark ? 'bg-surface-container-highest' : 'bg-surface-container-highest'}>
                <h2 className={`text-lg font-bold italic mb-4 ${isDark ? 'text-primary' : 'text-primary'}`}>
                  Core Holdings
                </h2>
                <div className="space-y-4">
                  {holdings.map((holding, idx) => (
                    <div key={idx} className="flex justify-between items-center">
                      <div className="flex flex-col">
                        <span className="text-sm font-bold text-on-surface">{holding.symbol}</span>
                        <span className="text-[10px] text-stone-500">{holding.shares}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-sm font-bold block text-on-surface">{holding.value}</span>
                        <span className={`text-[10px] font-bold ${holding.positive ? 'text-primary' : 'text-error'}`}>
                          {holding.gain}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
                <Button className="w-full mt-6" variant="primary">
                  Execute Trade
                </Button>
              </Card>

              {/* Event Calendar */}
              <Card className={isDark ? 'bg-surface-container' : 'bg-surface-container'}>
                <h2 className={`text-lg font-bold italic mb-4 ${isDark ? 'text-primary' : 'text-primary'}`}>
                  Upcoming Events
                </h2>
                <div className="space-y-4">
                  {[
                    { month: 'OCT', day: '24', title: 'MSFT Earnings Call', desc: 'Post-market execution' },
                    { month: 'OCT', day: '27', title: 'PCE Price Index', desc: 'Macro Volatility Event' },
                  ].map((event, idx) => (
                    <div key={idx} className="flex gap-4">
                      <div className={`flex flex-col items-center justify-center rounded w-10 h-10 border ${isDark ? 'bg-surface-bright border-outline-variant/50' : 'bg-surface-bright border-outline-variant/50'}`}>
                        <span className="text-[10px] font-bold text-stone-400">{event.month}</span>
                        <span className={`text-sm font-bold ${isDark ? 'text-primary' : 'text-primary'}`}>{event.day}</span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-xs font-bold text-on-surface">{event.title}</span>
                        <span className="text-[10px] text-stone-500">{event.desc}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </div>
        )}
      </main>

      <BottomNavBar activeTab="market" />
    </div>
  );
};

export default MarketIntelligenceTerminal;
