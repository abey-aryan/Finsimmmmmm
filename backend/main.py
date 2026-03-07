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
from simulation_engine import SimulationEngine, LIFE_MODE_CONFIG, CRISIS_PACK_CONFIG
from balance_sheet import generate_balance_sheet, generate_investor_personality_report
from fraud_detection import FraudDetectionSystem, FRAUD_ACTIONS
from tax_engine import TaxEngine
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
    allow_origins=["http://localhost:3000", "http://localhost:3001"],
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


class UserAction(BaseModel):
    action: str        # buy | sell | hold | take_loan | repay_debt
    asset_type: str    # stocks | gold | other | debt
    amount: float = 0.0
    is_fraud: bool = False


class ProcessQuarterRequest(BaseModel):
    simulation_id: int
    actions: list[UserAction] = []
    life_event_responses: dict = {}
    fraud_action: Optional[dict] = None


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


# ─── Simulation Routes ─────────────────────────────────────────────────────
@app.get("/api/simulation/life-modes")
def get_life_modes():
    return {
        mode.value: {
            "name": mode.value.replace("_", " ").title(),
            **{k: v for k, v in cfg.items() if k != "tax_bracket"},
        }
        for mode, cfg in LIFE_MODE_CONFIG.items()
    }


@app.get("/api/simulation/crisis-packs")
def get_crisis_packs():
    return {
        pack.value: cfg
        for pack, cfg in CRISIS_PACK_CONFIG.items()
    }


@app.post("/api/simulation/start")
def start_simulation(
    data: StartSimulation,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Create DB record
    engine = SimulationEngine(data.life_mode, data.crisis_pack)
    initial = engine.get_initial_state()
    portfolio = initial["initial_portfolio"]

    sim = Simulation(
        user_id=current_user.id,
        life_mode=data.life_mode,
        crisis_pack=data.crisis_pack,
        current_quarter=1,
        initial_salary=portfolio["salary"],
        initial_cash=portfolio["cash"],
        initial_stocks=portfolio["stocks"],
        initial_gold=portfolio["gold"],
        initial_debt=portfolio["debt"],
    )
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
        # Fast-forward to current quarter
        engine.quarter = sim.current_quarter
        active_simulations[session_key] = engine

    fraud_system = active_fraud_systems.get(session_key, FraudDetectionSystem())
    active_fraud_systems[session_key] = fraud_system

    # Convert actions
    actions = [a.dict() for a in req.actions]

    # Process quarter
    result = engine.process_quarter(
        user_actions=actions,
        life_event_response=req.life_event_responses,
        fraud_action=req.fraud_action,
    )

    result_dict = result.to_dict()

    # Generate balance sheet
    balance_sheet = generate_balance_sheet(result_dict, current_user.name, sim.life_mode)

    # Save quarter record
    qr = QuarterRecord(
        simulation_id=sim.id,
        quarter_number=result.quarter,
        year=result.year,
        cash=result.portfolio.cash,
        stocks_value=result.portfolio.stocks,
        gold_value=result.portfolio.gold,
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

    # Update simulation quarter
    sim.current_quarter = engine.quarter
    db.commit()

    return {
        "quarter_result": result_dict,
        "balance_sheet": balance_sheet,
        "wealth_history": engine.get_wealth_history(),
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
    fraud_system = active_fraud_systems.get(session_key, FraudDetectionSystem())

    # Generate personality report
    if engine:
        history = engine.get_wealth_history()
        metrics = engine.behavioral_metrics
    else:
        history = []
        metrics = {}

    report = generate_investor_personality_report(metrics, history)
    tax_engine = TaxEngine()
    quarters = db.query(QuarterRecord).filter(QuarterRecord.simulation_id == simulation_id).all()
    total_tax = sum(q.tax_paid for q in quarters)
    total_income = sum(q.salary_income for q in quarters)
    tax_efficiency = tax_engine.calculate_tax_efficiency_score(total_tax, total_income)
    final_nw = quarters[-1].net_worth if quarters else 0
    initial_nw = sim.initial_cash + sim.initial_stocks + sim.initial_gold - sim.initial_debt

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


# ─── Fraud Routes ──────────────────────────────────────────────────────────
@app.get("/api/fraud/actions")
def get_fraud_actions(current_user: User = Depends(get_current_user)):
    fd = FraudDetectionSystem()
    return {"fraud_actions": fd.get_all_fraud_actions()}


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
@app.get("/api/health")
def health():
    return {"status": "ok", "version": "1.0.0", "service": "Finance Bandersnatch"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
