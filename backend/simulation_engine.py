"""
Finance Bandersnatch - Simulation Engine
Core quarterly simulation logic with portfolio management
"""

import random
import math
from dataclasses import dataclass, field, asdict
from typing import Optional
from enum import Enum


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


# Life mode initial configurations
LIFE_MODE_CONFIG = {
    LifeMode.CORPORATE_EMPLOYEE: {
        "salary": 85000,
        "cash": 25000,
        "stocks": 15000,
        "gold": 5000,
        "debt": 30000,
        "description": "Stable income, moderate savings, some student debt",
        "risk_tolerance": 0.5,
        "tax_bracket": 0.24,
    },
    LifeMode.STARTUP_FOUNDER: {
        "salary": 40000,
        "cash": 10000,
        "stocks": 50000,
        "gold": 2000,
        "debt": 80000,
        "description": "Low salary, high equity, heavy startup debt",
        "risk_tolerance": 0.85,
        "tax_bracket": 0.22,
    },
    LifeMode.AGGRESSIVE_TRADER: {
        "salary": 60000,
        "cash": 5000,
        "stocks": 80000,
        "gold": 1000,
        "debt": 40000,
        "description": "Most capital in volatile stocks, high leverage appetite",
        "risk_tolerance": 0.95,
        "tax_bracket": 0.28,
    },
    LifeMode.CONSERVATIVE_INVESTOR: {
        "salary": 70000,
        "cash": 50000,
        "stocks": 20000,
        "gold": 30000,
        "debt": 10000,
        "description": "Heavy cash and gold, minimal debt, low risk",
        "risk_tolerance": 0.2,
        "tax_bracket": 0.22,
    },
    LifeMode.DEBT_HEAVY: {
        "salary": 55000,
        "cash": 3000,
        "stocks": 5000,
        "gold": 1000,
        "debt": 150000,
        "description": "Barely solvent — massive debt, minimal assets",
        "risk_tolerance": 0.6,
        "tax_bracket": 0.18,
    },
}

# Crisis pack multipliers
CRISIS_PACK_CONFIG = {
    CrisisPack.FINANCIAL_CRISIS: {
        "volatility_multiplier": 2.5,
        "market_trend": -0.3,
        "inflation_range": (0.01, 0.04),
        "description": "2008-style financial collapse — banks failing, credit frozen",
    },
    CrisisPack.HYPERINFLATION: {
        "volatility_multiplier": 1.8,
        "market_trend": 0.1,
        "inflation_range": (0.15, 0.40),
        "description": "Inflation running wild — cash loses value rapidly",
    },
    CrisisPack.TECH_BOOM: {
        "volatility_multiplier": 1.5,
        "market_trend": 0.25,
        "inflation_range": (0.02, 0.05),
        "description": "Dot-com era euphoria — tech stocks rocket, speculation rampant",
    },
    CrisisPack.WAR_ECONOMY: {
        "volatility_multiplier": 2.0,
        "market_trend": -0.1,
        "inflation_range": (0.05, 0.15),
        "description": "War disrupts supply chains — defense up, consumer down",
    },
    CrisisPack.NORMAL: {
        "volatility_multiplier": 1.0,
        "market_trend": 0.07,
        "inflation_range": (0.02, 0.04),
        "description": "Normal economic cycle with moderate growth",
    },
}


@dataclass
class Portfolio:
    cash: float = 0.0
    stocks: float = 0.0
    gold: float = 0.0
    other_investments: float = 0.0
    loans: float = 0.0
    debt: float = 0.0
    salary: float = 0.0

    @property
    def total_assets(self) -> float:
        return self.cash + self.stocks + self.gold + self.other_investments

    @property
    def total_liabilities(self) -> float:
        return self.loans + self.debt

    @property
    def net_worth(self) -> float:
        return self.total_assets - self.total_liabilities


@dataclass
class MarketConditions:
    quarter: int = 1
    year: int = 2024
    sentiment: str = "neutral"  # bull, bear, neutral, crash, boom
    stock_return: float = 0.02
    gold_return: float = 0.01
    inflation_rate: float = 0.02
    interest_rate: float = 0.05
    volatility: float = 0.15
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
            "portfolio": asdict(self.portfolio),
            "market_conditions": asdict(self.market_conditions),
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
    """Core simulation engine that processes quarterly financial cycles"""

    def __init__(self, life_mode: str, crisis_pack: str = "normal"):
        self.life_mode = LifeMode(life_mode)
        self.crisis_pack = CrisisPack(crisis_pack)
        self.config = LIFE_MODE_CONFIG[self.life_mode]
        self.crisis_config = CRISIS_PACK_CONFIG[self.crisis_pack]
        self.quarter = 1
        self.year = 2024
        self.portfolio = self._init_portfolio()
        self.history = []
        self.behavioral_metrics = {
            "panic_sell_count": 0,
            "panic_buy_count": 0,
            "leverage_usage_count": 0,
            "ethical_violations": 0,
            "crash_reactions": [],
        }

    def _init_portfolio(self) -> Portfolio:
        cfg = self.config
        return Portfolio(
            cash=cfg["cash"],
            stocks=cfg["stocks"],
            gold=cfg["gold"],
            other_investments=0.0,
            loans=0.0,
            debt=cfg["debt"],
            salary=cfg["salary"],
        )

    def get_initial_state(self) -> dict:
        cfg = self.config
        crisis_cfg = self.crisis_config
        return {
            "life_mode": self.life_mode.value,
            "crisis_pack": self.crisis_pack.value,
            "description": cfg["description"],
            "crisis_description": crisis_cfg["description"],
            "initial_portfolio": asdict(self.portfolio),
            "risk_tolerance": cfg["risk_tolerance"],
            "tax_bracket": cfg["tax_bracket"],
        }

    def generate_market_conditions(self) -> MarketConditions:
        """Generate quarterly market conditions based on crisis pack"""
        crisis = self.crisis_config
        base_trend = crisis["market_trend"]
        volatility = 0.15 * crisis["volatility_multiplier"]
        inf_min, inf_max = crisis["inflation_range"]

        # Random market sentiment
        roll = random.random()
        if roll < 0.05:
            sentiment = "crash"
            stock_return = random.uniform(-0.35, -0.20)
            gold_return = random.uniform(0.05, 0.15)
        elif roll < 0.20:
            sentiment = "bear"
            stock_return = random.uniform(-0.15, -0.02)
            gold_return = random.uniform(0.01, 0.08)
        elif roll < 0.60:
            sentiment = "neutral"
            stock_return = random.gauss(base_trend / 4, volatility / 2)
            gold_return = random.gauss(0.01, 0.03)
        elif roll < 0.85:
            sentiment = "bull"
            stock_return = random.uniform(0.05, 0.20)
            gold_return = random.uniform(-0.02, 0.05)
        else:
            sentiment = "boom"
            stock_return = random.uniform(0.20, 0.45)
            gold_return = random.uniform(-0.05, 0.03)

        # Apply crisis adjustments
        if self.crisis_pack == CrisisPack.TECH_BOOM:
            stock_return *= 1.4
        elif self.crisis_pack == CrisisPack.WAR_ECONOMY:
            gold_return += 0.05
        elif self.crisis_pack == CrisisPack.HYPERINFLATION:
            gold_return += 0.10

        return MarketConditions(
            quarter=self.quarter,
            year=self.year,
            sentiment=sentiment,
            stock_return=round(stock_return, 4),
            gold_return=round(gold_return, 4),
            inflation_rate=round(random.uniform(inf_min, inf_max), 4),
            interest_rate=round(random.uniform(0.03, 0.08), 4),
            volatility=round(volatility, 4),
        )

    def apply_user_action(
        self,
        action: str,
        asset_type: str,
        amount: float,
        market: MarketConditions,
        is_fraud: bool = False,
    ) -> dict:
        """Apply user financial decision to portfolio"""
        result = {
            "action": action,
            "asset_type": asset_type,
            "amount": amount,
            "success": False,
            "message": "",
            "tax_implications": 0.0,
            "behavioral_flag": None,
        }

        # Panic detection
        if action == "sell" and market.sentiment in ("crash", "bear"):
            self.behavioral_metrics["panic_sell_count"] += 1
            result["behavioral_flag"] = "panic_sell"

        if action == "buy" and market.sentiment in ("boom", "bull"):
            self.behavioral_metrics["panic_buy_count"] += 1
            result["behavioral_flag"] = "fomo_buy"

        if action == "take_loan":
            self.behavioral_metrics["leverage_usage_count"] += 1

        if action == "buy":
            if asset_type == "stocks":
                if self.portfolio.cash >= amount:
                    self.portfolio.cash -= amount
                    self.portfolio.stocks += amount
                    result["success"] = True
                    result["message"] = f"Bought ${amount:,.0f} in stocks"
                else:
                    result["message"] = "Insufficient cash"

            elif asset_type == "gold":
                if self.portfolio.cash >= amount:
                    self.portfolio.cash -= amount
                    self.portfolio.gold += amount
                    result["success"] = True
                    result["message"] = f"Bought ${amount:,.0f} in gold"
                else:
                    result["message"] = "Insufficient cash"

            elif asset_type == "other":
                if self.portfolio.cash >= amount:
                    self.portfolio.cash -= amount
                    self.portfolio.other_investments += amount
                    result["success"] = True
                    result["message"] = f"Invested ${amount:,.0f} in alternative assets"
                else:
                    result["message"] = "Insufficient cash"

        elif action == "sell":
            if asset_type == "stocks":
                sell_amount = min(amount, self.portfolio.stocks)
                self.portfolio.stocks -= sell_amount
                gains = sell_amount * 0.3  # Simulate gains portion
                # Tax: short term vs long term
                tax_rate = 0.35 if self.quarter <= 4 else 0.15
                tax = gains * tax_rate * self.config["tax_bracket"]
                self.portfolio.cash += sell_amount - tax
                result["tax_implications"] = tax
                result["success"] = True
                result["message"] = f"Sold ${sell_amount:,.0f} in stocks. Tax: ${tax:,.0f}"

            elif asset_type == "gold":
                sell_amount = min(amount, self.portfolio.gold)
                self.portfolio.gold -= sell_amount
                self.portfolio.cash += sell_amount
                result["success"] = True
                result["message"] = f"Sold ${sell_amount:,.0f} in gold"

        elif action == "take_loan":
            max_loan = self.portfolio.total_assets * 0.5
            if amount <= max_loan:
                self.portfolio.cash += amount
                self.portfolio.loans += amount
                result["success"] = True
                result["message"] = f"Took loan of ${amount:,.0f} at {market.interest_rate*100:.1f}%"
            else:
                result["message"] = f"Loan rejected — exceeds collateral limit (${max_loan:,.0f})"

        elif action == "repay_debt":
            repay = min(amount, self.portfolio.loans + self.portfolio.debt, self.portfolio.cash)
            self.portfolio.cash -= repay
            if repay <= self.portfolio.loans:
                self.portfolio.loans -= repay
            else:
                remaining = repay - self.portfolio.loans
                self.portfolio.loans = 0
                self.portfolio.debt -= remaining
            result["success"] = True
            result["message"] = f"Repaid ${repay:,.0f} in debt"

        if is_fraud:
            self.behavioral_metrics["ethical_violations"] += 1

        return result

    def process_quarter(
        self,
        user_actions: list,
        life_event_response: Optional[dict] = None,
        fraud_action: Optional[dict] = None,
    ) -> QuarterResult:
        """Process an entire quarter including market movement, events, taxes"""
        from event_generator import EventGenerator
        from tax_engine import TaxEngine
        from fraud_detection import FraudDetectionSystem

        previous_nw = self.portfolio.net_worth
        market = self.generate_market_conditions()

        # Apply user actions
        for action in user_actions:
            self.apply_user_action(
                action.get("action", "hold"),
                action.get("asset_type", "stocks"),
                action.get("amount", 0),
                market,
                is_fraud=action.get("is_fraud", False),
            )

        # Generate events
        event_gen = EventGenerator(self.crisis_pack.value)
        market_events = event_gen.generate_market_events(market)
        life_events = event_gen.generate_life_events(self.portfolio, self.quarter)

        # Apply market returns to portfolio
        stock_change = self.portfolio.stocks * market.stock_return
        gold_change = self.portfolio.gold * market.gold_return
        self.portfolio.stocks += stock_change
        self.portfolio.gold += gold_change
        self.portfolio.stocks = max(0, self.portfolio.stocks)
        self.portfolio.gold = max(0, self.portfolio.gold)

        # Salary income (quarterly)
        quarterly_salary = self.portfolio.salary / 4
        # Apply salary modifier from life events
        salary_modifier = 1.0
        for ev in life_events:
            if ev.get("salary_effect"):
                salary_modifier += ev["salary_effect"]
        quarterly_salary *= salary_modifier
        self.portfolio.cash += quarterly_salary

        # Apply life event costs/gains
        life_event_cost = 0.0
        for ev in life_events:
            cost = ev.get("financial_impact", 0)
            if life_event_response:
                choice = life_event_response.get(ev.get("id"), "pay_cash")
                if choice == "take_loan":
                    self.portfolio.loans += abs(cost)
                elif choice == "pay_cash":
                    self.portfolio.cash += cost
                else:
                    self.portfolio.cash += cost
            else:
                self.portfolio.cash += cost
            life_event_cost += cost

        # Interest on debt
        total_debt = self.portfolio.loans + self.portfolio.debt
        interest_payment = total_debt * (market.interest_rate / 4)
        self.portfolio.cash -= interest_payment
        self.portfolio.debt += interest_payment * 0.3  # Compound some interest

        # Inflation erosion on cash
        cash_erosion = self.portfolio.cash * (market.inflation_rate / 4)
        self.portfolio.cash = max(0, self.portfolio.cash - cash_erosion * 0.1)

        # Tax engine
        tax_engine = TaxEngine(self.config["tax_bracket"])
        tax_result = tax_engine.calculate_quarterly_tax(
            salary_income=quarterly_salary,
            capital_gains=max(0, stock_change + gold_change),
            dividends=self.portfolio.stocks * 0.005,
        )
        self.portfolio.cash -= tax_result["total_tax"]

        # Fraud system
        fraud_events = []
        if fraud_action:
            fd_system = FraudDetectionSystem()
            fraud_result = fd_system.process_fraud_action(
                fraud_action, self.portfolio, self.quarter
            )
            fraud_events = [fraud_result]
            if fraud_result.get("detected"):
                penalty = fraud_result.get("penalty", 0)
                self.portfolio.cash -= penalty
                self.behavioral_metrics["ethical_violations"] += 1

        # Market event financial impacts
        for event in market_events:
            impact_pct = event.get("portfolio_impact", 0)
            if event.get("affects") == "stocks":
                self.portfolio.stocks += self.portfolio.stocks * impact_pct
            elif event.get("affects") == "gold":
                self.portfolio.gold += self.portfolio.gold * impact_pct
            elif event.get("affects") == "cash":
                self.portfolio.cash += self.portfolio.cash * impact_pct

        # Track crash reactions
        if market.sentiment == "crash":
            sell_actions = [a for a in user_actions if a.get("action") == "sell"]
            self.behavioral_metrics["crash_reactions"].append(
                "sold" if sell_actions else "held"
            )

        quarterly_pnl = self.portfolio.net_worth - previous_nw

        result = QuarterResult(
            quarter=self.quarter,
            year=self.year,
            portfolio=self.portfolio,
            market_conditions=market,
            market_events=market_events,
            life_events=life_events,
            tax_paid=tax_result["total_tax"],
            salary_received=quarterly_salary,
            quarterly_pnl=quarterly_pnl,
            previous_net_worth=previous_nw,
            fraud_events=fraud_events,
        )

        self.history.append(result.to_dict())

        # Advance quarter
        self.quarter += 1
        if self.quarter > 4:
            self.quarter = 1
            self.year += 1

        return result

    def get_wealth_history(self) -> list:
        """Return net worth history for charting"""
        return [
            {
                "quarter": f"Q{h['quarter']} {h['year']}",
                "net_worth": h["net_worth"],
                "assets": h["total_assets"],
                "liabilities": h["total_liabilities"],
                "pnl": h["quarterly_pnl"],
            }
            for h in self.history
        ]
