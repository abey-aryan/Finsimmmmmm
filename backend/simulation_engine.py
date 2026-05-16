"""
Finance Bandersnatch - Simulation Engine v2
Core quarterly simulation logic with per-share portfolio management
"""

import random
import math
from dataclasses import dataclass, field, asdict
from typing import Optional, Dict
from enum import Enum
import uuid


class LifeMode(str, Enum):
    CORPORATE_EMPLOYEE    = "corporate_employee"
    STARTUP_FOUNDER       = "startup_founder"
    AGGRESSIVE_TRADER     = "aggressive_trader"
    CONSERVATIVE_INVESTOR = "conservative_investor"
    DEBT_HEAVY            = "debt_heavy"
    GIG_WORKER            = "gig_worker"
    RETIREE               = "retiree"
    RECENT_GRADUATE       = "recent_graduate"
    SMALL_BUSINESS_OWNER  = "small_business_owner"
    INHERITOR             = "inheritor"
    SINGLE_PARENT         = "single_parent"
    IMMIGRANT_WORKER      = "immigrant_worker"
    CRYPTO_NATIVE         = "crypto_native"


class CrisisPack(str, Enum):
    FINANCIAL_CRISIS    = "financial_crisis"
    HYPERINFLATION      = "hyperinflation"
    TECH_BOOM           = "tech_boom"
    WAR_ECONOMY         = "war_economy"
    NORMAL              = "normal"
    PANDEMIC            = "pandemic"
    STAGFLATION         = "stagflation"
    CRYPTO_WINTER       = "crypto_winter"
    GREEN_TRANSITION    = "green_transition"


STOCK_UNIVERSE = {
    # ── Technology ──
    "AAPL":  {"name": "Apple Inc.",           "sector": "Tech",       "base_price": 178.0,  "volatility": 0.022},
    "MSFT":  {"name": "Microsoft Corp.",      "sector": "Tech",       "base_price": 415.0,  "volatility": 0.019},
    "GOOGL": {"name": "Alphabet Inc.",        "sector": "Tech",       "base_price": 140.0,  "volatility": 0.024},
    "META":  {"name": "Meta Platforms",       "sector": "Tech",       "base_price": 505.0,  "volatility": 0.031},
    "NVDA":  {"name": "NVIDIA Corp.",         "sector": "Tech",       "base_price": 875.0,  "volatility": 0.048},
    "AMD":   {"name": "AMD",                  "sector": "Tech",       "base_price": 175.0,  "volatility": 0.045},
    "INTC":  {"name": "Intel Corp.",          "sector": "Tech",       "base_price": 42.0,   "volatility": 0.028},
    "CRM":   {"name": "Salesforce Inc.",      "sector": "Tech",       "base_price": 280.0,  "volatility": 0.032},
    "ADBE":  {"name": "Adobe Inc.",           "sector": "Tech",       "base_price": 550.0,  "volatility": 0.029},
    "ORCL":  {"name": "Oracle Corp.",         "sector": "Tech",       "base_price": 135.0,  "volatility": 0.024},
    # ── Consumer / Retail ──
    "AMZN":  {"name": "Amazon.com Inc.",      "sector": "Retail",     "base_price": 178.0,  "volatility": 0.026},
    "SHOP":  {"name": "Shopify Inc.",         "sector": "Retail",     "base_price": 72.0,   "volatility": 0.055},
    "WMT":   {"name": "Walmart Inc.",         "sector": "Retail",     "base_price": 175.0,  "volatility": 0.012},
    "TGT":   {"name": "Target Corp.",         "sector": "Retail",     "base_price": 145.0,  "volatility": 0.022},
    "COST":  {"name": "Costco Wholesale",     "sector": "Retail",     "base_price": 780.0,  "volatility": 0.015},
    # ── EV / Clean Energy ──
    "TSLA":  {"name": "Tesla Inc.",           "sector": "EV/Tech",    "base_price": 250.0,  "volatility": 0.052},
    "RIVN":  {"name": "Rivian Automotive",    "sector": "EV/Tech",    "base_price": 14.0,   "volatility": 0.075},
    "NIO":   {"name": "NIO Inc.",             "sector": "EV/Tech",    "base_price": 6.5,    "volatility": 0.080},
    "ENPH":  {"name": "Enphase Energy",       "sector": "EV/Tech",    "base_price": 115.0,  "volatility": 0.065},
    # ── Finance ──
    "JPM":   {"name": "JPMorgan Chase",       "sector": "Finance",    "base_price": 198.0,  "volatility": 0.018},
    "BAC":   {"name": "Bank of America",      "sector": "Finance",    "base_price": 38.0,   "volatility": 0.022},
    "GS":    {"name": "Goldman Sachs",        "sector": "Finance",    "base_price": 460.0,  "volatility": 0.025},
    "BRK":   {"name": "Berkshire Hathaway B", "sector": "Finance",    "base_price": 360.0,  "volatility": 0.012},
    "V":     {"name": "Visa Inc.",            "sector": "Finance",    "base_price": 272.0,  "volatility": 0.016},
    "MA":    {"name": "Mastercard Inc.",      "sector": "Finance",    "base_price": 455.0,  "volatility": 0.017},
    # ── Healthcare ──
    "JNJ":   {"name": "Johnson & Johnson",    "sector": "Healthcare", "base_price": 155.0,  "volatility": 0.013},
    "PFE":   {"name": "Pfizer Inc.",          "sector": "Healthcare", "base_price": 28.0,   "volatility": 0.020},
    "UNH":   {"name": "UnitedHealth Group",   "sector": "Healthcare", "base_price": 525.0,  "volatility": 0.018},
    "ABBV":  {"name": "AbbVie Inc.",          "sector": "Healthcare", "base_price": 168.0,  "volatility": 0.019},
    # ── Energy ──
    "XOM":   {"name": "ExxonMobil Corp.",     "sector": "Energy",     "base_price": 112.0,  "volatility": 0.021},
    "CVX":   {"name": "Chevron Corp.",        "sector": "Energy",     "base_price": 155.0,  "volatility": 0.020},
    "OXY":   {"name": "Occidental Petroleum", "sector": "Energy",     "base_price": 62.0,   "volatility": 0.032},
    # ── Commodities & ETFs ──
    "GLD":   {"name": "SPDR Gold ETF",        "sector": "Commodity",  "base_price": 185.0,  "volatility": 0.011},
    "SLV":   {"name": "Silver ETF",           "sector": "Commodity",  "base_price": 23.0,   "volatility": 0.020},
    "USO":   {"name": "Oil ETF",              "sector": "Commodity",  "base_price": 78.0,   "volatility": 0.028},
    # ── Index ETFs ──
    "SPY":   {"name": "S&P 500 ETF",          "sector": "Index",      "base_price": 480.0,  "volatility": 0.014},
    "QQQ":   {"name": "Nasdaq-100 ETF",       "sector": "Index",      "base_price": 440.0,  "volatility": 0.018},
    "IWM":   {"name": "Russell 2000 ETF",     "sector": "Index",      "base_price": 195.0,  "volatility": 0.022},
    "VTI":   {"name": "Vanguard Total Market","sector": "Index",      "base_price": 238.0,  "volatility": 0.013},
    # ── Defensive / Dividend ──
    "KO":    {"name": "Coca-Cola Co.",         "sector": "Consumer",  "base_price": 62.0,   "volatility": 0.010},
    "PG":    {"name": "Procter & Gamble",      "sector": "Consumer",  "base_price": 155.0,  "volatility": 0.010},
    "MCD":   {"name": "McDonald's Corp.",      "sector": "Consumer",  "base_price": 295.0,  "volatility": 0.013},
    "NEE":   {"name": "NextEra Energy",        "sector": "Utilities",  "base_price": 62.0,   "volatility": 0.018},
}

# ── Stock pools by risk profile (used for random allocation) ──
STOCK_POOLS = {
    "conservative": ["SPY", "VTI", "BRK", "JNJ", "PG", "KO", "WMT", "NEE", "GLD", "V"],
    "moderate":     ["SPY", "QQQ", "MSFT", "AAPL", "JPM", "UNH", "COST", "MA", "ABBV", "CVX"],
    "growth":       ["NVDA", "META", "GOOGL", "AMZN", "CRM", "ADBE", "ORCL", "AMD", "GS", "OXY"],
    "aggressive":   ["TSLA", "NVDA", "AMD", "RIVN", "ENPH", "SHOP", "NIO", "META", "QQQ", "IWM"],
    "income":       ["V", "MA", "JPM", "BAC", "KO", "PG", "MCD", "JNJ", "XOM", "CVX"],
    "commodity":    ["GLD", "SLV", "USO", "XOM", "CVX", "OXY", "NEE", "ENPH"],
}

# ── Life Mode Base Templates ─────────────────────────────────────────────────
# Each field is (base, ±variance). _init_portfolio() applies randomness per run.
LIFE_MODE_CONFIG = {
    LifeMode.CORPORATE_EMPLOYEE: {
        "salary": 85000, "salary_variance": 15000,
        "cash": 25000,   "cash_variance": 12000,
        "initial_stocks": {"MSFT": 20, "JNJ": 15, "SPY": 5},
        "initial_gold_oz": 25, "gold_variance": 15,
        "debt": 30000, "debt_variance": 20000,
        "description": "Stable income, moderate savings, some student debt",
        "risk_tolerance": 0.5, "tax_bracket": 0.24,
        "icon": "💼",
    },
    LifeMode.STARTUP_FOUNDER: {
        "salary": 40000, "salary_variance": 20000,
        "cash": 10000,   "cash_variance": 8000,
        "initial_stocks": {"AAPL": 30, "TSLA": 25, "GOOGL": 20},
        "initial_gold_oz": 10, "gold_variance": 10,
        "debt": 80000, "debt_variance": 40000,
        "description": "Low salary, high equity, heavy startup debt",
        "risk_tolerance": 0.85, "tax_bracket": 0.22,
        "icon": "🚀",
    },
    LifeMode.AGGRESSIVE_TRADER: {
        "salary": 60000, "salary_variance": 20000,
        "cash": 5000,    "cash_variance": 4000,
        "initial_stocks": {"TSLA": 60, "AMZN": 40, "GOOGL": 30},
        "initial_gold_oz": 5, "gold_variance": 5,
        "debt": 40000, "debt_variance": 25000,
        "description": "Most capital in volatile stocks, high leverage appetite",
        "risk_tolerance": 0.95, "tax_bracket": 0.28,
        "icon": "📈",
    },
    LifeMode.CONSERVATIVE_INVESTOR: {
        "salary": 70000, "salary_variance": 10000,
        "cash": 50000,   "cash_variance": 20000,
        "initial_stocks": {"SPY": 20, "JNJ": 30, "JPM": 15},
        "initial_gold_oz": 150, "gold_variance": 50,
        "debt": 10000, "debt_variance": 8000,
        "description": "Heavy cash and gold, minimal debt, low risk",
        "risk_tolerance": 0.2, "tax_bracket": 0.22,
        "icon": "🛡️",
    },
    LifeMode.DEBT_HEAVY: {
        "salary": 55000, "salary_variance": 10000,
        "cash": 3000,    "cash_variance": 2000,
        "initial_stocks": {"XOM": 10, "JPM": 5},
        "initial_gold_oz": 5, "gold_variance": 5,
        "debt": 150000, "debt_variance": 50000,
        "description": "Barely solvent — massive debt, minimal assets",
        "risk_tolerance": 0.6, "tax_bracket": 0.18,
        "icon": "⛓️",
    },
    LifeMode.GIG_WORKER: {
        "salary": 32000, "salary_variance": 16000,  # Highly variable income
        "cash": 4000,    "cash_variance": 3000,
        "initial_stocks": {"AMZN": 5},
        "initial_gold_oz": 2, "gold_variance": 2,
        "debt": 18000, "debt_variance": 12000,
        "description": "Freelance/gig income — unpredictable, no benefits, high hustle",
        "risk_tolerance": 0.55, "tax_bracket": 0.15,
        "icon": "🛵",
    },
    LifeMode.RETIREE: {
        "salary": 28000, "salary_variance": 5000,  # Pension + social security
        "cash": 80000,   "cash_variance": 40000,
        "initial_stocks": {"SPY": 50, "JNJ": 40, "JPM": 30},
        "initial_gold_oz": 80, "gold_variance": 40,
        "debt": 5000, "debt_variance": 5000,
        "description": "Living off savings — wealth preservation is everything",
        "risk_tolerance": 0.15, "tax_bracket": 0.12,
        "icon": "🏖️",
    },
    LifeMode.RECENT_GRADUATE: {
        "salary": 52000, "salary_variance": 18000,
        "cash": 2000,    "cash_variance": 2000,
        "initial_stocks": {},
        "initial_gold_oz": 0, "gold_variance": 0,
        "debt": 65000, "debt_variance": 35000,  # Student loans
        "description": "Fresh out of college — sky-high debt, low savings, first job",
        "risk_tolerance": 0.6, "tax_bracket": 0.22,
        "icon": "🎓",
    },
    LifeMode.SMALL_BUSINESS_OWNER: {
        "salary": 75000, "salary_variance": 35000,  # Volatile business income
        "cash": 20000,   "cash_variance": 15000,
        "initial_stocks": {"JPM": 10, "XOM": 8},
        "initial_gold_oz": 30, "gold_variance": 20,
        "debt": 90000, "debt_variance": 60000,  # Business loan
        "description": "Business owner — income volatile, asset-rich but leveraged",
        "risk_tolerance": 0.7, "tax_bracket": 0.25,
        "icon": "🏪",
    },
    LifeMode.INHERITOR: {
        "salary": 45000, "salary_variance": 20000,
        "cash": 120000,  "cash_variance": 80000,
        "initial_stocks": {"MSFT": 60, "AAPL": 40, "SPY": 30},
        "initial_gold_oz": 200, "gold_variance": 100,
        "debt": 0, "debt_variance": 0,
        "description": "Inherited wealth — low financial literacy, high stakes to protect",
        "risk_tolerance": 0.4, "tax_bracket": 0.32,
        "icon": "🏛️",
    },
    LifeMode.SINGLE_PARENT: {
        "salary": 58000, "salary_variance": 12000,
        "cash": 6000,    "cash_variance": 4000,
        "initial_stocks": {"SPY": 5},
        "initial_gold_oz": 5, "gold_variance": 5,
        "debt": 35000, "debt_variance": 20000,
        "description": "Single parent — tight budget, kids come first, no safety net",
        "risk_tolerance": 0.35, "tax_bracket": 0.20,
        "icon": "👩‍👧",
        "ongoing_expense_per_quarter": 4500,  # Childcare, school, etc.
    },
    LifeMode.IMMIGRANT_WORKER: {
        "salary": 48000, "salary_variance": 14000,
        "cash": 8000,    "cash_variance": 5000,
        "initial_stocks": {},
        "initial_gold_oz": 10, "gold_variance": 8,  # Cultural preference for gold
        "debt": 12000, "debt_variance": 8000,
        "description": "Immigrant professional — remittances drain cash, hustle mentality",
        "risk_tolerance": 0.50, "tax_bracket": 0.20,
        "icon": "🌍",
        "remittance_per_quarter": 2500,  # Regular family remittances
    },
    LifeMode.CRYPTO_NATIVE: {
        "salary": 65000, "salary_variance": 25000,
        "cash": 3000,    "cash_variance": 2000,
        "initial_stocks": {"TSLA": 15, "AMZN": 10},
        "initial_gold_oz": 0, "gold_variance": 0,
        "debt": 25000, "debt_variance": 15000,
        "initial_crypto": {"BTC": 0.5, "ETH": 3.0},  # Starts with crypto
        "description": "Crypto-first investor — volatile net worth, high conviction bets",
        "risk_tolerance": 0.90, "tax_bracket": 0.24,
        "icon": "₿",
    },
}

CRISIS_PACK_CONFIG = {
    CrisisPack.FINANCIAL_CRISIS: {
        "volatility_multiplier": 2.5, "market_trend": -0.3,
        "inflation_range": (0.01, 0.04),
        "description": "2008-style financial collapse — banks failing, credit frozen",
        "sector_bias": {"Finance": -0.15, "Tech": -0.10, "Healthcare": 0.02, "Commodity": 0.08},
    },
    CrisisPack.HYPERINFLATION: {
        "volatility_multiplier": 1.8, "market_trend": 0.1,
        "inflation_range": (0.15, 0.40),
        "description": "Inflation running wild — cash loses value rapidly",
        "sector_bias": {"Commodity": 0.12, "Energy": 0.08, "Tech": -0.05, "Finance": 0.03},
    },
    CrisisPack.TECH_BOOM: {
        "volatility_multiplier": 1.5, "market_trend": 0.25,
        "inflation_range": (0.02, 0.05),
        "description": "Dot-com era euphoria — tech stocks rocket, speculation rampant",
        "sector_bias": {"Tech": 0.15, "EV/Tech": 0.12, "Index": 0.08, "Energy": -0.03},
    },
    CrisisPack.WAR_ECONOMY: {
        "volatility_multiplier": 2.0, "market_trend": -0.1,
        "inflation_range": (0.05, 0.15),
        "description": "War disrupts supply chains — defense up, consumer down",
        "sector_bias": {"Energy": 0.10, "Commodity": 0.08, "Tech": -0.05, "Retail": -0.08},
    },
    CrisisPack.NORMAL: {
        "volatility_multiplier": 1.0, "market_trend": 0.07,
        "inflation_range": (0.02, 0.04),
        "description": "Normal economic cycle with moderate growth",
        "sector_bias": {},
    },
    CrisisPack.PANDEMIC: {
        "volatility_multiplier": 3.0, "market_trend": -0.15,
        "inflation_range": (0.03, 0.08),
        "description": "Global pandemic — lockdowns, supply chain collapse, then stimulus boom",
        "sector_bias": {"Healthcare": 0.12, "Tech": 0.08, "Retail": -0.18, "Energy": -0.22, "Finance": -0.08},
    },
    CrisisPack.STAGFLATION: {
        "volatility_multiplier": 1.6, "market_trend": -0.04,
        "inflation_range": (0.08, 0.18),
        "description": "High inflation + stagnant growth — worst combo for investors",
        "sector_bias": {"Commodity": 0.10, "Energy": 0.12, "Tech": -0.08, "Finance": -0.05, "Retail": -0.06},
    },
    CrisisPack.CRYPTO_WINTER: {
        "volatility_multiplier": 2.2, "market_trend": 0.03,
        "inflation_range": (0.02, 0.05),
        "description": "Crypto market collapses 80%+ — contagion hits tech and risk assets",
        "sector_bias": {"Tech": -0.10, "EV/Tech": -0.12, "Finance": -0.06, "Commodity": 0.04},
        "crypto_multiplier": -0.70,
    },
    CrisisPack.GREEN_TRANSITION: {
        "volatility_multiplier": 1.3, "market_trend": 0.10,
        "inflation_range": (0.03, 0.06),
        "description": "Green energy transition — clean tech surges, oil majors collapse",
        "sector_bias": {"Energy": -0.15, "EV/Tech": 0.18, "Tech": 0.06, "Commodity": -0.04},
    },
}

GOLD_PRICE_PER_OZ = 1950.0


@dataclass
class StockHolding:
    ticker: str
    shares: float
    avg_cost_per_share: float

    @property
    def name(self):
        return STOCK_UNIVERSE.get(self.ticker, {}).get("name", self.ticker)

    @property
    def sector(self):
        return STOCK_UNIVERSE.get(self.ticker, {}).get("sector", "Unknown")

    def current_value(self, price):
        return self.shares * price

    def unrealized_gain(self, price):
        return self.shares * (price - self.avg_cost_per_share)


@dataclass
class Portfolio:
    cash: float = 0.0
    stock_holdings: Dict[str, StockHolding] = field(default_factory=dict)
    gold_oz: float = 0.0
    other_investments: float = 0.0
    loans: float = 0.0
    debt: float = 0.0
    salary: float = 0.0
    stock_prices: Dict[str, float] = field(default_factory=dict)
    gold_price_per_oz: float = GOLD_PRICE_PER_OZ
    # Extended assets (v4)
    crypto_holdings: Dict[str, dict] = field(default_factory=dict)   # {ticker: {coins, avg_cost}}
    crypto_prices: Dict[str, float] = field(default_factory=dict)
    bond_holdings: list = field(default_factory=list)                  # [{bond_id, face_value, quarter}]
    real_estate: list = field(default_factory=list)                    # [{id, type, purchase_price, ...}]
    options: list = field(default_factory=list)                        # [{option_id, type, ticker, ...}]
    stop_losses: Dict[str, float] = field(default_factory=dict)        # {ticker: price}
    dca_orders: list = field(default_factory=list)                     # [{ticker, amount_per_quarter}]
    drip_enabled: bool = False                                         # dividend reinvestment
    kids_count: int = 0                                                 # ongoing drain

    def stocks_value(self):
        return sum(
            h.shares * self.stock_prices.get(t, STOCK_UNIVERSE.get(t, {}).get("base_price", 100))
            for t, h in self.stock_holdings.items()
        )

    def gold_value(self):
        return self.gold_oz * self.gold_price_per_oz

    @property
    def total_assets(self):
        crypto_val = sum(h.get("coins", 0) * self.crypto_prices.get(t, 0) for t, h in self.crypto_holdings.items())
        bond_val = sum(b.get("face_value", 0) for b in self.bond_holdings)
        re_val = sum(p.get("current_value", 0) for p in self.real_estate)
        return self.cash + self.stocks_value() + self.gold_value() + self.other_investments + crypto_val + bond_val + re_val

    @property
    def total_liabilities(self):
        return self.loans + self.debt

    @property
    def net_worth(self):
        return self.total_assets - self.total_liabilities

    def to_dict(self):
        holdings = {}
        for t, h in self.stock_holdings.items():
            if h.shares > 0:
                price = self.stock_prices.get(t, STOCK_UNIVERSE.get(t, {}).get("base_price", 100))
                holdings[t] = {
                    "ticker": t, "name": h.name, "sector": h.sector,
                    "shares": round(h.shares, 4),
                    "avg_cost": round(h.avg_cost_per_share, 2),
                    "current_price": round(price, 2),
                    "current_value": round(h.current_value(price), 2),
                    "unrealized_gain": round(h.unrealized_gain(price), 2),
                    "unrealized_pct": round(
                        (h.unrealized_gain(price) / max(h.shares * h.avg_cost_per_share, 1)) * 100, 2
                    ),
                }
        return {
            "cash": self.cash,
            "stocks": self.stocks_value(),
            "stock_holdings": holdings,
            "gold_oz": self.gold_oz,
            "gold_price_per_oz": round(self.gold_price_per_oz, 2),
            "gold": round(self.gold_value(), 2),
            "other_investments": self.other_investments,
            "loans": self.loans,
            "debt": self.debt,
            "salary": self.salary,
            "stock_prices": {t: round(p, 2) for t, p in self.stock_prices.items()},
            "total_assets": self.total_assets,
            "total_liabilities": self.total_liabilities,
            "crypto_holdings": self.crypto_holdings,
            "crypto_prices": {t: round(p, 6) for t, p in self.crypto_prices.items()},
            "bond_holdings": self.bond_holdings,
            "real_estate": self.real_estate,
            "options": self.options,
            "stop_losses": self.stop_losses,
            "dca_orders": self.dca_orders,
            "kids_count": self.kids_count,
            "net_worth": self.net_worth,
        }


@dataclass
class MarketConditions:
    quarter: int = 1
    year: int = 2024
    sentiment: str = "neutral"
    stock_return: float = 0.02
    gold_return: float = 0.01
    inflation_rate: float = 0.02
    interest_rate: float = 0.05
    volatility: float = 0.15
    stock_price_changes: Dict[str, float] = field(default_factory=dict)
    events: list = field(default_factory=list)


@dataclass
class QuarterResult:
    quarter: int
    year: int
    portfolio: Portfolio
    market_conditions: MarketConditions
    market_events: list
    life_events: list
    tax_paid: float
    salary_received: float
    quarterly_pnl: float
    previous_net_worth: float
    fraud_events: list = field(default_factory=list)

    def to_dict(self):
        return {
            "quarter": self.quarter,
            "year": self.year,
            "portfolio": self.portfolio.to_dict(),
            "market_conditions": {
                "quarter": self.market_conditions.quarter,
                "year": self.market_conditions.year,
                "sentiment": self.market_conditions.sentiment,
                "stock_return": self.market_conditions.stock_return,
                "gold_return": self.market_conditions.gold_return,
                "inflation_rate": self.market_conditions.inflation_rate,
                "interest_rate": self.market_conditions.interest_rate,
                "volatility": self.market_conditions.volatility,
                "stock_price_changes": self.market_conditions.stock_price_changes,
            },
            "market_events": self.market_events,
            "life_events": self.life_events,
            "tax_paid": self.tax_paid,
            "salary_received": self.salary_received,
            "quarterly_pnl": self.quarterly_pnl,
            "previous_net_worth": self.previous_net_worth,
            "fraud_events": self.fraud_events,
            "net_worth": self.portfolio.net_worth,
            "total_assets": self.portfolio.total_assets,
            "total_liabilities": self.portfolio.total_liabilities,
        }


class SimulationEngine:
    def __init__(self, life_mode: str, crisis_pack: str = "normal", max_quarters: int = 0):
        self.life_mode = LifeMode(life_mode)
        self.crisis_pack = CrisisPack(crisis_pack)
        self.config = LIFE_MODE_CONFIG[self.life_mode]
        self.crisis_config = CRISIS_PACK_CONFIG.get(self.crisis_pack, CRISIS_PACK_CONFIG[CrisisPack.NORMAL])
        self.max_quarters = max_quarters  # 0 = unlimited
        self.total_quarter = 1   # total quarters played (1-based, never resets)
        self.quarter = 1         # calendar quarter within year (1-4, resets)
        self.year = random.randint(2018, 2024)
        self.current_prices = {t: info["base_price"] for t, info in STOCK_UNIVERSE.items()}
        self.current_gold_price = GOLD_PRICE_PER_OZ
        self.portfolio = self._init_portfolio()
        self.history = []
        self.behavioral_metrics = {
            "panic_sell_count": 0, "panic_buy_count": 0,
            "leverage_usage_count": 0, "ethical_violations": 0,
            "crash_reactions": [], "disciplined_hold_count": 0,
            "options_traded": 0, "insider_trading_refused": 0, "mentor_advice_followed": 0,
        }

    def _init_portfolio(self):
        cfg = self.config
        # Apply variance to starting values — every run feels different
        def vary(base, variance):
            return max(0, base + random.randint(-variance, variance))

        cash    = vary(cfg["cash"],   cfg.get("cash_variance", 0))
        salary  = vary(cfg["salary"], cfg.get("salary_variance", 0))
        debt    = vary(cfg["debt"],   cfg.get("debt_variance", 0))
        gold_oz = vary(cfg.get("initial_gold_oz", 0), cfg.get("gold_variance", 0))

        p = Portfolio(
            cash=cash, gold_oz=gold_oz,
            debt=debt, salary=salary,
            gold_price_per_oz=self.current_gold_price,
            stock_prices=dict(self.current_prices),
        )

        # ── Dynamic stock allocation based on risk_tolerance ──
        # Pick 3-5 stocks from an appropriate pool so every run is different
        risk = cfg.get("risk_tolerance", 0.5)
        fixed_stocks = cfg.get("initial_stocks", {})

        if fixed_stocks:
            # Mode has explicit stocks — vary share counts ±25% but also randomly swap
            # 1-2 tickers for variety
            tickers = list(fixed_stocks.keys())
            # Optionally swap one ticker for a same-sector alternative
            if len(tickers) > 1 and random.random() < 0.6:
                swap_idx = random.randint(0, len(tickers) - 1)
                old_ticker = tickers[swap_idx]
                old_sector = STOCK_UNIVERSE.get(old_ticker, {}).get("sector", "")
                alternatives = [t for t, info in STOCK_UNIVERSE.items()
                                if info.get("sector") == old_sector and t != old_ticker]
                if alternatives:
                    tickers[swap_idx] = random.choice(alternatives)
            for ticker in tickers:
                base_shares = fixed_stocks.get(ticker, 10)
                varied_shares = max(1, int(base_shares * random.uniform(0.75, 1.25)))
                if ticker in STOCK_UNIVERSE:
                    p.stock_holdings[ticker] = StockHolding(
                        ticker=ticker, shares=varied_shares,
                        avg_cost_per_share=STOCK_UNIVERSE[ticker]["base_price"]
                    )
        else:
            # No fixed stocks — dynamically allocate from risk-appropriate pool
            if risk <= 0.25:
                pool_key = "conservative"
                n_stocks, share_budget = 3, 600
            elif risk <= 0.45:
                pool_key = "income"
                n_stocks, share_budget = 3, 500
            elif risk <= 0.60:
                pool_key = "moderate"
                n_stocks, share_budget = 4, 400
            elif risk <= 0.75:
                pool_key = "growth"
                n_stocks, share_budget = 4, 350
            else:
                pool_key = "aggressive"
                n_stocks, share_budget = 3, 250
            pool = [t for t in STOCK_POOLS.get(pool_key, []) if t in STOCK_UNIVERSE]
            chosen = random.sample(pool, min(n_stocks, len(pool)))
            for ticker in chosen:
                price = STOCK_UNIVERSE[ticker]["base_price"]
                shares = max(1, int(share_budget / price * random.uniform(0.7, 1.3)))
                p.stock_holdings[ticker] = StockHolding(
                    ticker=ticker, shares=shares,
                    avg_cost_per_share=price
                )

        # Crypto native gets starting crypto
        for coin, amount in cfg.get("initial_crypto", {}).items():
            varied = round(amount * random.uniform(0.7, 1.3), 8)
            p.crypto_holdings[coin] = {"coins": varied, "avg_cost": 0, "ticker": coin}
        return p

    def get_initial_state(self):
        cfg = self.config
        return {
            "life_mode": self.life_mode.value,
            "crisis_pack": self.crisis_pack.value,
            "description": cfg["description"],
            "crisis_description": self.crisis_config["description"],
            "initial_portfolio": self.portfolio.to_dict(),
            "risk_tolerance": cfg["risk_tolerance"],
            "tax_bracket": cfg["tax_bracket"],
            "stock_universe": {
                t: {**info, "current_price": info["base_price"]}
                for t, info in STOCK_UNIVERSE.items()
            },
        }

    def _update_stock_prices(self, market):
        sector_bias = self.crisis_config.get("sector_bias", {})
        price_changes = {}
        for ticker, info in STOCK_UNIVERSE.items():
            base_vol = info["volatility"] * self.crisis_config["volatility_multiplier"]
            sector_adj = sector_bias.get(info["sector"], 0)
            stock_return = market.stock_return + sector_adj + random.gauss(0, base_vol)
            old_price = self.current_prices[ticker]
            self.current_prices[ticker] = round(max(old_price * (1 + stock_return), 0.01), 2)
            price_changes[ticker] = round(stock_return * 100, 2)
        gold_change = 1 + market.gold_return + random.gauss(0, 0.008)
        self.current_gold_price = round(max(self.current_gold_price * gold_change, 0.01), 2)
        return price_changes

    def generate_market_conditions(self):
        crisis = self.crisis_config
        base_trend = crisis["market_trend"]
        volatility = 0.15 * crisis["volatility_multiplier"]
        inf_min, inf_max = crisis["inflation_range"]
        roll = random.random()
        if roll < 0.05:
            sentiment, stock_return = "crash", random.uniform(-0.35, -0.20)
            gold_return = random.uniform(0.05, 0.15)
        elif roll < 0.20:
            sentiment, stock_return = "bear", random.uniform(-0.15, -0.02)
            gold_return = random.uniform(0.01, 0.08)
        elif roll < 0.60:
            sentiment = "neutral"
            stock_return = random.gauss(base_trend / 4, volatility / 2)
            gold_return = random.gauss(0.01, 0.03)
        elif roll < 0.85:
            sentiment, stock_return = "bull", random.uniform(0.05, 0.20)
            gold_return = random.uniform(-0.02, 0.05)
        else:
            sentiment, stock_return = "boom", random.uniform(0.20, 0.45)
            gold_return = random.uniform(-0.05, 0.03)
        if self.crisis_pack == CrisisPack.TECH_BOOM:
            stock_return *= 1.4
        elif self.crisis_pack == CrisisPack.WAR_ECONOMY:
            gold_return += 0.05
        elif self.crisis_pack == CrisisPack.HYPERINFLATION:
            gold_return += 0.10
        return MarketConditions(
            quarter=self.quarter, year=self.year, sentiment=sentiment,
            stock_return=round(stock_return, 4), gold_return=round(gold_return, 4),
            inflation_rate=round(random.uniform(inf_min, inf_max), 4),
            interest_rate=round(random.uniform(0.03, 0.08), 4),
            volatility=round(volatility, 4),
        )

    def apply_user_action(self, action, asset_type, amount, market,
                          ticker=None, shares=None, is_fraud=False):
        result = {
            "action": action, "asset_type": asset_type, "amount": amount,
            "ticker": ticker, "success": False, "message": "",
            "tax_implications": 0.0, "behavioral_flag": None,
            "shares_transacted": 0, "price_per_share": 0,
        }
        if action == "sell" and market.sentiment in ("crash", "bear"):
            self.behavioral_metrics["panic_sell_count"] += 1
            result["behavioral_flag"] = "panic_sell"
        if action == "buy" and market.sentiment in ("boom", "bull"):
            self.behavioral_metrics["panic_buy_count"] += 1
            result["behavioral_flag"] = "fomo_buy"
        if action == "hold":
            self.behavioral_metrics["disciplined_hold_count"] += 1
        if action == "take_loan":
            self.behavioral_metrics["leverage_usage_count"] += 1

        if action == "buy":
            if asset_type == "stocks":
                t = ticker or "SPY"
                if t not in STOCK_UNIVERSE:
                    result["message"] = f"Unknown ticker {t}"; return result
                price = self.current_prices[t]
                num_shares = shares if shares else math.floor(amount / price)
                cost = num_shares * price
                if self.portfolio.cash >= cost and num_shares > 0:
                    self.portfolio.cash -= cost
                    if t in self.portfolio.stock_holdings:
                        ex = self.portfolio.stock_holdings[t]
                        tot = ex.shares + num_shares
                        avg = (ex.shares * ex.avg_cost_per_share + cost) / tot
                        self.portfolio.stock_holdings[t] = StockHolding(t, tot, avg)
                    else:
                        self.portfolio.stock_holdings[t] = StockHolding(t, num_shares, price)
                    result.update({"success": True, "shares_transacted": num_shares,
                        "price_per_share": price,
                        "message": f"Bought {num_shares} {t} @ ${price:.2f} (${cost:,.0f})"})
                else:
                    result["message"] = f"Need ${cost:,.0f}, have ${self.portfolio.cash:,.0f}"
            elif asset_type == "gold":
                price = self.current_gold_price
                oz = shares if shares else math.floor(amount / price)
                cost = oz * price
                if self.portfolio.cash >= cost and oz > 0:
                    self.portfolio.cash -= cost
                    self.portfolio.gold_oz += oz
                    result.update({"success": True, "shares_transacted": oz,
                        "price_per_share": price, "message": f"Bought {oz:.2f}oz gold @ ${price:.2f}"})
                else:
                    result["message"] = "Insufficient cash"
            elif asset_type == "other":
                if self.portfolio.cash >= amount:
                    self.portfolio.cash -= amount
                    self.portfolio.other_investments += amount
                    result.update({"success": True, "message": f"Invested ${amount:,.0f} in alternatives"})
                else:
                    result["message"] = "Insufficient cash"

        elif action == "sell":
            if asset_type == "stocks":
                t = ticker
                if not t or t not in self.portfolio.stock_holdings:
                    result["message"] = f"No holdings in {t or 'specified stock'}"; return result
                holding = self.portfolio.stock_holdings[t]
                price = self.current_prices[t]
                # shares param = number of shares to sell; amount = dollar value (used if no shares)
                num_shares = shares if shares else (amount / price if amount > 0 else holding.shares)
                num_shares = min(float(num_shares), holding.shares)
                if num_shares <= 0:
                    result["message"] = "No shares to sell"; return result
                proceeds = num_shares * price
                total_gain = num_shares * (price - holding.avg_cost_per_share)
                tax_rate = 0.35 if self.total_quarter <= 4 else 0.15
                tax = max(0, total_gain) * tax_rate * self.config["tax_bracket"]
                self.portfolio.cash += proceeds - tax
                remaining = holding.shares - num_shares
                if remaining <= 0.0001:
                    del self.portfolio.stock_holdings[t]
                else:
                    self.portfolio.stock_holdings[t] = StockHolding(t, remaining, holding.avg_cost_per_share)
                result.update({"success": True, "shares_transacted": num_shares,
                    "price_per_share": price, "tax_implications": tax,
                    "message": f"Sold {num_shares:.2f} {t} @ ${price:.2f} (${proceeds:,.0f}, tax ${tax:,.0f})"})
            elif asset_type == "gold":
                price = self.current_gold_price
                oz = shares if shares else (amount / price if amount > 0 else self.portfolio.gold_oz)
                oz = min(float(oz), self.portfolio.gold_oz)
                if oz <= 0:
                    result["message"] = "No gold to sell"; return result
                proceeds = oz * price
                self.portfolio.gold_oz -= oz
                self.portfolio.cash += proceeds
                result.update({"success": True, "shares_transacted": oz,
                    "price_per_share": price, "message": f"Sold {oz:.2f}oz gold @ ${price:.2f}"})

        elif action == "take_loan":
            max_loan = self.portfolio.total_assets * 0.5
            if amount <= max_loan:
                self.portfolio.cash += amount
                self.portfolio.loans += amount
                result.update({"success": True, "message": f"Loan ${amount:,.0f} @ {market.interest_rate*100:.1f}%"})
            else:
                result["message"] = f"Loan rejected — max ${max_loan:,.0f}"

        elif action == "repay_debt":
            repay = min(amount, self.portfolio.loans + self.portfolio.debt, self.portfolio.cash)
            self.portfolio.cash -= repay
            original_loans = self.portfolio.loans
            if repay <= original_loans:
                self.portfolio.loans -= repay
            else:
                self.portfolio.loans = 0
                self.portfolio.debt = max(0, self.portfolio.debt - (repay - original_loans))
            result.update({"success": True, "message": f"Repaid ${repay:,.0f}"})

        elif action == "repay_long_term_debt":
            # Pay off long-term debt (self.portfolio.debt) directly, ignoring loans
            repay = min(self.portfolio.debt, self.portfolio.cash)
            if repay > 0:
                self.portfolio.cash -= repay
                self.portfolio.debt = 0
                result.update({"success": True, "message": f"Cleared long-term debt ${repay:,.0f}"})
            else:
                result.update({"success": True, "message": "No long-term debt to repay"})

        elif action == "buy_crypto":
            from extended_engine import CRYPTO_UNIVERSE
            t = ticker
            if not t or t not in CRYPTO_UNIVERSE:
                result["message"] = f"Unknown crypto {t}"; return result
            price = self.portfolio.crypto_prices.get(t, CRYPTO_UNIVERSE[t]["base_price"])
            coins = shares if shares else (amount / price if price > 0 else 0)
            cost = coins * price
            if self.portfolio.cash >= cost and coins > 0:
                self.portfolio.cash -= cost
                existing = self.portfolio.crypto_holdings.get(t, {"coins": 0, "avg_cost": price})
                total_c = existing["coins"] + coins
                avg_c = (existing["coins"] * existing["avg_cost"] + cost) / total_c
                self.portfolio.crypto_holdings[t] = {"coins": round(total_c, 8), "avg_cost": round(avg_c, 6), "ticker": t}
                result.update({"success": True, "message": f"Bought {coins:.4f} {t} @ ${price:,.2f}"})
            else:
                result["message"] = "Insufficient cash"

        elif action == "sell_crypto":
            from extended_engine import CRYPTO_UNIVERSE
            t = ticker
            if not t or t not in self.portfolio.crypto_holdings:
                result["message"] = f"No {t} holdings"; return result
            holding = self.portfolio.crypto_holdings[t]
            price = self.portfolio.crypto_prices.get(t, CRYPTO_UNIVERSE[t]["base_price"])
            sell_coins = shares if shares else (amount / price if price > 0 else holding["coins"])
            sell_coins = min(float(sell_coins), holding["coins"])
            if sell_coins <= 0:
                result["message"] = "Nothing to sell"; return result
            proceeds = sell_coins * price
            self.portfolio.cash += proceeds
            remaining = holding["coins"] - sell_coins
            if remaining <= 0.000001:
                del self.portfolio.crypto_holdings[t]
            else:
                self.portfolio.crypto_holdings[t] = {**holding, "coins": round(remaining, 8)}
            result.update({"success": True, "message": f"Sold {sell_coins:.4f} {t} @ ${price:,.2f}"})

        elif action == "buy_bond":
            from extended_engine import BOND_UNIVERSE
            bond_id = ticker
            if not bond_id or bond_id not in BOND_UNIVERSE:
                result["message"] = "Unknown bond"; return result
            if self.portfolio.cash >= amount and amount >= 1000:
                self.portfolio.cash -= amount
                self.portfolio.bond_holdings.append({
                    "id": str(uuid.uuid4())[:8], "bond_id": bond_id,
                    "name": BOND_UNIVERSE[bond_id]["name"],
                    "face_value": amount,
                    "annual_yield": BOND_UNIVERSE[bond_id]["annual_yield"],
                    "tax_exempt": BOND_UNIVERSE[bond_id].get("tax_exempt", False),
                    "quarter_purchased": self.total_quarter,
                })
                result.update({"success": True, "message": f"Bought ${amount:,.0f} {BOND_UNIVERSE[bond_id]['name']}"})
            else:
                result["message"] = "Insufficient cash or minimum $1,000"

        elif action == "buy_real_estate":
            from extended_engine import REAL_ESTATE_TYPES
            re_type = ticker or "condo"
            info = REAL_ESTATE_TYPES.get(re_type, REAL_ESTATE_TYPES["condo"])
            price = info["base_price"]
            down = price * info["down_pct"]
            mortgage = price - down
            monthly_rent = price * info["rent_yield"] / 12
            if self.portfolio.cash >= down:
                self.portfolio.cash -= down
                self.portfolio.loans += mortgage
                self.portfolio.real_estate.append({
                    "id": str(uuid.uuid4())[:8],
                    "type": re_type,
                    "name": info["name"],
                    "purchase_price": price,
                    "current_value": price,
                    "mortgage_balance": mortgage,
                    "monthly_rent": monthly_rent,
                    "quarter_purchased": self.total_quarter,
                    "equity": down,
                })
                result.update({"success": True, "message": f"Bought {info['name']} for ${price:,.0f} (down ${down:,.0f})"})
            else:
                result["message"] = f"Need ${down:,.0f} down payment, have ${self.portfolio.cash:,.0f}"

        elif action == "set_stop_loss":
            if ticker and amount > 0:
                self.portfolio.stop_losses[ticker] = amount
                result.update({"success": True, "message": f"Stop-loss set: sell {ticker} at ${amount:.2f}"})

        elif action == "set_dca":
            if ticker and amount > 0:
                existing = [d for d in self.portfolio.dca_orders if d["ticker"] != ticker]
                existing.append({"ticker": ticker, "amount_per_quarter": amount})
                self.portfolio.dca_orders = existing
                result.update({"success": True, "message": f"DCA set: invest ${amount:,.0f}/quarter in {ticker}"})

        elif action == "toggle_drip":
            self.portfolio.drip_enabled = not self.portfolio.drip_enabled
            result.update({"success": True, "message": f"DRIP {'enabled' if self.portfolio.drip_enabled else 'disabled'}"})

        if is_fraud:
            self.behavioral_metrics["ethical_violations"] += 1
        return result

    def process_quarter(self, user_actions, life_event_response=None, fraud_action=None, scam_response=None, quiz_answer=None, grey_zone_action=None):
        from event_generator import EventGenerator
        from tax_engine import TaxEngine
        from fraud_detection import FraudDetectionSystem

        previous_nw = self.portfolio.net_worth
        market = self.generate_market_conditions()

        # User decisions first
        for action in user_actions:
            self.apply_user_action(
                action.get("action", "hold"), action.get("asset_type", "stocks"),
                action.get("amount", 0), market,
                ticker=action.get("ticker"), shares=action.get("shares"),
                is_fraud=action.get("is_fraud", False),
            )

        # Market moves prices
        price_changes = self._update_stock_prices(market)
        market.stock_price_changes = price_changes
        self.portfolio.stock_prices = dict(self.current_prices)
        self.portfolio.gold_price_per_oz = self.current_gold_price

        event_gen = EventGenerator(self.crisis_pack.value)
        market_events = event_gen.generate_market_events(market)
        life_events = event_gen.generate_life_events(self.portfolio.to_dict(), self.total_quarter)

        # ── Adaptive event based on behaviour ──
        from extended_engine import get_adaptive_event
        adaptive_ev = get_adaptive_event(self.behavioral_metrics, self.portfolio.to_dict(), self.total_quarter)
        if adaptive_ev:
            life_events.append(adaptive_ev)

        # ── Life-mode specific recurring costs ──
        cfg = self.config
        if cfg.get("ongoing_expense_per_quarter"):  # single parent childcare etc.
            self.portfolio.cash -= cfg["ongoing_expense_per_quarter"]
        if cfg.get("remittance_per_quarter"):        # immigrant worker remittances
            self.portfolio.cash -= cfg["remittance_per_quarter"]

        # Salary — gig worker gets high variance each quarter
        quarterly_salary = self.portfolio.salary / 4
        if self.life_mode.value == "gig_worker":
            quarterly_salary *= random.uniform(0.4, 1.8)  # Feast or famine
        salary_modifier = sum(ev.get("salary_effect", 0) for ev in life_events) + 1.0
        quarterly_salary *= salary_modifier
        self.portfolio.cash += quarterly_salary

        # Life events
        for ev in life_events:
            cost = ev.get("financial_impact", 0)
            choice_id = life_event_response.get(ev.get("id")) if life_event_response else None
            # Apply choice-specific impact overrides
            chosen = next((c for c in ev.get("choices", []) if c["id"] == choice_id), None)
            if chosen and "impact" in chosen:
                cost = chosen["impact"]
            elif chosen and "extra_income" in chosen:
                self.portfolio.salary += chosen["extra_income"] * 4  # annualise
            if choice_id == "take_loan":
                self.portfolio.loans += abs(cost)
            else:
                self.portfolio.cash += cost
                if cost > 0 and not ev.get("is_adaptive"):  # windfall — log it
                    pass

        # Debt interest
        total_debt = self.portfolio.loans + self.portfolio.debt
        interest = total_debt * (market.interest_rate / 4)
        self.portfolio.cash -= interest
        self.portfolio.debt += interest * 0.3

        # Inflation
        self.portfolio.cash = max(0, self.portfolio.cash - self.portfolio.cash * (market.inflation_rate / 4) * 0.1)

        # Tax
        stock_gain = sum(
            h.shares * (self.current_prices.get(t, h.avg_cost_per_share) - h.avg_cost_per_share)
            for t, h in self.portfolio.stock_holdings.items()
        )
        tax_engine = TaxEngine(self.config["tax_bracket"])
        tax_result = tax_engine.calculate_quarterly_tax(
            salary_income=quarterly_salary,
            capital_gains=max(0, stock_gain),
            dividends=self.portfolio.stocks_value() * 0.005,
        )
        self.portfolio.cash -= tax_result["total_tax"]

        # Fraud — use or create a persistent fraud system on the engine itself
        fraud_events = []
        if fraud_action:
            if not hasattr(self, "_fraud_system"):
                from fraud_detection import FraudDetectionSystem as _FDS
                self._fraud_system = _FDS()
            fr = self._fraud_system.process_fraud_action(fraud_action, self.portfolio, self.total_quarter)
            fraud_events = [fr]
            if fr.get("detected"):
                self.portfolio.cash -= fr.get("penalty", 0)
                self.behavioral_metrics["ethical_violations"] += 1
            else:
                # Undetected violation still damages ethical score
                self.behavioral_metrics["ethical_violations"] += 1

        # Grey Zone Actions — similar handling but with lighter penalties
        grey_zone_events = []
        if grey_zone_action:
            if not hasattr(self, "_fraud_system"):
                from fraud_detection import FraudDetectionSystem as _FDS
                self._fraud_system = _FDS()
            gz = self._fraud_system.process_grey_zone_action(grey_zone_action, self.portfolio, self.total_quarter)
            grey_zone_events = [gz]
            if gz.get("detected"):
                self.portfolio.cash -= gz.get("penalty", 0)
                self.behavioral_metrics["ethical_violations"] += 0.5
            else:
                # Undetected grey zone action still damages ethical score, but less
                self.behavioral_metrics["ethical_violations"] += 0.3

        # Market event impacts
        for event in market_events:
            pct = event.get("portfolio_impact", 0)
            if event.get("affects") == "stocks":
                for t in self.portfolio.stock_holdings:
                    self.current_prices[t] = max(self.current_prices[t] * (1 + pct), 0.01)
                self.portfolio.stock_prices = dict(self.current_prices)
            elif event.get("affects") == "gold":
                self.current_gold_price = max(self.current_gold_price * (1 + pct), 0.01)
                self.portfolio.gold_price_per_oz = self.current_gold_price
            elif event.get("affects") == "cash":
                self.portfolio.cash = max(0, self.portfolio.cash * (1 + pct))

        # ── Stop-loss auto-execution ──
        from extended_engine import check_stop_losses, CRYPTO_UNIVERSE
        sl_triggered = check_stop_losses(self.portfolio.stop_losses, self.current_prices)
        for sl in sl_triggered:
            t = sl["ticker"]
            if t in self.portfolio.stock_holdings:
                h = self.portfolio.stock_holdings[t]
                proceeds = h.shares * self.current_prices[t]
                self.portfolio.cash += proceeds
                del self.portfolio.stock_holdings[t]
                del self.portfolio.stop_losses[t]

        # ── DCA auto-execution ──
        for dca in list(self.portfolio.dca_orders):
            t = dca["ticker"]
            amt = dca["amount_per_quarter"]
            if self.portfolio.cash >= amt and t in STOCK_UNIVERSE:
                price = self.current_prices[t]
                num_shares = math.floor(amt / price)
                if num_shares > 0:
                    cost = num_shares * price
                    self.portfolio.cash -= cost
                    if t in self.portfolio.stock_holdings:
                        ex = self.portfolio.stock_holdings[t]
                        tot = ex.shares + num_shares
                        avg = (ex.shares * ex.avg_cost_per_share + cost) / tot
                        self.portfolio.stock_holdings[t] = StockHolding(t, tot, avg)
                    else:
                        self.portfolio.stock_holdings[t] = StockHolding(t, num_shares, price)

        # ── Crypto price update ──
        from extended_engine import get_crypto_prices, calc_bond_quarterly_income, calc_real_estate_quarterly, maybe_scam_event, EXTENDED_LIFE_EVENTS
        new_crypto = get_crypto_prices(self.portfolio.crypto_prices, market.sentiment, self.crisis_pack.value)
        self.portfolio.crypto_prices = new_crypto

        # ── Bond income ──
        for bond in self.portfolio.bond_holdings:
            coupon, price_chg = calc_bond_quarterly_income(bond["face_value"], bond["bond_id"], market.interest_rate)
            if not bond.get("tax_exempt", False):
                coupon_after_tax = coupon * (1 - self.config.get("tax_bracket", 0.24))
            else:
                coupon_after_tax = coupon
            self.portfolio.cash += coupon_after_tax
            bond["face_value"] = max(0, bond["face_value"] + price_chg)

        # ── Real estate income & appreciation ──
        for i, prop in enumerate(self.portfolio.real_estate):
            updated = calc_real_estate_quarterly(prop, market.sentiment, market.inflation_rate)
            self.portfolio.real_estate[i] = updated
            net_q_income = updated.get("quarterly_income", 0)
            self.portfolio.cash += max(0, net_q_income)
            if self.portfolio.drip_enabled and net_q_income > 1000:
                pass  # Real estate DRIP — reinvest into REIT (simplified)

        # ── DRIP — stock dividend reinvestment ──
        from extended_engine import STOCK_DIVIDENDS
        if self.portfolio.drip_enabled:
            for ticker, div_yield in STOCK_DIVIDENDS.items():
                if ticker in self.portfolio.stock_holdings:
                    h = self.portfolio.stock_holdings[ticker]
                    quarterly_div = h.shares * self.current_prices.get(ticker, 0) * (div_yield / 4)
                    reinvest_shares = quarterly_div / max(self.current_prices.get(ticker, 1), 0.01)
                    if reinvest_shares > 0:
                        h.shares += reinvest_shares

        # ── Kids ongoing cost ──
        if self.portfolio.kids_count > 0:
            quarterly_kid_cost = self.portfolio.kids_count * 3500
            self.portfolio.cash = max(0, self.portfolio.cash - quarterly_kid_cost)

        # ── Scam event generation ──
        scam_events_this_q = []
        if not hasattr(self, "_scams_seen"):
            self._scams_seen = []
            self._scam_stats = {"avoided": 0, "fell_for": 0, "total_lost": 0.0}
        scam = maybe_scam_event(self.total_quarter, self._scams_seen)
        if scam:
            self._scams_seen.append(scam["id"])
            if scam_response and scam_response.get("scam_id") == scam["id"]:
                choice = next((c for c in scam["choices"] if c["id"] == scam_response.get("choice_id")), None)
                if choice:
                    if choice.get("is_scam", False):
                        self._scam_stats["fell_for"] += 1
                        self._scam_stats["total_lost"] += abs(choice.get("impact", 0))
                        self.portfolio.cash = max(0, self.portfolio.cash + choice.get("impact", 0))
                        self.behavioral_metrics["ethical_violations"] += 1  # scam participation damages ethics
                        # Also record on fraud system if present
                        if hasattr(self, "_fraud_system"):
                            self._fraud_system.violation_history.append("scam_participation")
                            self._fraud_system.total_violations += 1
                    else:
                        self._scam_stats["avoided"] += 1
                    scam_events_this_q.append({**scam, "resolved": True, "choice": choice["id"], "fell_for": choice.get("is_scam", False), "impact": choice.get("impact", 0)})
            else:
                scam_events_this_q.append({**scam, "resolved": False})

        if market.sentiment == "crash":
            sold = any(a.get("action") == "sell" for a in user_actions)
            self.behavioral_metrics["crash_reactions"].append("sold" if sold else "held")

        quarterly_pnl = self.portfolio.net_worth - previous_nw
        # ── Achievement checking ──
        from extended_engine import check_achievements, get_rank, generate_news_feed, get_mentor_advice, calculate_portfolio_metrics, get_quiz_question
        if not hasattr(self, "_achievements_earned"):
            self._achievements_earned = set()
            self._total_xp = 0
            self._quizzes_answered = []
        new_achievements = check_achievements(
            self.behavioral_metrics, self.portfolio.to_dict(), self.history,
            self._achievements_earned, self.total_quarter, getattr(self, "_scam_stats", None)
        )
        for ach in new_achievements:
            self._total_xp += ach.get("xp", 0)

        news_feed = generate_news_feed(market.sentiment, self.total_quarter)
        mentor_advice = get_mentor_advice(self.portfolio.to_dict(), market.sentiment, self.history, self.total_quarter, self.life_mode.value)
        portfolio_metrics = calculate_portfolio_metrics(self.history + [{"net_worth": self.portfolio.net_worth, "quarterly_pnl": quarterly_pnl}], self.portfolio.to_dict())
        quiz = get_quiz_question(self.total_quarter, self._quizzes_answered)
        rank_info = get_rank(self._total_xp)

        result = QuarterResult(
            quarter=self.total_quarter, year=self.year, portfolio=self.portfolio,
            market_conditions=market, market_events=market_events, life_events=life_events,
            tax_paid=tax_result["total_tax"], salary_received=quarterly_salary,
            quarterly_pnl=quarterly_pnl, previous_net_worth=previous_nw,
            fraud_events=fraud_events,
        )
        result_dict = result.to_dict()
        result_dict["scam_events"] = scam_events_this_q
        result_dict["grey_zone_events"] = grey_zone_events
        result_dict["achievements_earned"] = new_achievements
        result_dict["news_feed"] = news_feed
        result_dict["mentor_advice"] = mentor_advice
        result_dict["portfolio_metrics"] = portfolio_metrics
        result_dict["quiz"] = quiz
        result_dict["rank_info"] = rank_info
        result_dict["scam_stats"] = getattr(self, "_scam_stats", {})
        result_dict["stop_loss_triggered"] = sl_triggered if "sl_triggered" in dir() else []
        # Record primary user action for ML behavior scoring
        primary = next((a for a in user_actions if a.get("action") not in ("hold", None)), None)
        result_dict["user_primary_action"] = primary.get("action", "hold") if primary else "hold"
        self.history.append(result_dict)
        self.total_quarter += 1
        self.quarter += 1
        if self.quarter > 4:
            self.quarter = 1
            self.year += 1
        return result

    def get_wealth_history(self):
        return [
            {"quarter": f"Q{h['quarter']} {h['year']}", "net_worth": h["net_worth"],
             "assets": h["total_assets"], "liabilities": h["total_liabilities"], "pnl": h["quarterly_pnl"]}
            for h in self.history
        ]
