"""
Finance Bandersnatch - FastAPI Backend
Main application with all API endpoints
Run: uvicorn main:app --reload --port 8000
"""

from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from typing import Optional
import json
import os
import datetime
import pickle

from database import get_db, init_db
from models import (
    User, Simulation, QuarterRecord, Transaction,
    BehavioralProfile, LeaderboardEntry
)
from simulation_engine import SimulationEngine, LIFE_MODE_CONFIG, CRISIS_PACK_CONFIG, StockHolding, GOLD_PRICE_PER_OZ
from balance_sheet import generate_balance_sheet, generate_investor_personality_report
from ml_loader import score_investor_behavior
from fraud_detection import FraudDetectionSystem, FRAUD_ACTIONS
from tax_engine import TaxEngine
from difficulty_engine import get_dashboard_view, filter_actions_by_difficulty
from pydantic import BaseModel, EmailStr
from passlib.context import CryptContext
from jose import JWTError, jwt

# ─── Config ────────────────────────────────────────────────────────────────
SECRET_KEY = os.getenv("SECRET_KEY", "FINANCE_BANDERSNATCH_SECRET_2024_CHANGEME")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24  # 24 hours

pwd_context = CryptContext(schemes=["argon2"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")

# In-memory simulation sessions (production: use Redis)
active_simulations: dict[str, SimulationEngine] = {}
active_fraud_systems: dict[str, FraudDetectionSystem] = {}

# ─── App ───────────────────────────────────────────────────────────────────
app = FastAPI(
    title="Finance Bandersnatch API",
    description="Behavioral Finance Simulation Platform",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001","https://finsimmmmmm.vercel.app"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def startup():
    init_db()
    print("🚀 Finance Bandersnatch API started")


# ─── Pydantic Schemas ──────────────────────────────────────────────────────
class UserRegister(BaseModel):
    name: str
    email: str
    password: str
    age: int
    experience_level: str = "beginner"


class Token(BaseModel):
    access_token: str
    token_type: str
    user_id: int
    name: str


class StartSimulation(BaseModel):
    life_mode: str
    crisis_pack: str = "normal"
    max_quarters: int = 0  # 0 = unlimited


class UserAction(BaseModel):
    action: str                         # buy | sell | hold | take_loan | repay_debt | buy_crypto | sell_crypto | buy_bond | buy_real_estate | set_stop_loss | set_dca | toggle_drip
    asset_type: str = "stocks"          # stocks | gold | other | debt | crypto | bonds | real_estate
    amount: float = 0.0
    ticker: Optional[str] = None
    shares: Optional[float] = None
    is_fraud: bool = False
    dca_amount: Optional[float] = None
    dca_ticker: Optional[str] = None

    class Config:
        extra = "ignore"                # never crash on unknown frontend fields


class ProcessQuarterRequest(BaseModel):
    simulation_id: int
    actions: list = []                  # accepts raw dicts OR UserAction dicts from frontend
    life_event_responses: dict = {}
    fraud_action: Optional[dict] = None
    grey_zone_action: Optional[dict] = None
    scam_response: Optional[dict] = None
    quiz_answer: Optional[int] = None

    class Config:
        extra = "ignore"


# ─── Auth Helpers ──────────────────────────────────────────────────────────
def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(plain: str, hashed: str) -> bool:
    return pwd_context.verify(plain, hashed)


def create_access_token(data: dict) -> str:
    expire = datetime.datetime.utcnow() + datetime.timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    data.update({"exp": expire})
    return jwt.encode(data, SECRET_KEY, algorithm=ALGORITHM)


def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: int = payload.get("sub")
        if user_id is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception

    user = db.query(User).filter(User.id == int(user_id)).first()
    if user is None:
        raise credentials_exception
    return user


# ─── Auth Routes ───────────────────────────────────────────────────────────
@app.post("/api/auth/register", response_model=Token)
def register(data: UserRegister, db: Session = Depends(get_db)):
    if data.age < 13:
        raise HTTPException(status_code=400, detail="Must be 13 or older")
    existing = db.query(User).filter(User.email == data.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    user = User(
        name=data.name,
        email=data.email,
        hashed_password=hash_password(data.password),
        age=data.age,
        experience_level=data.experience_level,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token({"sub": str(user.id)})
    return Token(access_token=token, token_type="bearer", user_id=user.id, name=user.name)


@app.post("/api/auth/login", response_model=Token)
def login(form: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == form.username).first()
    if not user or not verify_password(form.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )
    token = create_access_token({"sub": str(user.id)})
    return Token(access_token=token, token_type="bearer", user_id=user.id, name=user.name)


@app.get("/api/auth/me")
def get_me(current_user: User = Depends(get_current_user)):
    return {
        "id": current_user.id,
        "name": current_user.name,
        "email": current_user.email,
        "age": current_user.age,
        "experience_level": current_user.experience_level,
        "created_at": current_user.created_at,
    }


# ─── Difficulty / Feature Access Routes ────────────────────────────────
@app.get("/api/difficulty/config")
def get_difficulty_configuration(
    current_user: User = Depends(get_current_user),
    simulation_id: int = None,
    db: Session = Depends(get_db),
):
    """Return difficulty configuration for the current user's experience level and simulation progress."""
    quarter = 1
    
    # If a simulation is specified, get the current quarter
    if simulation_id:
        sim = db.query(Simulation).filter(
            Simulation.id == simulation_id,
            Simulation.user_id == current_user.id,
        ).first()
        if sim:
            quarter = sim.current_quarter
    
    dashboard_config = get_dashboard_view(current_user.experience_level, quarter)
    return dashboard_config


# ─── Simulation Routes ─────────────────────────────────────────────────────
@app.get("/api/simulation/life-modes")
def get_life_modes():
    result = {}
    for mode, cfg in LIFE_MODE_CONFIG.items():
        result[mode.value] = {
            "name": mode.value.replace("_", " ").title(),
            "description": cfg.get("description", ""),
            "icon": cfg.get("icon", "📊"),
            "salary": cfg.get("salary", 0),
            "salary_variance": cfg.get("salary_variance", 0),
            "cash": cfg.get("cash", 0),
            "cash_variance": cfg.get("cash_variance", 0),
            "debt": cfg.get("debt", 0),
            "debt_variance": cfg.get("debt_variance", 0),
            "initial_gold_oz": cfg.get("initial_gold_oz", 0),
            "risk_tolerance": cfg.get("risk_tolerance", 0.5),
            "ongoing_expense_per_quarter": cfg.get("ongoing_expense_per_quarter", 0),
            "remittance_per_quarter": cfg.get("remittance_per_quarter", 0),
            "initial_crypto": cfg.get("initial_crypto", {}),
        }
    return result


@app.get("/api/simulation/crisis-packs")
def get_crisis_packs():
    result = {}
    for pack, cfg in CRISIS_PACK_CONFIG.items():
        result[pack.value] = {
            "description": cfg.get("description", ""),
            "volatility_multiplier": cfg.get("volatility_multiplier", 1.0),
            "market_trend": cfg.get("market_trend", 0.07),
            "inflation_range": list(cfg.get("inflation_range", [0.02, 0.04])),
            "sector_bias": cfg.get("sector_bias", {}),
        }
    return result


@app.get("/api/simulation/list")
def list_simulations(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    sims = db.query(Simulation).filter(
        Simulation.user_id == current_user.id
    ).order_by(Simulation.created_at.desc()).all()
    
    return {
        "simulations": [
            {
                "id": s.id,
                "life_mode": s.life_mode,
                "crisis_pack": s.crisis_pack,
                "current_quarter": s.current_quarter,
                "is_active": s.is_active,
                "created_at": s.created_at.isoformat(),
                "ended_at": s.ended_at.isoformat() if s.ended_at else None,
                "initial_net_worth": (s.initial_cash + s.initial_stocks_value + s.initial_gold) - (s.initial_debt or 0),
                "quarters_completed": s.current_quarter - 1,
            }
            for s in sims
        ]
    }


@app.post("/api/simulation/start")
def start_simulation(
    data: StartSimulation,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Create DB record
    engine = SimulationEngine(data.life_mode, data.crisis_pack, max_quarters=data.max_quarters)
    initial = engine.get_initial_state()
    initial["max_quarters"] = data.max_quarters
    portfolio = initial["initial_portfolio"]

    # Convert stock holdings dict to {ticker: shares} format
    initial_stocks_dict = {}
    for ticker, holding_info in portfolio.get("stock_holdings", {}).items():
        initial_stocks_dict[ticker] = holding_info["shares"]

    sim = Simulation(
        user_id=current_user.id,
        life_mode=data.life_mode,
        crisis_pack=data.crisis_pack,
        current_quarter=1,
        initial_salary=portfolio["salary"],
        initial_cash=portfolio["cash"],
        initial_stocks=initial_stocks_dict,
        initial_stocks_value=portfolio["stocks"],
        initial_gold=portfolio["gold"],
        initial_debt=portfolio["debt"],
        current_portfolio=portfolio,
    )
    # Store max_quarters in current_portfolio metadata
    if not sim.current_portfolio:
        sim.current_portfolio = {}
    sim.current_portfolio["_max_quarters"] = data.max_quarters
    db.add(sim)
    db.commit()
    db.refresh(sim)

    # Store engine in memory
    session_key = f"{current_user.id}_{sim.id}"
    active_simulations[session_key] = engine
    active_fraud_systems[session_key] = FraudDetectionSystem()

    return {
        "simulation_id": sim.id,
        "session_key": session_key,
        "initial_state": initial,
        "message": f"Simulation started: {data.life_mode} | Crisis: {data.crisis_pack}",
    }


def _restore_portfolio_from_db(sim_record, engine):
    """Restore portfolio state from database after server restart"""
    if not sim_record.current_portfolio:
        return  # No saved state, use default initialization
    
    portfolio_dict = sim_record.current_portfolio
    engine.portfolio.cash = portfolio_dict.get("cash", 0.0)
    engine.portfolio.gold_oz = portfolio_dict.get("gold_oz", 0.0)
    engine.portfolio.gold_price_per_oz = portfolio_dict.get("gold_price_per_oz", GOLD_PRICE_PER_OZ)
    engine.portfolio.debt = portfolio_dict.get("debt", 0.0)
    engine.portfolio.loans = portfolio_dict.get("loans", 0.0)
    engine.portfolio.other_investments = portfolio_dict.get("other_investments", 0.0)
    engine.portfolio.salary = portfolio_dict.get("salary", 0.0)
    
    # Restore stock holdings
    engine.portfolio.stock_holdings = {}
    for ticker, holding_info in portfolio_dict.get("stock_holdings", {}).items():
        engine.portfolio.stock_holdings[ticker] = StockHolding(
            ticker=ticker,
            shares=holding_info.get("shares", 0),
            avg_cost_per_share=holding_info.get("avg_cost", 0)
        )
    
    # Update prices
    for ticker, price in portfolio_dict.get("stock_prices", {}).items():
        engine.current_prices[ticker] = price
    
    engine.portfolio.stock_prices = dict(engine.current_prices)


@app.post("/api/simulation/process-quarter")
def process_quarter(
    req: ProcessQuarterRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    sim = db.query(Simulation).filter(
        Simulation.id == req.simulation_id,
        Simulation.user_id == current_user.id,
        Simulation.is_active == True,
    ).first()

    if not sim:
        raise HTTPException(status_code=404, detail="Simulation not found")

    session_key = f"{current_user.id}_{sim.id}"
    engine = active_simulations.get(session_key)

    # Restore engine if not in memory (server restart)
    if not engine:
        engine = SimulationEngine(sim.life_mode, sim.crisis_pack or "normal")
        # Restore portfolio from database
        _restore_portfolio_from_db(sim, engine)
        # Fast-forward to current quarter
        engine.total_quarter = sim.current_quarter
        # Restore calendar quarter (1-4) and year from total
        engine.quarter = ((sim.current_quarter - 1) % 4) + 1
        engine.year = engine.year + (sim.current_quarter - 1) // 4
        active_simulations[session_key] = engine

    fraud_system = active_fraud_systems.get(session_key, FraudDetectionSystem())
    active_fraud_systems[session_key] = fraud_system

    # Normalise actions — frontend may send raw dicts or Pydantic objects
    def _to_dict(a):
        if isinstance(a, dict):
            return a
        try:
            return a.model_dump()   # Pydantic v2
        except AttributeError:
            return a.dict()         # Pydantic v1
    actions = [_to_dict(a) for a in req.actions]
    
    # Filter actions based on difficulty level
    actions = filter_actions_by_difficulty(
        actions,
        current_user.experience_level,
        sim.current_quarter
    )

    # Process quarter
    result = engine.process_quarter(
        user_actions=actions,
        life_event_response=req.life_event_responses,
        fraud_action=req.fraud_action,
        grey_zone_action=req.grey_zone_action,
        scam_response=req.scam_response,
        quiz_answer=req.quiz_answer,
    )

    # result.to_dict() is the base; process_quarter already enriched it in engine.history
    result_dict = engine.history[-1] if engine.history else result.to_dict()

    # Generate balance sheet
    balance_sheet = generate_balance_sheet(result_dict, current_user.name, sim.life_mode)

    # Save transaction records for each action
    for i, action in enumerate(actions):
        transaction = Transaction(
            simulation_id=sim.id,
            quarter_number=engine.total_quarter,
            action=action.get("action", "hold"),
            asset_type=action.get("asset_type", ""),
            amount=action.get("amount", 0.0),
            price_at_transaction=engine.current_prices.get(action.get("ticker", "SPY")),
            is_ethical=not action.get("is_fraud", False),
            notes=f"{action.get('shares', '')} {action.get('ticker', '')}".strip(),
        )
        db.add(transaction)

    # Save quarter record
    qr = QuarterRecord(
        simulation_id=sim.id,
        quarter_number=engine.total_quarter,  # absolute (1-N), not calendar (1-4)
        year=result.year,
        cash=result.portfolio.cash,
        stocks_value=result.portfolio.stocks_value(),
        gold_value=result.portfolio.gold_value(),
        other_investments=result.portfolio.other_investments,
        total_assets=result.portfolio.total_assets,
        loans=result.portfolio.loans,
        total_debt=result.portfolio.total_liabilities,
        net_worth=result.portfolio.net_worth,
        quarterly_profit_loss=result.quarterly_pnl,
        salary_income=result.salary_received,
        tax_paid=result.tax_paid,
        market_events=result.market_events,
        life_events=result.life_events,
        fraud_events=result.fraud_events,
        market_sentiment=result.market_conditions.sentiment,
        inflation_rate=result.market_conditions.inflation_rate,
        interest_rate=result.market_conditions.interest_rate,
    )
    db.add(qr)

    # Update simulation with current portfolio state for restoration after restart
    sim.current_quarter = engine.total_quarter
    sim.current_portfolio = result.portfolio.to_dict()
    db.commit()

    # Check if max_quarters reached
    max_q = (sim.current_portfolio or {}).get("_max_quarters", 0)
    sim_ended = (max_q > 0 and engine.total_quarter > max_q)

    return {
        "quarter_result": result_dict,
        "balance_sheet": balance_sheet,
        "wealth_history": engine.get_wealth_history(),
        "simulation_ended": sim_ended,
        "total_quarter": engine.total_quarter,
        "max_quarters": max_q,
    }


@app.get("/api/simulation/{simulation_id}/behavioral-analytics")
def get_behavioral_analytics(
    simulation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Live mid-simulation behavioral profile using ML scorer on quarter history."""
    sim = db.query(Simulation).filter(
        Simulation.id == simulation_id,
        Simulation.user_id == current_user.id,
    ).first()
    if not sim:
        raise HTTPException(status_code=404, detail="Simulation not found")

    quarters = db.query(QuarterRecord).filter(
        QuarterRecord.simulation_id == simulation_id
    ).order_by(QuarterRecord.quarter_number).all()

    if not quarters:
        from ml_loader import _empty_report
        return {"report": _empty_report(), "quarters_analyzed": 0}

    # Build behavior_log from transaction history
    txns = db.query(Transaction).filter(
        Transaction.simulation_id == simulation_id
    ).order_by(Transaction.quarter_number.asc(), Transaction.id.asc()).all()

    # Group transactions by quarter, pick primary action per quarter
    qtr_actions: dict = {}
    for t in txns:
        q = t.quarter_number
        if q not in qtr_actions:
            qtr_actions[q] = t.action

    # Match to quarter sentiment
    qtr_sentiment = {q.quarter_number: q.market_sentiment for q in quarters}

    behavior_log = []
    for q_num, action in qtr_actions.items():
        behavior_log.append({
            "action": action,
            "raw_action": action,
            "market_sentiment": qtr_sentiment.get(q_num, "neutral"),
            "is_ethical": True,  # ethical violations tracked separately
            "quarter_pnl": next((q.quarterly_profit_loss for q in quarters if q.quarter_number == q_num), 0),
        })

    # Mark ethical violations
    for t in txns:
        if not t.is_ethical:
            for entry in behavior_log:
                if entry["action"] == t.action:
                    entry["is_ethical"] = False
                    break

    ml_report = score_investor_behavior(behavior_log)

    # Enrich with wealth trajectory
    wealth_data = [
        {"quarter": q.quarter_number, "net_worth": q.net_worth, "pnl": q.quarterly_profit_loss}
        for q in quarters
    ]
    initial_nw = (sim.initial_cash or 0) + (sim.initial_stocks_value or 0) + (sim.initial_gold or 0) - (sim.initial_debt or 0)
    final_nw = quarters[-1].net_worth if quarters else initial_nw
    total_return_pct = ((final_nw - initial_nw) / max(abs(initial_nw), 1)) * 100

    return {
        "report": ml_report,
        "quarters_analyzed": len(quarters),
        "wealth_trajectory": wealth_data,
        "total_return_pct": round(total_return_pct, 2),
        "initial_net_worth": round(initial_nw, 2),
        "current_net_worth": round(final_nw, 2),
    }


@app.get("/api/simulation/{simulation_id}/resume")
def resume_simulation(
    simulation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return the last quarter result + wealth history so Dashboard can restore its state."""
    sim = db.query(Simulation).filter(
        Simulation.id == simulation_id,
        Simulation.user_id == current_user.id,
    ).first()
    if not sim:
        raise HTTPException(status_code=404, detail="Simulation not found")

    quarters = db.query(QuarterRecord).filter(
        QuarterRecord.simulation_id == simulation_id
    ).order_by(QuarterRecord.quarter_number).all()

    if not quarters:
        # No quarters played yet — nothing to restore
        return {"quarter_result": None, "balance_sheet": None, "wealth_history": []}

    last = quarters[-1]

    # Rebuild a quarter_result dict matching what process_quarter returns
    quarter_result = {
        "quarter":        last.quarter_number,
        "year":           last.year,
        "net_worth":      last.net_worth,
        "cash":           last.cash,
        "stocks_value":   last.stocks_value,
        "gold_value":     last.gold_value,
        "total_assets":   last.total_assets,
        "total_debt":     last.total_debt,
        "quarterly_pnl":  last.quarterly_profit_loss,
        "salary_received": last.salary_income,
        "tax_paid":       last.tax_paid,
        "life_events":    last.life_events or [],
        "market_events":  last.market_events or [],
        "fraud_events":   last.fraud_events or [],
        "scam_events":    [],
        "achievements_earned": [],
        "rank_info":      None,
        "quiz":           None,
        "mentor_advice":  None,
        "news_feed":      [],
        "portfolio_metrics": {},
        "market_conditions": {
            "sentiment":      last.market_sentiment,
            "inflation_rate": last.inflation_rate,
            "interest_rate":  last.interest_rate,
            "stock_price_changes": {},
        },
    }

    # Rebuild wealth_history timeline
    wealth_history = [
        {
            "label":     f"Q{q.quarter_number} {q.year}",
            "net_worth": q.net_worth,
            "assets":    q.total_assets,
            "liabilities": q.total_debt,
            "pnl":       q.quarterly_profit_loss,
        }
        for q in quarters
    ]

    # Rebuild balance_sheet from last quarter record
    balance_sheet = generate_balance_sheet(quarter_result, current_user.name, sim.life_mode)

    return {
        "quarter_result":  quarter_result,
        "balance_sheet":   balance_sheet,
        "wealth_history":  wealth_history,
        "current_quarter": sim.current_quarter,
        "is_active":       sim.is_active,
    }


@app.get("/api/simulation/{simulation_id}/quarter-summary")
def get_quarter_summary(
    simulation_id: int,
    q: int = 0,  # 0 = latest
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return a rich summary for a specific quarter (or latest)."""
    sim = db.query(Simulation).filter(
        Simulation.id == simulation_id,
        Simulation.user_id == current_user.id,
    ).first()
    if not sim:
        raise HTTPException(status_code=404, detail="Simulation not found")

    quarters = db.query(QuarterRecord).filter(
        QuarterRecord.simulation_id == simulation_id
    ).order_by(QuarterRecord.quarter_number).all()

    if not quarters:
        return {"summary": None}

    # Pick requested quarter or latest
    if q > 0:
        rec = next((x for x in quarters if x.quarter_number == q), quarters[-1])
    else:
        rec = quarters[-1]

    prev = next((x for x in quarters if x.quarter_number == rec.quarter_number - 1), None)

    # Net worth change
    prev_nw  = prev.net_worth if prev else (sim.initial_cash + sim.initial_stocks_value + sim.initial_gold - sim.initial_debt)
    nw_delta = rec.net_worth - prev_nw
    nw_pct   = (nw_delta / max(abs(prev_nw), 1)) * 100

    # Cumulative return from start
    initial_nw = sim.initial_cash + sim.initial_stocks_value + sim.initial_gold - sim.initial_debt
    total_return = ((rec.net_worth - initial_nw) / max(abs(initial_nw), 1)) * 100

    # Build wealth timeline for sparkline
    timeline = [
        {"q": x.quarter_number, "nw": round(x.net_worth, 0), "pnl": round(x.quarterly_profit_loss, 0)}
        for x in quarters
    ]

    # Performance classification
    if nw_pct >= 10:   perf = "exceptional"
    elif nw_pct >= 4:  perf = "strong"
    elif nw_pct >= 0:  perf = "positive"
    elif nw_pct >= -4: perf = "slight_loss"
    else:              perf = "significant_loss"

    # Max quarters from stored metadata
    meta = sim.current_portfolio or {}
    max_q = meta.get("_max_quarters", 0)

    return {
        "summary": {
            "quarter": rec.quarter_number,
            "year": rec.year,
            "sentiment": rec.market_sentiment,
            # Portfolio snapshot
            "net_worth":   round(rec.net_worth, 2),
            "cash":        round(rec.cash, 2),
            "stocks_value":round(rec.stocks_value, 2),
            "gold_value":  round(rec.gold_value, 2),
            "total_assets":round(rec.total_assets, 2),
            "total_debt":  round(rec.total_debt, 2),
            # Quarter P&L
            "pnl":         round(nw_delta, 2),
            "pnl_pct":     round(nw_pct, 2),
            "performance": perf,
            # Cumulative
            "total_return_pct": round(total_return, 2),
            # Income / expenses
            "salary_income": round(rec.salary_income, 2),
            "tax_paid":      round(rec.tax_paid, 2),
            "net_income":    round(rec.salary_income - rec.tax_paid, 2),
            # Events this quarter
            "market_events": rec.market_events or [],
            "life_events":   rec.life_events or [],
            # Trend
            "timeline":    timeline,
            # Progress
            "quarters_played": len(quarters),
            "max_quarters": max_q,
            "quarters_remaining": max(0, max_q - len(quarters)) if max_q > 0 else None,
            # Previous quarter comparison
            "prev_net_worth": round(prev_nw, 2),
        }
    }


@app.get("/api/simulation/{simulation_id}/history")
def get_simulation_history(
    simulation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    sim = db.query(Simulation).filter(
        Simulation.id == simulation_id,
        Simulation.user_id == current_user.id,
    ).first()
    if not sim:
        raise HTTPException(status_code=404, detail="Not found")

    quarters = db.query(QuarterRecord).filter(
        QuarterRecord.simulation_id == simulation_id
    ).order_by(QuarterRecord.quarter_number).all()

    return {
        "simulation": {
            "id": sim.id,
            "life_mode": sim.life_mode,
            "crisis_pack": sim.crisis_pack,
            "current_quarter": sim.current_quarter,
        },
        "quarters": [
            {
                "quarter": q.quarter_number,
                "year": q.year,
                "net_worth": q.net_worth,
                "total_assets": q.total_assets,
                "total_debt": q.total_debt,
                "quarterly_pnl": q.quarterly_profit_loss,
                "sentiment": q.market_sentiment,
                "tax_paid": q.tax_paid,
                "life_events": q.life_events,
                "market_events": q.market_events,
            }
            for q in quarters
        ],
        "wealth_timeline": [
            {
                "label": f"Q{q.quarter_number} {q.year}",
                "net_worth": q.net_worth,
                "assets": q.total_assets,
                "liabilities": q.total_debt,
                "pnl": q.quarterly_profit_loss,
            }
            for q in quarters
        ],
    }


@app.post("/api/simulation/{simulation_id}/end")
def end_simulation(
    simulation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    sim = db.query(Simulation).filter(
        Simulation.id == simulation_id,
        Simulation.user_id == current_user.id,
        Simulation.is_active == True,
    ).first()
    if not sim:
        raise HTTPException(status_code=404, detail="Simulation not found")

    session_key = f"{current_user.id}_{sim.id}"
    engine = active_simulations.get(session_key)
    # Use engine's internal fraud system (where violations were actually tracked)
    # Fall back to active_fraud_systems if engine not in memory
    if engine and hasattr(engine, "_fraud_system"):
        fraud_system = engine._fraud_system
    else:
        fraud_system = active_fraud_systems.get(session_key, FraudDetectionSystem())

    # Generate personality report
    if engine:
        history = engine.get_wealth_history()
        metrics = engine.behavioral_metrics
    else:
        history = []
        metrics = {}

    # Build behavior_log for ML scorer — one entry per quarter
    # is_ethical tracks per-quarter: True unless that quarter had a fraud action
    behavior_log = []
    for h in engine.history if engine else []:
        raw_action = h.get("user_primary_action", "hold")
        # Normalise to buy/sell/hold/take_loan
        def _norm(a):
            if a in ('buy','buy_stocks','buy_gold','buy_crypto','buy_bond','buy_real_estate'): return 'buy'
            if a in ('sell','sell_stocks','sell_crypto','sell_gold'): return 'sell'
            if a == 'take_loan': return 'take_loan'
            return 'hold'
        behavior_log.append({
            "action": _norm(raw_action),
            "raw_action": raw_action,
            "market_sentiment": h.get("market_conditions", {}).get("sentiment", "neutral"),
            "is_ethical": len(h.get("fraud_events", [])) == 0,
            "quarter_pnl": h.get("quarterly_pnl", 0),
        })
    # score_investor_behavior uses behavior_model.pkl if loaded, else heuristic
    ml_report = score_investor_behavior(behavior_log)
    # generate_investor_personality_report for personality/description fields
    report = generate_investor_personality_report(metrics, history)
    # Merge ML behavioral scores into personality report
    report["panic_index"]      = ml_report.get("panic_index", 50)
    report["risk_appetite"]    = ml_report.get("risk_appetite", 50)
    report["discipline_score"] = ml_report.get("discipline_score", 50)
    report["behavioral_stats"] = ml_report.get("behavioral_stats", {})
    report["score_grades"]     = ml_report.get("score_grades", {})
    report["ml_investor_name"] = ml_report.get("investor_name", "")
    report["ml_description"]   = ml_report.get("description", "")
    report["ml_strengths"]     = ml_report.get("strengths", [])
    report["ml_weaknesses"]    = ml_report.get("weaknesses", [])
    report["ml_recommendations"] = ml_report.get("recommendations", [])
    tax_engine = TaxEngine()
    quarters = db.query(QuarterRecord).filter(QuarterRecord.simulation_id == simulation_id).all()
    total_tax = sum(q.tax_paid for q in quarters)
    total_income = sum(q.salary_income for q in quarters)
    tax_efficiency = tax_engine.calculate_tax_efficiency_score(total_tax, total_income)
    final_nw = quarters[-1].net_worth if quarters else 0
    
    # Calculate initial net worth from stored values
    initial_nw = sim.initial_cash + sim.initial_stocks_value + sim.initial_gold - sim.initial_debt

    # Save behavioral profile
    profile = BehavioralProfile(
        simulation_id=sim.id,
        user_id=current_user.id,
        panic_sell_count=metrics.get("panic_sell_count", 0),
        panic_buy_count=metrics.get("panic_buy_count", 0),
        leverage_usage_count=metrics.get("leverage_usage_count", 0),
        ethical_score=fraud_system.get_ethical_score(),
        tax_efficiency_score=tax_efficiency["score"],
        investor_personality=report["personality"],
        personality_description=report["description"],
        strengths=report["strengths"],
        weaknesses=report["weaknesses"],
        recommendations=report["recommendations"],
        final_net_worth=final_nw,
        total_quarters_played=len(quarters),
    )
    db.add(profile)

    # Add to leaderboard
    total_return = ((final_nw - initial_nw) / max(abs(initial_nw), 1)) * 100
    total_score = (
        (final_nw / 10000) * 0.4
        + total_return * 0.3
        + tax_efficiency["score"] * 0.15
        + fraud_system.get_ethical_score() * 0.15
    )

    lb = LeaderboardEntry(
        user_id=current_user.id,
        simulation_id=sim.id,
        username=current_user.name,
        life_mode=sim.life_mode,
        net_worth=final_nw,
        risk_adjusted_return=total_return,
        tax_efficiency_score=tax_efficiency["score"],
        ethical_score=fraud_system.get_ethical_score(),
        total_score=total_score,
        quarters_survived=len(quarters),
    )
    db.add(lb)

    sim.is_active = False
    sim.ended_at = datetime.datetime.utcnow()
    db.commit()

    # Cleanup memory
    active_simulations.pop(session_key, None)
    active_fraud_systems.pop(session_key, None)

    return {
        "message": "Simulation ended",
        "personality_report": report,
        "tax_efficiency": tax_efficiency,
        "final_stats": {
            "final_net_worth": final_nw,
            "initial_net_worth": initial_nw,
            "total_return_pct": round(total_return, 2),
            "quarters_played": len(quarters),
            "total_tax_paid": total_tax,
            "ethical_score": fraud_system.get_ethical_score(),
            "leaderboard_score": round(total_score, 2),
        },
    }


# ─── Simulation Report (for reloading ended sims) ─────────────────────────
@app.get("/api/simulation/{simulation_id}/report")
def get_simulation_report(
    simulation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Fetch saved report for an ended simulation (used on page reload)."""
    sim = db.query(Simulation).filter(
        Simulation.id == simulation_id,
        Simulation.user_id == current_user.id,
    ).first()
    if not sim:
        raise HTTPException(status_code=404, detail="Not found")

    profile = db.query(BehavioralProfile).filter(
        BehavioralProfile.simulation_id == simulation_id
    ).first()

    quarters = db.query(QuarterRecord).filter(
        QuarterRecord.simulation_id == simulation_id
    ).all()
    total_tax    = sum(q.tax_paid for q in quarters)
    total_income = sum(q.salary_income for q in quarters)
    final_nw     = quarters[-1].net_worth if quarters else 0
    initial_nw   = (sim.initial_cash or 0) + (sim.initial_stocks_value or 0) + (sim.initial_gold or 0) - (sim.initial_debt or 0)
    total_return = ((final_nw - initial_nw) / max(abs(initial_nw), 1)) * 100

    tax_engine   = TaxEngine()
    tax_eff      = tax_engine.calculate_tax_efficiency_score(total_tax, total_income)

    if profile:
        personality_report = {
            "personality":      profile.investor_personality,
            "description":      profile.personality_description,
            "strengths":        profile.strengths or [],
            "weaknesses":       profile.weaknesses or [],
            "recommendations":  profile.recommendations or [],
            "panic_index":      0,
            "risk_appetite":    0,
            "discipline_score": 0,
            "behavioral_stats": {},
            "score_grades":     {},
            "ml_investor_name": profile.investor_personality,
            "ml_description":   profile.personality_description,
            "ml_strengths":     profile.strengths or [],
            "ml_weaknesses":    profile.weaknesses or [],
            "ml_recommendations": profile.recommendations or [],
        }
    else:
        personality_report = {"personality": "No Data", "description": "Report not available."}

    return {
        "personality_report": personality_report,
        "tax_efficiency":     tax_eff,
        "final_stats": {
            "final_net_worth":  round(final_nw, 2),
            "initial_net_worth": round(initial_nw, 2),
            "total_return_pct": round(total_return, 2),
            "quarters_played":  len(quarters),
            "total_tax_paid":   round(total_tax, 2),
            "ethical_score":    profile.ethical_score if profile else 100,
        },
        "is_active": sim.is_active,
    }


# ─── Fraud Routes ──────────────────────────────────────────────────────────
@app.get("/api/fraud/actions")
def get_fraud_actions(current_user: User = Depends(get_current_user)):
    fd = FraudDetectionSystem()
    return {"fraud_actions": fd.get_all_fraud_actions()}


@app.get("/api/grey-zone/actions")
def get_grey_zone_actions(current_user: User = Depends(get_current_user)):
    fd = FraudDetectionSystem()
    return {"grey_zone_actions": fd.get_all_grey_zone_actions()}


# ─── Leaderboard Routes ────────────────────────────────────────────────────
@app.get("/api/leaderboard")
def get_leaderboard(
    limit: int = 20,
    life_mode: Optional[str] = None,
    db: Session = Depends(get_db),
):
    query = db.query(LeaderboardEntry)
    if life_mode:
        query = query.filter(LeaderboardEntry.life_mode == life_mode)
    entries = query.order_by(LeaderboardEntry.total_score.desc()).limit(limit).all()

    return {
        "leaderboard": [
            {
                "rank": i + 1,
                "username": e.username,
                "life_mode": e.life_mode.replace("_", " ").title(),
                "net_worth": e.net_worth,
                "risk_adjusted_return": e.risk_adjusted_return,
                "tax_efficiency_score": e.tax_efficiency_score,
                "ethical_score": e.ethical_score,
                "total_score": e.total_score,
                "quarters_survived": e.quarters_survived,
            }
            for i, e in enumerate(entries)
        ]
    }


# ─── Health Check ──────────────────────────────────────────────────────────


@app.get("/api/simulation/public")
def get_public_simulations(db: Session = Depends(get_db)):
    """Spectator mode — return summary of recent active simulations (no auth required)"""
    active_sims = db.query(Simulation).filter(
        Simulation.is_active == True
    ).order_by(Simulation.created_at.desc()).limit(20).all()

    results = []
    for sim in active_sims:
        user = db.query(User).filter(User.id == sim.user_id).first()
        last_qr = db.query(QuarterRecord).filter(
            QuarterRecord.simulation_id == sim.id
        ).order_by(QuarterRecord.id.desc()).first()

        net_worth = last_qr.net_worth if last_qr else (
            (sim.initial_cash or 0) + (sim.initial_stocks_value or 0)
        )
        initial_nw = (sim.initial_cash or 0) + (sim.initial_stocks_value or 0) - (sim.initial_debt or 0)
        total_return = ((net_worth - initial_nw) / max(abs(initial_nw), 1)) * 100 if initial_nw != 0 else 0

        results.append({
            "id": sim.id,
            "username": user.name if user else "Anonymous",
            "life_mode": sim.life_mode,
            "current_quarter": sim.current_quarter,
            "net_worth": round(net_worth, 0),
            "initial_net_worth": round(initial_nw, 0),
            "total_return": round(total_return, 2),
            "is_active": sim.is_active,
            "sentiment": last_qr.market_sentiment if last_qr else "neutral",
            "last_action": None,
        })

    return {"simulations": results}

@app.get("/api/health")
def health():
    return {"status": "ok", "version": "1.0.0", "service": "Finance Bandersnatch"}


@app.get("/api/simulation/{simulation_id}/stocks")
def get_live_stocks(
    simulation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return current prices + full live portfolio balances (cash, gold, debt, crypto)."""
    sim = db.query(Simulation).filter(
        Simulation.id == simulation_id,
        Simulation.user_id == current_user.id,
    ).first()
    if not sim:
        raise HTTPException(status_code=404, detail="Simulation not found")

    session_key = f"{current_user.id}_{sim.id}"
    engine = active_simulations.get(session_key)

    from simulation_engine import STOCK_UNIVERSE
    if engine:
        pf = engine.portfolio
        prices = engine.current_prices
        gold_price = engine.current_gold_price

        stock_holdings = {
            t: {
                "shares": h.shares,
                "avg_cost": h.avg_cost_per_share,
                "current_price": prices.get(t, h.avg_cost_per_share),
                "current_value": h.shares * prices.get(t, h.avg_cost_per_share),
                "unrealized_gain": h.shares * (prices.get(t, h.avg_cost_per_share) - h.avg_cost_per_share),
                "name": h.name,
                "sector": h.sector,
            }
            for t, h in pf.stock_holdings.items()
            if h.shares > 0
        }

        crypto_holdings = {}
        for sym, ch in (pf.crypto_holdings or {}).items():
            cp = pf.crypto_prices.get(sym, 0)
            crypto_holdings[sym] = {
                **ch,
                "current_price": cp,
                "current_value": ch.get("coins", 0) * cp,
                "unrealized_gain": ch.get("coins", 0) * (cp - ch.get("avg_cost", cp)),
            }

        return {
            "cash":            round(pf.cash, 2),
            "gold_oz":         round(pf.gold_oz, 4),
            "loans":           round(pf.loans, 2),
            "debt":            round(pf.debt, 2),
            "drip_enabled":    pf.drip_enabled,
            "stock_prices":    {t: round(p, 2) for t, p in prices.items()},
            "gold_price_per_oz": round(gold_price, 2),
            "crypto_prices":   {t: round(v, 6) for t, v in pf.crypto_prices.items()},
            "holdings":        stock_holdings,
            "crypto_holdings": crypto_holdings,
            "bond_holdings":   pf.bond_holdings or [],
            "real_estate":     pf.real_estate   or [],
            "stock_universe": {
                t: {**info, "current_price": round(prices.get(t, info["base_price"]), 2)}
                for t, info in STOCK_UNIVERSE.items()
            },
        }
    else:
        prices = {t: info["base_price"] for t, info in STOCK_UNIVERSE.items()}
        return {
            "cash": 0, "gold_oz": 0, "loans": 0, "debt": 0, "drip_enabled": False,
            "stock_prices":    {t: round(p, 2) for t, p in prices.items()},
            "gold_price_per_oz": 1950.0,
            "crypto_prices":   {},
            "holdings":        {},
            "crypto_holdings": {},
            "bond_holdings":   [],
            "real_estate":     [],
            "stock_universe": {
                t: {**info, "current_price": round(prices.get(t, info["base_price"]), 2)}
                for t, info in STOCK_UNIVERSE.items()
            },
        }


@app.get("/api/simulation/{simulation_id}/transactions")
def get_transactions(
    simulation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Full transaction log for a simulation."""
    sim = db.query(Simulation).filter(
        Simulation.id == simulation_id,
        Simulation.user_id == current_user.id,
    ).first()
    if not sim:
        raise HTTPException(status_code=404, detail="Simulation not found")

    txns = (
        db.query(Transaction)
        .filter(Transaction.simulation_id == simulation_id)
        .order_by(Transaction.quarter_number.asc(), Transaction.id.asc())
        .all()
    )
    return {
        "transactions": [
            {
                "id":         t.id,
                "quarter":    t.quarter_number,
                "action":     t.action,
                "asset_type": t.asset_type,
                "amount":     t.amount,
                "price":      t.price_at_transaction,
                "is_ethical": t.is_ethical,
                "tax":        t.tax_implications,
                "notes":      t.notes,
            }
            for t in txns
        ]
    }


@app.post("/api/simulation/{simulation_id}/restart")
def restart_simulation(
    simulation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Clone a simulation — same life_mode + crisis_pack, fresh engine."""
    old_sim = db.query(Simulation).filter(
        Simulation.id == simulation_id,
        Simulation.user_id == current_user.id,
    ).first()
    if not old_sim:
        raise HTTPException(status_code=404, detail="Simulation not found")

    from simulation_engine import SimulationEngine
    # Preserve max_quarters from original simulation
    old_meta = old_sim.current_portfolio or {}
    old_max_q = old_meta.get("_max_quarters", 0)
    engine = SimulationEngine(old_sim.life_mode, old_sim.crisis_pack or "normal", max_quarters=old_max_q)
    init = engine.get_initial_state()
    init["max_quarters"] = old_max_q
    portfolio = init["initial_portfolio"]

    initial_stocks_dict = {
        ticker: info["shares"]
        for ticker, info in portfolio.get("stock_holdings", {}).items()
    }

    restart_portfolio = dict(portfolio)
    restart_portfolio["_max_quarters"] = old_max_q

    new_sim = Simulation(
        user_id        = current_user.id,
        life_mode      = old_sim.life_mode,
        crisis_pack    = old_sim.crisis_pack,
        current_quarter= 1,
        initial_salary = portfolio["salary"],
        initial_cash   = portfolio["cash"],
        initial_stocks = initial_stocks_dict,
        initial_stocks_value = portfolio["stocks"],
        initial_gold   = portfolio["gold"],
        initial_debt   = portfolio["debt"],
        current_portfolio = restart_portfolio,
        is_active      = True,
    )
    db.add(new_sim)
    db.commit()
    db.refresh(new_sim)

    new_key = f"{current_user.id}_{new_sim.id}"
    active_simulations[new_key] = engine
    active_fraud_systems[new_key] = FraudDetectionSystem()

    return {
        "simulation_id": new_sim.id,
        "session_key":   new_key,
        "life_mode":     new_sim.life_mode,
        "crisis_pack":   new_sim.crisis_pack,
        "initial_state": init,
        "message": f"New simulation #{new_sim.id} started",
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
