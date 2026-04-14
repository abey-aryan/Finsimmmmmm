import React from 'react';
import { useTheme } from '../context/ThemeContext';

export const TopAppBar = ({ title = 'Finance Bandersnatch', userBalance = 'Q3 · $42,050', showSettings = true }) => {
  const { isDark } = useTheme();

  return (
    <header
      className={`fixed top-0 w-full z-50 flex items-center justify-between px-6 h-20 ${
        isDark
          ? 'bg-[#131313]/40 backdrop-blur-[40px] border-b border-[#3c4a42]/20'
          : 'bg-[#faf6f0] border-b border-stone-200/50'
      } shadow-[0_4px_20px_rgba(46,50,48,0.06)]`}
    >
      <div className="flex items-center gap-3">
        <div
          className={`w-10 h-10 rounded-full overflow-hidden flex items-center justify-center ${
            isDark ? 'bg-primary-fixed' : 'bg-primary/10'
          }`}
        >
          <img
            alt="User profile avatar"
            className="w-full h-full object-cover"
            src="https://lh3.googleusercontent.com/aida-public/AB6AXuBQu0leiYbI60U8cnAr3mXb4HFddQE92SsGQ_NeddHagUiBoeZXbKXU2_RpJm-GIOtMOLTzBbotLf3EPmPzuoDNTm3mH29WCsAgoMYRN2gX1fIPxlDhgrew2T3F1ZLdLkChth8Kc7YBuHpeV3E6eENvwaKHS0NF_UObIExaO77uyvqpjYEBKFCz0BhrgwudmxgYtNTlQxPic4oLaH_e6rwAGvJ8-43Q1hnU68witpV0_OGoRKfutK7Z6QfZDNvXMySLg7q0a3tbdg"
          />
        </div>
        <h1
          className={`text-xl font-bold ${
            isDark ? 'text-[#4edea3]' : 'text-[#4a7c59]'
          } font-serif italic`}
        >
          {title}
        </h1>
      </div>

      <div className="flex items-center gap-4">
        <span
          className={`font-sans font-bold ${
            isDark ? 'text-stone-400' : 'text-stone-500'
          }`}
        >
          {userBalance}
        </span>
        {showSettings && (
          <button
            className={`p-2 rounded-full transition-colors ${
              isDark
                ? 'text-[#4edea3] hover:bg-white/10'
                : 'text-[#4a7c59] hover:bg-[#4a7c59]/10'
            }`}
          >
            <span className="material-symbols-outlined">settings</span>
          </button>
        )}
      </div>
    </header>
  );
};

export const BottomNavBar = ({ activeTab = 'portfolio' }) => {
  const { isDark } = useTheme();

  const navItems = [
    { id: 'portfolio', icon: 'account_balance_wallet', label: 'Portfolio' },
    { id: 'market', icon: 'trending_up', label: 'Market' },
    { id: 'strategy', icon: 'psychology', label: 'Strategy' },
    { id: 'profile', icon: 'person', label: 'Profile' },
  ];

  return (
    <nav
      className={`fixed bottom-0 w-full z-50 flex justify-around items-center px-4 py-3 pb-safe ${
        isDark
          ? 'bg-[#131313]/95 dark:bg-stone-900/95 border-t border-[#3c4a42]/20'
          : 'bg-[#faf6f0]/95 border-t border-stone-200'
      } backdrop-blur-md shadow-[0_-4px_20px_rgba(46,50,48,0.04)] rounded-t-2xl`}
    >
      {navItems.map((item) => (
        <a
          key={item.id}
          href={`#${item.id}`}
          className={`flex flex-col items-center justify-center text-xs font-semibold gap-1 px-3 py-1 rounded-xl transition-all ${
            activeTab === item.id
              ? isDark
                ? 'text-[#4edea3] bg-[#10b981]/10'
                : 'text-[#4a7c59] bg-[#4a7c59]/10'
              : isDark
              ? 'text-stone-400 hover:text-[#4edea3]'
              : 'text-stone-500 hover:text-[#4a7c59]'
          }`}
        >
          <span className="material-symbols-outlined text-lg">{item.icon}</span>
          <span>{item.label}</span>
        </a>
      ))}
    </nav>
  );
};
