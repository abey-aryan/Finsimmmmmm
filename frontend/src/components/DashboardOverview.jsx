import React, { useState } from 'react';
import { TopAppBar, BottomNavBar } from './Navigation';
import { useTheme } from '../context/ThemeContext';
import { Card, SectionHeader, StatCard, ProgressBar, Button } from './UILibrary';

export const DashboardOverview = () => {
  const { isDark } = useTheme();
  const [selectedTab, setSelectedTab] = useState('overview');

  const tabs = ['Overview', 'Decisions', 'Education'];

  return (
    <div className={`min-h-screen ${isDark ? 'bg-background' : 'bg-background'} ${isDark ? 'dark' : ''}`}>
      <TopAppBar />

      <main className="pt-24 px-4 md:px-8 max-w-5xl mx-auto pb-24">
        {/* Dashboard Tabs */}
        <div className={`flex gap-8 mb-8 border-b ${isDark ? 'border-white/5' : 'border-outline-variant/30'} overflow-x-auto`}>
          {tabs.map((tab, idx) => (
            <button
              key={idx}
              onClick={() => setSelectedTab(tab.toLowerCase())}
              className={`pb-4 font-bold text-lg transition-colors whitespace-nowrap ${
                selectedTab === tab.toLowerCase()
                  ? isDark
                    ? 'text-primary border-b-2 border-primary'
                    : 'text-primary border-b-2 border-primary'
                  : isDark
                  ? 'text-secondary hover:text-primary'
                  : 'text-secondary hover:text-primary'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Hero Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {/* Primary Net Worth Card */}
          <div
            className={`md:col-span-2 p-8 rounded-xl shadow-lg relative overflow-hidden flex flex-col justify-between h-64 ${
              isDark ? 'bg-primary text-on-primary' : 'bg-primary text-on-primary'
            }`}
          >
            <div className="relative z-10">
              <h2 className="text-on-primary/80 text-lg mb-1">Total Net Worth</h2>
              <div className="flex items-baseline gap-2">
                <span className="text-5xl font-bold tracking-tight">$142,850</span>
                <span className={`px-2 py-0.5 rounded text-xs font-bold ${isDark ? 'bg-primary-container text-on-primary-container' : 'bg-primary-container text-on-primary-container'}`}>
                  +4.2%
                </span>
              </div>
            </div>
            <div className="relative z-10 flex justify-between items-end">
              <div className="flex flex-col">
                <span className="text-on-primary/70 text-sm">Cash on Hand</span>
                <span className="text-2xl font-bold">$12,400</span>
              </div>
              <Button variant="secondary" size="md" className="bg-surface-bright text-primary">
                Add Funds
              </Button>
            </div>
            {/* Abstract decoration */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-primary-container/20 rounded-full -mr-20 -mt-20 blur-3xl"></div>
          </div>

          {/* Quarter Progress Card */}
          <Card className={`flex flex-col justify-between h-64 ${isDark ? 'bg-surface-container' : 'bg-surface-container'}`}>
            <div>
              <h3 className="text-lg font-bold mb-4">Q3 Progress</h3>
              <div className="flex items-center justify-center relative py-4">
                <svg className="w-32 h-32 transform -rotate-90">
                  <circle
                    className="text-surface-variant"
                    cx="64"
                    cy="64"
                    fill="transparent"
                    r="58"
                    stroke="currentColor"
                    strokeWidth="8"
                  ></circle>
                  <circle
                    className="text-primary"
                    cx="64"
                    cy="64"
                    fill="transparent"
                    r="58"
                    stroke="currentColor"
                    strokeDasharray="364.4"
                    strokeDashoffset="100"
                    strokeWidth="8"
                  ></circle>
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-extrabold">72%</span>
                  <span className="text-[10px] uppercase tracking-wider font-bold text-secondary">of Goal</span>
                </div>
              </div>
            </div>
            <p className="text-sm text-center text-secondary leading-tight">
              You're <span className="font-bold text-on-surface">$2,400</span> away from your Q3 savings milestone.
            </p>
          </Card>
        </div>

        {/* Market Tip Card */}
        <div
          className={`mb-10 p-8 rounded-xl flex flex-col md:flex-row items-center gap-8 border transition-transform hover:-translate-y-1 cursor-pointer ${
            isDark
              ? 'bg-tertiary-fixed text-on-tertiary-fixed border-tertiary/10'
              : 'bg-tertiary-fixed text-on-tertiary-fixed border-tertiary/10'
          } shadow-[0_4px_20px_rgba(112,92,48,0.1)]`}
        >
          <div className="w-20 h-20 bg-tertiary/20 rounded-full flex items-center justify-center flex-shrink-0">
            <span className="material-symbols-outlined text-4xl" style={{fontVariationSettings: "'FILL' 1"}}>
              lightbulb
            </span>
          </div>
          <div className="flex-grow text-center md:text-left">
            <h3 className="text-2xl font-bold mb-2">Today's Market Tip</h3>
            <p className="text-lg leading-relaxed text-on-tertiary-fixed-variant italic">
              "The market is currently down. <span className="font-bold not-italic font-sans text-on-tertiary-fixed">Hold fast.</span> Panic selling only locks in losses. History shows markets breathe out before they breathe in again."
            </p>
          </div>
          <div className="flex-shrink-0">
            <span className="material-symbols-outlined text-3xl opacity-40 hover:opacity-100 transition-opacity">
              arrow_forward_ios
            </span>
          </div>
        </div>

        {/* Educational Bento/Grid */}
        <SectionHeader title="For You" icon="school" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            {
              title: 'Compound Interest 101',
              description: 'Learn how small, regular contributions grow over decades into a massive nest egg.',
              level: 'Beginner',
              levelColor: 'tertiary',
              image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBVNOT7dEkEtwPIOavRPYqSJnLSIlGFVT8MuN3j95903Y53bdd0TNnt-SUIPt2Sgo4Z7YouMre1UO0l8BX9aFuhf5JG3Xx-IhY1GRQeADFJQdBK806-Y8ip5Worx5RTpPp6Ozj55lEH59CEOqumpebd4apEBWCNDOXYaIx7WL_Sl0XqwDYx2eP1ZJONcmzRnlbVvaNk9w0JOzj4K96SVA0nn8e9nvB88RPwmth1aaMh5mhi0-7qkYR0tHg1N-VsPd-aHUmSp9a01w',
            },
            {
              title: 'Diversification Basics',
              description: 'Why putting all your eggs in one basket is the biggest risk you can take.',
              level: 'Concepts',
              levelColor: 'tertiary',
              image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBoItINFfJu2OaFlLm_p1LHrrAXKNEKNRgP48K0zx3MVQtKvClVuDLQSFxJvZUYAy9JoZzZONqF5etoOH5hkVtehrjCa1IyGiJxoMH-LXm84VMC0CgpA6zLIfHucuR60cMBHldoyGpBDhfwV6VD5MI_zTkn7sSux9IfLyZk5d1EHar67lejmQlyd-tkkjdVpVVN2u2xmRmjhmbUGVdRrEq_ogTi1ZoVe4fWnOBT2NxcJRo_0tOAd5bnxztn7NKjasN9nDYsflpEXw',
            },
          ].map((course, idx) => (
            <Card key={idx} className={isDark ? 'bg-surface-container-low' : 'bg-surface-container-low'}>
              <div className="h-40 bg-stone-200 rounded-lg mb-4 overflow-hidden">
                <img
                  className="w-full h-full object-cover"
                  src={course.image}
                  alt={course.title}
                />
              </div>
              <span className={`text-xs font-bold uppercase tracking-widest ${isDark ? 'text-tertiary' : 'text-tertiary'}`}>
                {course.level}
              </span>
              <h4 className="text-xl font-bold mt-1 mb-2">
                {course.title}
              </h4>
              <p className="text-sm text-secondary line-clamp-2">
                {course.description}
              </p>
            </Card>
          ))}
          {/* Action Card */}
          <Card className={`${isDark ? 'bg-primary-container/10 border-2 border-dashed border-primary-container' : 'bg-primary-container/10 border-2 border-dashed border-primary-container'} flex flex-col items-center justify-center text-center`}>
            <span className="material-symbols-outlined text-4xl text-primary mb-4">psychology</span>
            <div>
              <h4 className="font-bold text-on-surface">Financial Health Quiz</h4>
              <p className="text-sm text-secondary">See how your habits compare to top earners.</p>
            </div>
            <Button variant="ghost" className="mt-4">Take the Quiz</Button>
          </Card>
        </div>
      </main>

      <BottomNavBar activeTab="portfolio" />
    </div>
  );
};

export default DashboardOverview;
