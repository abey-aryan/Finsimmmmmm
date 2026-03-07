"""
Finance Bandersnatch - Database Models
SQLAlchemy ORM models for all platform entities
"""

from sqlalchemy import (
    Column, Integer, Float, String, Boolean, DateTime, 
    ForeignKey, JSON, Text, Enum
)
from sqlalchemy.orm import relationship, declarative_base
from sqlalchemy.sql import func
import enum
import datetime

Base = declarative_base()


class ExperienceLevel(str, enum.Enum):
    BEGINNER = "beginner"
    INTERMEDIATE = "intermediate"
    ADVANCED = "advanced"


class LifeMode(str, enum.Enum):
    CORPORATE_EMPLOYEE = "corporate_employee"
    STARTUP_FOUNDER = "startup_founder"
    AGGRESSIVE_TRADER = "aggressive_trader"
    CONSERVATIVE_INVESTOR = "conservative_investor"
    DEBT_HEAVY = "debt_heavy"


class AssetAction(str, enum.Enum):
    BUY = "buy"
    SELL = "sell"
    HOLD = "hold"
    TAKE_LOAN = "take_loan"
    REPAY_DEBT = "repay_debt"


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(200), unique=True, index=True, nullable=False)
    hashed_password = Column(String(256), nullable=False)
    age = Column(Integer, nullable=False)
    experience_level = Column(String(20), default=ExperienceLevel.BEGINNER)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    is_active = Column(Boolean, default=True)

    simulations = relationship("Simulation", back_populates="user")
    behavioral_profiles = relationship("BehavioralProfile", back_populates="user")


class Simulation(Base):
    __tablename__ = "simulations"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    life_mode = Column(String(30), nullable=False)
    crisis_pack = Column(String(50), nullable=True)
    current_quarter = Column(Integer, default=1)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    ended_at = Column(DateTime(timezone=True), nullable=True)

    # Initial financial state
    initial_salary = Column(Float, default=0.0)
    initial_cash = Column(Float, default=0.0)
    initial_stocks = Column(JSON, default=dict)  # {ticker: shares}
    initial_stocks_value = Column(Float, default=0.0)  # $ value of initial stocks
    initial_gold = Column(Float, default=0.0)
    initial_debt = Column(Float, default=0.0)
    
    # Current portfolio state (for restoration after server restart)
    current_portfolio = Column(JSON, nullable=True)  # serialized Portfolio state

    user = relationship("User", back_populates="simulations")
    quarters = relationship("QuarterRecord", back_populates="simulation")
    transactions = relationship("Transaction", back_populates="simulation")
    behavioral_profile = relationship("BehavioralProfile", back_populates="simulation", uselist=False)


class QuarterRecord(Base):
    __tablename__ = "quarter_records"

    id = Column(Integer, primary_key=True, index=True)
    simulation_id = Column(Integer, ForeignKey("simulations.id"), nullable=False)
    quarter_number = Column(Integer, nullable=False)
    year = Column(Integer, nullable=False)

    # Portfolio state at end of quarter
    cash = Column(Float, default=0.0)
    stocks_value = Column(Float, default=0.0)
    gold_value = Column(Float, default=0.0)
    other_investments = Column(Float, default=0.0)
    total_assets = Column(Float, default=0.0)

    # Liabilities
    loans = Column(Float, default=0.0)
    total_debt = Column(Float, default=0.0)

    # Metrics
    net_worth = Column(Float, default=0.0)
    quarterly_profit_loss = Column(Float, default=0.0)
    salary_income = Column(Float, default=0.0)
    tax_paid = Column(Float, default=0.0)

    # Events this quarter
    market_events = Column(JSON, default=list)
    life_events = Column(JSON, default=list)
    fraud_events = Column(JSON, default=list)

    # Market conditions
    market_sentiment = Column(String(20), default="neutral")
    inflation_rate = Column(Float, default=0.02)
    interest_rate = Column(Float, default=0.05)

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    simulation = relationship("Simulation", back_populates="quarters")


class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True, index=True)
    simulation_id = Column(Integer, ForeignKey("simulations.id"), nullable=False)
    quarter_number = Column(Integer, nullable=False)
    action = Column(String(20), nullable=False)
    asset_type = Column(String(30), nullable=True)
    amount = Column(Float, nullable=False)
    price_at_transaction = Column(Float, nullable=True)
    is_ethical = Column(Boolean, default=True)
    tax_implications = Column(Float, default=0.0)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    simulation = relationship("Simulation", back_populates="transactions")


class BehavioralProfile(Base):
    __tablename__ = "behavioral_profiles"

    id = Column(Integer, primary_key=True, index=True)
    simulation_id = Column(Integer, ForeignKey("simulations.id"), unique=True, nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)

    # Behavioral metrics
    panic_sell_count = Column(Integer, default=0)
    panic_buy_count = Column(Integer, default=0)
    risk_concentration_score = Column(Float, default=0.0)
    leverage_usage_count = Column(Integer, default=0)
    crash_reaction_score = Column(Float, default=0.0)
    ethical_score = Column(Float, default=100.0)
    tax_efficiency_score = Column(Float, default=0.0)
    diversification_score = Column(Float, default=0.0)

    # Personality classification
    investor_personality = Column(String(50), nullable=True)
    personality_description = Column(Text, nullable=True)
    strengths = Column(JSON, default=list)
    weaknesses = Column(JSON, default=list)
    recommendations = Column(JSON, default=list)

    # Final scores
    final_net_worth = Column(Float, default=0.0)
    risk_adjusted_return = Column(Float, default=0.0)
    total_quarters_played = Column(Integer, default=0)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    simulation = relationship("Simulation", back_populates="behavioral_profile")
    user = relationship("User", back_populates="behavioral_profiles")


class LeaderboardEntry(Base):
    __tablename__ = "leaderboard"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    simulation_id = Column(Integer, ForeignKey("simulations.id"), nullable=False)
    username = Column(String(100), nullable=False)
    life_mode = Column(String(30), nullable=False)
    net_worth = Column(Float, default=0.0)
    risk_adjusted_return = Column(Float, default=0.0)
    tax_efficiency_score = Column(Float, default=0.0)
    ethical_score = Column(Float, default=100.0)
    total_score = Column(Float, default=0.0)
    quarters_survived = Column(Integer, default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
