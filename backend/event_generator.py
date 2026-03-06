"""
Finance Bandersnatch - Event Generator
Generates market events and personal life events each quarter
"""

import random
import uuid
from typing import Optional


MARKET_EVENTS = {
    "bull": [
        {
            "id": "bull_run",
            "title": "🚀 Bull Market Rally",
            "description": "Investor sentiment surges. Equities across all sectors climb sharply.",
            "affects": "stocks",
            "portfolio_impact": 0.08,
            "severity": "positive",
            "category": "market",
        },
        {
            "id": "tech_earnings",
            "title": "💻 Tech Earnings Beat",
            "description": "Major tech companies report record earnings. Sector ETFs jump 12%.",
            "affects": "stocks",
            "portfolio_impact": 0.12,
            "severity": "positive",
            "category": "sector",
        },
        {
            "id": "fed_rate_cut",
            "title": "🏦 Fed Cuts Rates",
            "description": "Federal Reserve cuts interest rates by 50bps. Liquidity floods markets.",
            "affects": "stocks",
            "portfolio_impact": 0.06,
            "severity": "positive",
            "category": "monetary",
        },
    ],
    "bear": [
        {
            "id": "rate_hike",
            "title": "📈 Interest Rate Hike",
            "description": "Central bank raises rates aggressively to combat inflation.",
            "affects": "stocks",
            "portfolio_impact": -0.06,
            "severity": "negative",
            "category": "monetary",
        },
        {
            "id": "recession_fears",
            "title": "😰 Recession Fears Mount",
            "description": "GDP growth slows. Consumer confidence collapses. Bear market begins.",
            "affects": "stocks",
            "portfolio_impact": -0.10,
            "severity": "negative",
            "category": "macro",
        },
    ],
    "crash": [
        {
            "id": "black_monday",
            "title": "💥 Market Crash — Black Event",
            "description": "Panic selling triggers circuit breakers. Markets halt trading twice.",
            "affects": "stocks",
            "portfolio_impact": -0.28,
            "severity": "catastrophic",
            "category": "crash",
        },
        {
            "id": "bank_collapse",
            "title": "🏚️ Major Bank Collapses",
            "description": "Systemic risk spreads as a top-5 bank fails. Credit markets freeze.",
            "affects": "stocks",
            "portfolio_impact": -0.22,
            "severity": "catastrophic",
            "category": "systemic",
        },
        {
            "id": "gold_surge_crash",
            "title": "🥇 Gold Surges in Flight to Safety",
            "description": "As equities collapse, gold jumps 15% as investors flee to safety.",
            "affects": "gold",
            "portfolio_impact": 0.15,
            "severity": "positive",
            "category": "safe_haven",
        },
    ],
    "boom": [
        {
            "id": "ipo_frenzy",
            "title": "🎉 IPO Frenzy — Markets Euphoric",
            "description": "Record IPOs flood the market. Speculative stocks double overnight.",
            "affects": "stocks",
            "portfolio_impact": 0.20,
            "severity": "positive",
            "category": "speculation",
        },
        {
            "id": "ai_revolution",
            "title": "🤖 AI Sector Explodes",
            "description": "Artificial intelligence companies surge. Index gains 25% this quarter.",
            "affects": "stocks",
            "portfolio_impact": 0.25,
            "severity": "very_positive",
            "category": "sector",
        },
    ],
    "neutral": [
        {
            "id": "sector_rotation",
            "title": "🔄 Sector Rotation",
            "description": "Capital rotates from growth to value stocks. Mixed signals for investors.",
            "affects": "stocks",
            "portfolio_impact": 0.01,
            "severity": "neutral",
            "category": "rotation",
        },
        {
            "id": "gold_steady",
            "title": "🪨 Gold Holds Steady",
            "description": "Geopolitical tensions keep gold in demand. Modest gains for holders.",
            "affects": "gold",
            "portfolio_impact": 0.02,
            "severity": "slight_positive",
            "category": "commodity",
        },
        {
            "id": "inflation_tick",
            "title": "📊 Inflation Ticks Up",
            "description": "CPI prints hotter than expected. Bonds sell off, cash loses value.",
            "affects": "cash",
            "portfolio_impact": -0.008,
            "severity": "slight_negative",
            "category": "inflation",
        },
    ],
}

CRISIS_EXTRA_EVENTS = {
    "financial_crisis": [
        {
            "id": "lehman_moment",
            "title": "☠️ Lehman Moment — Systemic Collapse",
            "description": "A too-big-to-fail institution implodes. Government bailouts begin.",
            "affects": "stocks",
            "portfolio_impact": -0.35,
            "severity": "catastrophic",
            "category": "systemic",
        }
    ],
    "hyperinflation": [
        {
            "id": "currency_devaluation",
            "title": "💸 Currency Devaluation",
            "description": "Local currency loses 30% of value. Import costs skyrocket.",
            "affects": "cash",
            "portfolio_impact": -0.30,
            "severity": "catastrophic",
            "category": "monetary",
        }
    ],
    "tech_boom": [
        {
            "id": "unicorn_surge",
            "title": "🦄 Unicorn Boom — Valuations Explode",
            "description": "10 new unicorns minted this quarter. Startup equity triples.",
            "affects": "stocks",
            "portfolio_impact": 0.35,
            "severity": "very_positive",
            "category": "startup",
        }
    ],
    "war_economy": [
        {
            "id": "defense_contracts",
            "title": "⚔️ Defense Spending Surges",
            "description": "Government contracts flood defense sector. Civilian goods scarce.",
            "affects": "stocks",
            "portfolio_impact": 0.12,
            "severity": "mixed",
            "category": "geopolitical",
        }
    ],
}

LIFE_EVENTS = [
    {
        "id": "marriage",
        "title": "💍 Marriage Expenses",
        "description": "You're getting married! Wedding costs, honeymoon, and new home setup.",
        "financial_impact": -28000,
        "probability": 0.04,
        "choices": [
            {"id": "pay_cash", "label": "Pay from savings", "consequence": "Cash drain but debt-free"},
            {"id": "take_loan", "label": "Take a personal loan", "consequence": "Preserve cash, pay interest"},
            {"id": "minimal_wedding", "label": "Have a small wedding (50% cost)", "consequence": "Save money, simple celebration"},
        ],
        "category": "life_milestone",
    },
    {
        "id": "medical_emergency",
        "title": "🏥 Medical Emergency",
        "description": "Unexpected surgery and hospitalization. $35,000 in medical bills.",
        "financial_impact": -35000,
        "probability": 0.06,
        "choices": [
            {"id": "pay_cash", "label": "Pay out of pocket", "consequence": "Drains cash reserves"},
            {"id": "take_loan", "label": "Medical financing", "consequence": "0% interest for 18 months then 28%"},
            {"id": "payment_plan", "label": "Hospital payment plan", "consequence": "Small monthly payments"},
        ],
        "category": "emergency",
        "salary_effect": -0.1,
    },
    {
        "id": "job_promotion",
        "title": "🎯 Job Promotion",
        "description": "Congratulations! You've been promoted to Senior Director with a 25% raise.",
        "financial_impact": 5000,
        "probability": 0.08,
        "choices": [
            {"id": "invest_raise", "label": "Invest the extra income", "consequence": "Compounding wealth growth"},
            {"id": "lifestyle_upgrade", "label": "Upgrade lifestyle", "consequence": "Higher standard of living"},
        ],
        "category": "opportunity",
        "salary_effect": 0.25,
    },
    {
        "id": "job_loss",
        "title": "📋 Layoff Notice",
        "description": "Company downsizes. You've lost your job. Severance: 3 months salary.",
        "financial_impact": 0,
        "probability": 0.05,
        "choices": [
            {"id": "job_search", "label": "Aggressively job hunt", "consequence": "6-month gap, then recover"},
            {"id": "start_business", "label": "Start your own business", "consequence": "High risk, high reward"},
        ],
        "category": "crisis",
        "salary_effect": -1.0,
    },
    {
        "id": "education_cost",
        "title": "🎓 Higher Education",
        "description": "MBA program opportunity. $45,000 tuition with strong ROI potential.",
        "financial_impact": -45000,
        "probability": 0.04,
        "choices": [
            {"id": "pay_full", "label": "Pay full tuition", "consequence": "Immediate hit, long-term career boost"},
            {"id": "student_loan", "label": "Take student loans", "consequence": "Debt but preserve capital"},
            {"id": "decline", "label": "Decline the opportunity", "consequence": "No cost, no career boost"},
        ],
        "category": "opportunity",
        "salary_effect": 0.15,
    },
    {
        "id": "real_estate_opportunity",
        "title": "🏠 Real Estate Deal",
        "description": "Below-market property available. Down payment: $60,000. Mortgage: $240,000.",
        "financial_impact": -60000,
        "probability": 0.05,
        "choices": [
            {"id": "buy_property", "label": "Buy the property", "consequence": "Major asset acquired, mortgage debt"},
            {"id": "skip", "label": "Pass on this deal", "consequence": "Keep capital liquid"},
        ],
        "category": "investment",
    },
    {
        "id": "inheritance",
        "title": "🏛️ Inheritance Received",
        "description": "Unexpected windfall — a relative left you $80,000.",
        "financial_impact": 80000,
        "probability": 0.02,
        "choices": [
            {"id": "invest_all", "label": "Invest everything", "consequence": "Maximum growth potential"},
            {"id": "pay_debt", "label": "Pay off debt", "consequence": "Reduce interest burden"},
            {"id": "split", "label": "Split 50/50 invest & spend", "consequence": "Balanced approach"},
        ],
        "category": "windfall",
    },
    {
        "id": "car_breakdown",
        "title": "🚗 Car Breakdown",
        "description": "Major car repair or replacement needed. Cost: $8,000–$25,000.",
        "financial_impact": -12000,
        "probability": 0.07,
        "choices": [
            {"id": "pay_cash", "label": "Pay cash", "consequence": "Done quickly, cash gone"},
            {"id": "auto_loan", "label": "Auto loan", "consequence": "Monthly payments for 5 years"},
        ],
        "category": "expense",
    },
]


class EventGenerator:
    """Generates randomized market and life events each quarter"""

    def __init__(self, crisis_pack: str = "normal"):
        self.crisis_pack = crisis_pack

    def generate_market_events(self, market_conditions) -> list:
        """Generate 1-3 market events based on current sentiment"""
        sentiment = market_conditions.sentiment
        events = []

        # Base events for sentiment
        base_pool = MARKET_EVENTS.get(sentiment, MARKET_EVENTS["neutral"])
        n_events = random.randint(1, min(3, len(base_pool)))
        selected = random.sample(base_pool, n_events)
        events.extend(selected)

        # Crisis pack specific events (20% chance each quarter)
        if self.crisis_pack != "normal" and random.random() < 0.20:
            crisis_pool = CRISIS_EXTRA_EVENTS.get(self.crisis_pack, [])
            if crisis_pool:
                events.append(random.choice(crisis_pool))

        # Add unique IDs
        for ev in events:
            ev["event_uuid"] = str(uuid.uuid4())[:8]

        return events

    def generate_life_events(self, portfolio, quarter: int) -> list:
        """Generate personal life events with weighted probability"""
        triggered = []
        for event in LIFE_EVENTS:
            prob = event["probability"]
            # Adjust probability based on quarter (some events more likely in certain times)
            if event["id"] == "job_loss" and quarter > 8:
                prob *= 1.3
            if random.random() < prob:
                triggered.append(dict(event))

        # Max 2 life events per quarter
        if len(triggered) > 2:
            triggered = random.sample(triggered, 2)

        return triggered
