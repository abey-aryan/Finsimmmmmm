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
    CORPORATE_EMPLOYEE = "corporate_employee"
    STARTUP_FOUNDER = "startup_founder"
    AGGRESSIVE_TRADER = "aggressive_trader"
    CONSERVATIVE_INVESTOR = "conservative_investor"
    DEBT_HEAVY = "debt_heavy"


class CrisisPack(str, Enum):
    FINANCIAL_CRISIS = "financial_crisis"
    HYPERINFLATION = "hyperinflation"
    TECH_BOOM = "tech_boom"
    WAR_ECONOMY = "war_economy"
    NORMAL = "normal"


STOCK_UNIVERSE = {
    "AAPL":  {"name": "Apple Inc.",          "sector": "Tech",       "base_price": 178.0,  "volatility": 0.022},
    "MSFT":  {"name": "Microsoft Corp.",     "sector": "Tech",       "base_price": 415.0,  "volatility": 0.019},
    "GOOGL": {"name": "Alphabet Inc.",       "sector": "Tech",       "base_price": 140.0,  "volatility": 0.024},
    "AMZN":  {"name": "Amazon.com Inc.",     "sector": "Retail",     "base_price": 178.0,  "volatility": 0.026},
    "TSLA":  {"name": "Tesla Inc.",          "sector": "EV/Tech",    "base_price": 250.0,  "volatility": 0.052},
    "JPM":   {"name": "JPMorgan Chase",      "sector": "Finance",    "base_price": 198.0,  "volatility": 0.018},
    "JNJ":   {"name": "Johnson & Johnson",   "sector": "Healthcare", "base_price": 155.0,  "volatility": 0.013},
    "XOM":   {"name": "ExxonMobil Corp.",    "sector": "Energy",     "base_price": 112.0,  "volatility": 0.021},
    "GLD":   {"name": "SPDR Gold ETF",       "sector": "Commodity",  "base_price": 185.0,  "volatility": 0.011},
    "SPY":   {"name": "S&P 500 ETF",         "sector": "Index",      "base_price": 480.0,  "volatility": 0.014},
}

LIFE_MODE_CONFIG = {
    LifeMode.CORPORATE_EMPLOYEE: {
        "salary": 85000, "cash": 25000,
        "initial_stocks": {"MSFT": 20, "JNJ": 15, "SPY": 5},
        "initial_gold_oz": 25, "debt": 30000,
        "description": "Stable income, moderate savings, some student debt",
        "risk_tolerance": 0.5, "tax_bracket": 0.24,
    },
    LifeMode.STARTUP_FOUNDER: {
        "salary": 40000, "cash": 10000,
        "initial_stocks": {"AAPL": 30, "TSLA": 25, "GOOGL": 20},
        "initial_gold_oz": 10, "debt": 80000,
        "description": "Low salary, high equity, heavy startup debt",
        "risk_tolerance": 0.85, "tax_bracket": 0.22,
    },
    LifeMode.AGGRESSIVE_TRADER: {
        "salary": 60000, "cash": 5000,
        "initial_stocks": {"TSLA": 60, "AMZN": 40, "GOOGL": 30},
        "initial_gold_oz": 5, "debt": 40000,
        "description": "Most capital in volatile stocks, high leverage appetite",
        "risk_tolerance": 0.95, "tax_bracket": 0.28,
    },
    LifeMode.CONSERVATIVE_INVESTOR: {
        "salary": 70000, "cash": 50000,
        "initial_stocks": {"SPY": 20, "JNJ": 30, "JPM": 15},
        "initial_gold_oz": 150, "debt": 10000,
        "description": "Heavy cash and gold, minimal debt, low risk",
        "risk_tolerance": 0.2, "tax_bracket": 0.22,
    },
    LifeMode.DEBT_HEAVY: {
        "salary": 55000, "cash": 3000,
        "initial_stocks": {"XOM": 10, "JPM": 5},
        "initial_gold_oz": 5, "debt": 150000,
        "description": "Barely solvent — massive debt, minimal assets",
        "risk_tolerance": 0.6, "tax_bracket": 0.18,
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
    def __init__(self, life_mode: str, crisis_pack: str = "normal"):
        self.life_mode = LifeMode(life_mode)
        self.crisis_pack = CrisisPack(crisis_pack)
        self.config = LIFE_MODE_CONFIG[self.life_mode]
        self.crisis_config = CRISIS_PACK_CONFIG[self.crisis_pack]
        self.quarter = 1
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
        p = Portfolio(
            cash=cfg["cash"], gold_oz=cfg.get("initial_gold_oz", 0),
            debt=cfg["debt"], salary=cfg["salary"],
            gold_price_per_oz=self.current_gold_price,
            stock_prices=dict(self.current_prices),
        )
        for ticker, shares in cfg.get("initial_stocks", {}).items():
            p.stock_holdings[ticker] = StockHolding(
                ticker=ticker, shares=shares,
                avg_cost_per_share=STOCK_UNIVERSE[ticker]["base_price"]
            )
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
        from ml_loader import predict_market_regime

        crisis = self.crisis_config
        volatility = 0.15 * crisis["volatility_multiplier"]
        inf_min, inf_max = crisis["inflation_range"]

        # Calculate recent return trend from history (last 3 quarters)
        recent_quarters = self.history[-3:] if self.history else []
        if recent_quarters:
            recent_ret = sum(
                h.get("quarterly_pnl", 0) / max(abs(h.get("net_worth", 1)), 1)
                for h in recent_quarters
            ) / len(recent_quarters)
        else:
            recent_ret = 0.0

        # Ask the trained market model
        ml_pred = predict_market_regime(
            crisis_pack=self.crisis_pack.value,
            recent_return_pct=recent_ret * 100,
            current_volatility=volatility,
            quarter=self.quarter,
        )

        sentiment    = ml_pred["regime"]
        stock_return = ml_pred["predicted_stock_return"]
        gold_return  = ml_pred["predicted_gold_return"]
        volatility   = ml_pred.get("predicted_volatility", volatility)

        # Crisis pack overrides on top of ML output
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
                tax_rate = 0.35 if self.quarter <= 4 else 0.15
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
            if repay <= self.portfolio.loans:
                self.portfolio.loans -= repay
            else:
                self.portfolio.loans = 0
                self.portfolio.debt -= (repay - self.portfolio.loans)
            result.update({"success": True, "message": f"Repaid ${repay:,.0f}"})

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
                    "quarter_purchased": self.quarter,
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
                    "quarter_purchased": self.quarter,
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

    def process_quarter(self, user_actions, life_event_response=None, fraud_action=None, scam_response=None, quiz_answer=None):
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
        life_events = event_gen.generate_life_events(self.portfolio.to_dict(), self.quarter)

        # Salary
        quarterly_salary = self.portfolio.salary / 4
        salary_modifier = sum(ev.get("salary_effect", 0) for ev in life_events) + 1.0
        quarterly_salary *= salary_modifier
        self.portfolio.cash += quarterly_salary

        # Life events
        for ev in life_events:
            cost = ev.get("financial_impact", 0)
            if life_event_response and life_event_response.get(ev.get("id")) == "take_loan":
                self.portfolio.loans += abs(cost)
            else:
                self.portfolio.cash += cost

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

        # Fraud
        fraud_events = []
        if fraud_action:
            fd = FraudDetectionSystem()
            fr = fd.process_fraud_action(fraud_action, self.portfolio, self.quarter)
            fraud_events = [fr]
            if fr.get("detected"):
                self.portfolio.cash -= fr.get("penalty", 0)
                self.behavioral_metrics["ethical_violations"] += 1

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
        scam = maybe_scam_event(self.quarter, self._scams_seen)
        if scam:
            self._scams_seen.append(scam["id"])
            if scam_response and scam_response.get("scam_id") == scam["id"]:
                choice = next((c for c in scam["choices"] if c["id"] == scam_response.get("choice_id")), None)
                if choice:
                    if choice.get("is_scam", False):
                        self._scam_stats["fell_for"] += 1
                        self._scam_stats["total_lost"] += abs(choice.get("impact", 0))
                        self.portfolio.cash = max(0, self.portfolio.cash + choice.get("impact", 0))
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
            self._achievements_earned, self.quarter, getattr(self, "_scam_stats", None)
        )
        for ach in new_achievements:
            self._total_xp += ach.get("xp", 0)

        news_feed = generate_news_feed(market.sentiment, self.quarter)
        mentor_advice = get_mentor_advice(self.portfolio.to_dict(), market.sentiment, self.history, self.quarter)
        portfolio_metrics = calculate_portfolio_metrics(self.history + [{"net_worth": self.portfolio.net_worth, "quarterly_pnl": quarterly_pnl}], self.portfolio.to_dict())
        quiz = get_quiz_question(self.quarter, self._quizzes_answered)
        rank_info = get_rank(self._total_xp)

        result = QuarterResult(
            quarter=self.quarter, year=self.year, portfolio=self.portfolio,
            market_conditions=market, market_events=market_events, life_events=life_events,
            tax_paid=tax_result["total_tax"], salary_received=quarterly_salary,
            quarterly_pnl=quarterly_pnl, previous_net_worth=previous_nw,
            fraud_events=fraud_events,
        )
        result_dict = result.to_dict()
        result_dict["scam_events"] = scam_events_this_q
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
