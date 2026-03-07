"""
Finance Bandersnatch v4 — Extended Assets Engine
Handles: Options, Crypto, Real Estate, Bonds, Dividends, Margin
"""
import random, math
from dataclasses import dataclass, field
from typing import Optional

# ── Crypto Universe ──────────────────────────────────────────────────────────
CRYPTO_UNIVERSE = {
    "BTC":  {"name": "Bitcoin",          "base_price": 43000.0, "volatility": 0.12, "sector": "Crypto"},
    "ETH":  {"name": "Ethereum",         "base_price": 2400.0,  "volatility": 0.14, "sector": "Crypto"},
    "SOL":  {"name": "Solana",           "base_price": 98.0,    "volatility": 0.20, "sector": "Crypto"},
    "DOGE": {"name": "Dogecoin",         "base_price": 0.09,    "volatility": 0.35, "sector": "Meme"},
    "PEPE": {"name": "Pepe Coin",        "base_price": 0.000012,"volatility": 0.55, "sector": "Meme"},
}

# ── Bond Universe ─────────────────────────────────────────────────────────────
BOND_UNIVERSE = {
    "TBILL_3M": {"name": "3-Month T-Bill",   "annual_yield": 0.052, "risk": "none",   "duration": 0.25},
    "TBOND_10Y": {"name": "10-Year Treasury", "annual_yield": 0.043, "risk": "low",    "duration": 10.0},
    "CORP_IG":   {"name": "Corp Bond (IG)",   "annual_yield": 0.058, "risk": "medium", "duration": 5.0},
    "JUNK_HY":   {"name": "High-Yield Bond",  "annual_yield": 0.089, "risk": "high",   "duration": 7.0},
    "MUNI":      {"name": "Municipal Bond",   "annual_yield": 0.036, "risk": "low",    "duration": 8.0, "tax_exempt": True},
}

# ── Real Estate Types ─────────────────────────────────────────────────────────
REAL_ESTATE_TYPES = {
    "condo":        {"name": "Urban Condo",     "base_price": 320000, "rent_yield": 0.055, "appreciation": 0.04},
    "house":        {"name": "Suburban House",  "base_price": 480000, "rent_yield": 0.045, "appreciation": 0.035},
    "commercial":   {"name": "Commercial Unit", "base_price": 750000, "rent_yield": 0.07,  "appreciation": 0.03},
    "reit":         {"name": "REIT Fund",        "base_price": 50000,  "rent_yield": 0.06,  "appreciation": 0.03},
}

@dataclass
class CryptoHolding:
    ticker: str
    coins: float
    avg_cost: float

    @property
    def name(self):
        return CRYPTO_UNIVERSE.get(self.ticker, {}).get("name", self.ticker)

    def current_value(self, price):
        return self.coins * price

    def unrealized_gain(self, price):
        return self.coins * (price - self.avg_cost)

@dataclass
class BondHolding:
    bond_id: str
    face_value: float          # amount invested
    purchase_quarter: int
    quarterly_income: float    # pre-calculated

    @property
    def name(self):
        return BOND_UNIVERSE.get(self.bond_id, {}).get("name", self.bond_id)

    @property
    def annual_yield(self):
        return BOND_UNIVERSE.get(self.bond_id, {}).get("annual_yield", 0.04)

    def quarterly_coupon(self):
        return self.face_value * (self.annual_yield / 4)

@dataclass
class RealEstate:
    property_id: str
    property_type: str
    purchase_price: float
    current_value: float
    mortgage_balance: float
    monthly_rent_income: float
    quarter_purchased: int

    def quarterly_net_income(self, vacancy_rate=0.05):
        gross = self.monthly_rent_income * 3
        expenses = gross * 0.25       # maintenance, insurance, tax
        vacancy = gross * vacancy_rate
        mortgage_payment = self.mortgage_balance * 0.005  # ~6% annual
        return gross - expenses - vacancy - mortgage_payment

    def equity(self):
        return self.current_value - self.mortgage_balance

@dataclass
class Option:
    option_id: str
    option_type: str    # 'call' | 'put'
    ticker: str
    strike_price: float
    premium_paid: float
    expiry_quarter: int  # absolute quarter number
    contracts: int       # 1 contract = 100 shares

    def intrinsic_value(self, current_price: float) -> float:
        if self.option_type == 'call':
            return max(0, (current_price - self.strike_price) * 100 * self.contracts)
        else:
            return max(0, (self.strike_price - current_price) * 100 * self.contracts)

    def is_expired(self, current_abs_quarter: int) -> bool:
        return current_abs_quarter >= self.expiry_quarter

    def is_in_the_money(self, current_price: float) -> bool:
        if self.option_type == 'call':
            return current_price > self.strike_price
        return current_price < self.strike_price


def update_crypto_prices(current_prices: dict, market_sentiment: str, crisis_pack: str) -> dict:
    """Update crypto prices — much more volatile than stocks"""
    sentiment_mult = {"crash": -0.40, "bear": -0.18, "neutral": 0.02, "bull": 0.15, "boom": 0.35}
    base_move = sentiment_mult.get(market_sentiment, 0.02)

    # Crypto is extra sensitive to crisis pack
    if crisis_pack == "financial_crisis":
        base_move -= 0.20
    elif crisis_pack == "tech_boom":
        base_move += 0.15

    new_prices = {}
    for ticker, info in CRYPTO_UNIVERSE.items():
        vol = info["volatility"]
        # Meme coins can 10x or go to zero
        if info["sector"] == "Meme" and random.random() < 0.05:
            multiplier = random.choice([0.1, 0.2, 3.0, 5.0, 10.0])
        else:
            pct_change = base_move + random.gauss(0, vol)
            multiplier = 1 + pct_change
        old = current_prices.get(ticker, info["base_price"])
        new_prices[ticker] = max(old * multiplier, 0.000001)
    return new_prices


def process_option_expiry(option: Option, current_price: float, current_abs_quarter: int) -> dict:
    """Check if option expired and calculate P&L"""
    if not option.is_expired(current_abs_quarter):
        return {"expired": False}

    intrinsic = option.intrinsic_value(current_price)
    total_premium = option.premium_paid * option.contracts * 100
    pnl = intrinsic - total_premium

    return {
        "expired": True,
        "option_id": option.option_id,
        "ticker": option.ticker,
        "type": option.option_type,
        "in_the_money": option.is_in_the_money(current_price),
        "intrinsic_value": round(intrinsic, 2),
        "premium_paid": round(total_premium, 2),
        "pnl": round(pnl, 2),
        "outcome": "profit" if pnl > 0 else "expired_worthless",
    }


def apply_real_estate_appreciation(properties: list, market_sentiment: str, inflation_rate: float) -> list:
    """Appreciate/depreciate real estate values each quarter"""
    sentiment_mult = {"crash": -0.03, "bear": -0.01, "neutral": 0.008, "bull": 0.015, "boom": 0.025}
    base_change = sentiment_mult.get(market_sentiment, 0.008) + (inflation_rate / 4)

    updated = []
    for prop in properties:
        prop_type_info = REAL_ESTATE_TYPES.get(prop.property_type, {})
        type_appreciation = prop_type_info.get("appreciation", 0.035) / 4
        total_change = base_change + type_appreciation + random.gauss(0, 0.008)
        prop.current_value = prop.current_value * (1 + total_change)
        updated.append(prop)
    return updated
