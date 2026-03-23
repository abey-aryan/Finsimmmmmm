"""
Finance Bandersnatch — Demo Data Seeder
Populates the DB with 6 realistic demo users + full simulation histories.
Called automatically on startup if fewer than 3 demo users exist.
Safe to run multiple times (idempotent — checks before inserting).
"""

import random
import datetime
from database import SessionLocal
from models import User, Simulation, QuarterRecord
from passlib.context import CryptContext

pwd_context = CryptContext(schemes=["argon2"], deprecated="auto")

# ── Demo user profiles ──────────────────────────────────────────────────────
DEMO_USERS = [
    {
        "name": "Arjun Mehta",
        "email": "arjun.demo@fb.internal",
        "age": 29,
        "experience_level": "intermediate",
        "life_mode": "corporate_employee",
        "crisis_pack": "normal",
        "persona": "disciplined",     # holds through dips, moderate buys
        "quarters": 12,
        "is_active": True,
    },
    {
        "name": "Priya Sharma",
        "email": "priya.demo@fb.internal",
        "age": 34,
        "experience_level": "advanced",
        "life_mode": "startup_founder",
        "crisis_pack": "tech_boom",
        "persona": "fomo",            # buys on every pump
        "quarters": 8,
        "is_active": True,
    },
    {
        "name": "Marcus Webb",
        "email": "marcus.demo@fb.internal",
        "age": 41,
        "experience_level": "beginner",
        "life_mode": "debt_heavy",
        "crisis_pack": "financial_crisis",
        "persona": "panic",           # sells during crashes
        "quarters": 16,
        "is_active": False,
    },
    {
        "name": "Liu Yanmei",
        "email": "liu.demo@fb.internal",
        "age": 27,
        "experience_level": "intermediate",
        "life_mode": "conservative_investor",
        "crisis_pack": "hyperinflation",
        "persona": "balanced",
        "quarters": 6,
        "is_active": True,
    },
    {
        "name": "Rohan Kapoor",
        "email": "rohan.demo@fb.internal",
        "age": 23,
        "experience_level": "beginner",
        "life_mode": "aggressive_trader",
        "crisis_pack": "war_economy",
        "persona": "speculative",     # heavy leverage + crypto
        "quarters": 10,
        "is_active": True,
    },
    {
        "name": "Sofia Andersen",
        "email": "sofia.demo@fb.internal",
        "age": 38,
        "experience_level": "advanced",
        "life_mode": "corporate_employee",
        "crisis_pack": "normal",
        "persona": "disciplined",
        "quarters": 20,
        "is_active": False,
    },
]

# Life mode starting values
LIFE_MODE_INIT = {
    "corporate_employee":    {"cash": 50_000,  "stocks": 30_000, "gold": 2_000,  "debt": 0,       "salary": 8_500},
    "startup_founder":       {"cash": 20_000,  "stocks": 10_000, "gold": 0,      "debt": 50_000,  "salary": 4_000},
    "debt_heavy":            {"cash": 8_000,   "stocks": 5_000,  "gold": 0,      "debt": 120_000, "salary": 5_200},
    "conservative_investor": {"cash": 80_000,  "stocks": 60_000, "gold": 12_000, "debt": 0,       "salary": 7_000},
    "aggressive_trader":     {"cash": 15_000,  "stocks": 40_000, "gold": 1_000,  "debt": 20_000,  "salary": 6_000},
}

# Sentiment progressions per crisis pack (cycles over quarters)
SENTIMENT_CYCLES = {
    "normal":           ["bull", "bull", "neutral", "bear", "neutral", "bull", "boom", "bull",
                         "neutral", "crash", "bear", "bull", "neutral", "bull", "boom", "neutral",
                         "bull", "bear", "neutral", "bull"],
    "financial_crisis": ["neutral", "bear", "crash", "crash", "bear", "neutral", "bear",
                         "crash", "bear", "neutral", "bull", "neutral", "bear", "neutral",
                         "bull", "bull", "neutral", "bull", "boom", "bull"],
    "hyperinflation":   ["bull", "neutral", "bear", "bear", "neutral", "crash", "bear",
                         "neutral", "bull", "bull", "neutral", "bear", "bull", "boom",
                         "neutral", "bear", "bull", "neutral", "bull", "boom"],
    "tech_boom":        ["boom", "boom", "bull", "bull", "boom", "crash", "bear", "bull",
                         "boom", "bull", "neutral", "bull", "boom", "bull", "neutral",
                         "bull", "boom", "bull", "boom", "neutral"],
    "war_economy":      ["neutral", "bear", "bear", "crash", "bear", "neutral", "bear",
                         "neutral", "bull", "neutral", "bear", "neutral", "bull", "bear",
                         "neutral", "bull", "neutral", "bear", "bull", "neutral"],
}

SENTIMENT_STOCK_RETURN = {
    "crash": -0.22, "bear": -0.07, "neutral": 0.02, "bull": 0.09, "boom": 0.19,
}
SENTIMENT_GOLD_RETURN = {
    "crash": 0.10, "bear": 0.04, "neutral": 0.01, "bull": -0.01, "boom": -0.02,
}


def _nw_growth(persona, sentiment, q, init):
    """Simulate realistic net worth quarter by quarter based on persona."""
    cash, stocks, gold, debt, salary = (
        init["cash"], init["stocks"], init["gold"], init["debt"], init["salary"]
    )

    sr = SENTIMENT_STOCK_RETURN[sentiment]
    gr = SENTIMENT_GOLD_RETURN[sentiment]

    # Persona modifiers
    if persona == "disciplined":
        # holds through everything, steady DCA
        stocks *= (1 + sr * 0.9 + 0.005)
        gold   *= (1 + gr)
        cash   += salary * 0.6
        debt   *= 0.97   # slowly paying down

    elif persona == "fomo":
        # buys on bull/boom, holds on bear/crash
        if sentiment in ("bull", "boom"):
            stocks *= (1 + sr * 1.35)
            cash   -= min(cash * 0.3, 5000)
        else:
            stocks *= (1 + sr * 0.8)
        cash += salary * 0.5

    elif persona == "panic":
        if sentiment in ("crash", "bear"):
            # sells into lows — converts stocks to cash at bad price
            sold = stocks * 0.25
            stocks -= sold
            cash   += sold * 0.85   # 15% slippage
        else:
            stocks *= (1 + sr)
        cash += salary * 0.55
        debt *= 1.015   # interest accumulates

    elif persona == "speculative":
        # leveraged plays — amplified gains and losses
        stocks *= (1 + sr * 1.8)
        cash   += salary * 0.4
        debt   *= 1.02   # leverage interest
        # dramatic swings
        if sentiment == "crash":
            stocks *= 0.75
        elif sentiment == "boom":
            stocks *= 1.25

    elif persona == "balanced":
        stocks *= (1 + sr * 0.7)
        gold   *= (1 + gr * 1.1)
        cash   += salary * 0.65
        debt   *= 0.96

    # Clamp negatives
    stocks = max(stocks, 0)
    gold   = max(gold, 0)
    cash   = max(cash, 500)
    debt   = max(debt, 0)

    net_worth = cash + stocks + gold - debt
    return {
        "cash": round(cash, 2),
        "stocks_value": round(stocks, 2),
        "gold_value": round(gold, 2),
        "total_assets": round(cash + stocks + gold, 2),
        "loans": round(debt * 0.4, 2),
        "total_debt": round(debt, 2),
        "net_worth": round(net_worth, 2),
        "quarterly_profit_loss": round(net_worth - (init["cash"] + init["stocks"] + init["gold"] - init["debt"]), 2),
        "salary_income": round(salary, 2),
        "tax_paid": round(salary * 0.22, 2),
        "market_sentiment": sentiment,
        "inflation_rate": 0.03 if "hyperinflation" in ["hyperinflation"] else 0.02,
        "interest_rate": 0.055,
    }, {"cash": cash, "stocks": stocks, "gold": gold, "debt": debt, "salary": salary}


def seed_demo_data():
    """Insert demo users + simulations if not already present."""
    db = SessionLocal()
    try:
        existing = db.query(User).filter(User.email.like("%.demo@fb.internal")).count()
        if existing >= 3:
            return  # already seeded

        print("🌱 Seeding demo users for Spectator mode…")
        hashed_pw = pwd_context.hash("demo_password_not_for_login")
        base_time = datetime.datetime.utcnow() - datetime.timedelta(days=90)

        for i, u in enumerate(DEMO_USERS):
            # Skip if already exists
            if db.query(User).filter(User.email == u["email"]).first():
                continue

            user = User(
                name=u["name"],
                email=u["email"],
                hashed_password=hashed_pw,
                age=u["age"],
                experience_level=u["experience_level"],
                is_active=True,
                created_at=base_time + datetime.timedelta(days=i * 7),
            )
            db.add(user)
            db.flush()  # get user.id

            init = LIFE_MODE_INIT[u["life_mode"]].copy()
            sentiments = SENTIMENT_CYCLES.get(u["crisis_pack"], SENTIMENT_CYCLES["normal"])

            sim = Simulation(
                user_id=user.id,
                life_mode=u["life_mode"],
                crisis_pack=u["crisis_pack"],
                current_quarter=u["quarters"] + 1,
                is_active=u["is_active"],
                initial_salary=init["salary"],
                initial_cash=init["cash"],
                initial_stocks={},
                initial_stocks_value=init["stocks"],
                initial_gold=init["gold"],
                initial_debt=init["debt"],
                current_portfolio={},
                created_at=base_time + datetime.timedelta(days=i * 7 + 1),
            )
            if not u["is_active"]:
                sim.ended_at = base_time + datetime.timedelta(days=i * 7 + u["quarters"] * 3)
            db.add(sim)
            db.flush()

            # Generate quarter records
            state = init.copy()
            for q in range(1, u["quarters"] + 1):
                sentiment = sentiments[(q - 1) % len(sentiments)]
                qr_data, state = _nw_growth(u["persona"], sentiment, q, state)

                qr = QuarterRecord(
                    simulation_id=sim.id,
                    quarter_number=q,
                    year=2024 + (q - 1) // 4,
                    cash=qr_data["cash"],
                    stocks_value=qr_data["stocks_value"],
                    gold_value=qr_data["gold_value"],
                    other_investments=0.0,
                    total_assets=qr_data["total_assets"],
                    loans=qr_data["loans"],
                    total_debt=qr_data["total_debt"],
                    net_worth=qr_data["net_worth"],
                    quarterly_profit_loss=qr_data["quarterly_profit_loss"],
                    salary_income=qr_data["salary_income"],
                    tax_paid=qr_data["tax_paid"],
                    market_events=[],
                    life_events=[],
                    fraud_events=[],
                    market_sentiment=sentiment,
                    inflation_rate=qr_data["inflation_rate"],
                    interest_rate=qr_data["interest_rate"],
                    created_at=base_time + datetime.timedelta(
                        days=i * 7 + q * 3
                    ),
                )
                db.add(qr)

            print(f"  ✅ {u['name']} — {u['life_mode']} / {u['crisis_pack']} ({u['quarters']}Q, {'active' if u['is_active'] else 'ended'})")

        db.commit()
        print("🌱 Demo seeding complete.\n")

    except Exception as e:
        db.rollback()
        print(f"⚠  Demo seeding failed: {e}")
    finally:
        db.close()


if __name__ == "__main__":
    from database import init_db
    init_db()
    seed_demo_data()
