"""
Finance Bandersnatch v4 — Achievement & Progression System
"""
from dataclasses import dataclass
from typing import Optional

ACHIEVEMENTS = {
    # Wealth milestones
    "first_100k":    {"title": "💰 Centimillionaire Jr.",  "desc": "Net worth reaches $100,000",       "xp": 100, "category": "wealth"},
    "first_500k":    {"title": "🏆 Half a Million",        "desc": "Net worth reaches $500,000",       "xp": 250, "category": "wealth"},
    "first_million": {"title": "👑 Millionaire",           "desc": "Net worth reaches $1,000,000",     "xp": 500, "category": "wealth"},
    "debt_free":     {"title": "⛓️ Unchained",             "desc": "Cleared all debt",                 "xp": 200, "category": "discipline"},
    "zero_cash_hero":{"title": "🎯 All In",                "desc": "Invested 95%+ of portfolio",       "xp": 75,  "category": "risk"},
    # Survival
    "crash_survivor":{"title": "🌊 Crash Survivor",        "desc": "Held through a market crash",      "xp": 150, "category": "discipline"},
    "triple_crash":  {"title": "🦾 Iron Stomach",          "desc": "Survived 3 crashes without panic", "xp": 300, "category": "discipline"},
    "bear_holder":   {"title": "🐻 Bear Whisperer",        "desc": "Never panic sold in a bear market","xp": 200, "category": "discipline"},
    # Trading
    "first_profit":  {"title": "📈 First Blood",           "desc": "First profitable quarter",         "xp": 50,  "category": "trading"},
    "ten_up":        {"title": "🔥 10 in a Row",           "desc": "10 consecutive profitable quarters","xp": 400, "category": "trading"},
    "diversified":   {"title": "🌐 Diversified",           "desc": "Hold 5+ different assets",         "xp": 100, "category": "strategy"},
    "crypto_degen":  {"title": "🎰 Crypto Degen",          "desc": "Hold 3+ crypto assets at once",    "xp": 75,  "category": "crypto"},
    "property_owner":{"title": "🏠 Landlord",              "desc": "Own your first real estate",       "xp": 150, "category": "real_estate"},
    "options_trader":{"title": "📊 Options Shark",         "desc": "Execute your first options trade", "xp": 100, "category": "trading"},
    # Scam awareness
    "scam_dodger":   {"title": "🛡️ Scam Dodger",           "desc": "Avoided your first scam",          "xp": 100, "category": "awareness"},
    "untouchable":   {"title": "🧠 Untouchable",           "desc": "Avoided 5 scams in a row",         "xp": 300, "category": "awareness"},
    # Lifestyle
    "family_man":    {"title": "👨‍👩‍👧 Provider",             "desc": "Married with kids — still profitable", "xp": 150, "category": "life"},
    "education_roi": {"title": "🎓 Education Paid Off",    "desc": "Got promoted after investing in education", "xp": 125, "category": "life"},
    # Special
    "tax_efficient": {"title": "🧾 Tax Ninja",            "desc": "Tax efficiency score A or higher",  "xp": 175, "category": "strategy"},
    "ethical_angel": {"title": "😇 Clean Hands",          "desc": "Completed sim with zero fraud",     "xp": 200, "category": "ethics"},
    "shadow_lord":   {"title": "🌑 Shadow Lord",           "desc": "Used 5+ grey-zone actions",        "xp": 50,  "category": "ethics"},
    "long_game":     {"title": "⏰ Long Game",             "desc": "Played 20+ quarters",              "xp": 200, "category": "endurance"},
    "bond_king":     {"title": "📜 Bond King",             "desc": "Hold $100K+ in bonds",             "xp": 125, "category": "strategy"},
    "comeback_kid":  {"title": "⚡ Comeback Kid",          "desc": "Recovered $50K+ after a crash",    "xp": 250, "category": "discipline"},
    "news_reader":   {"title": "📰 Well-Read Investor",   "desc": "Read 20+ quarter explanations",     "xp": 75,  "category": "education"},
    "perfect_score": {"title": "🏅 Pristine Record",      "desc": "Scam awareness 100%, zero fraud, positive return", "xp": 1000, "category": "master"},
}

INVESTOR_RANKS = [
    {"name": "Paper Trader",    "min_xp": 0,    "icon": "📄", "perks": []},
    {"name": "Junior Analyst",  "min_xp": 200,  "icon": "📊", "perks": ["Unlock bonds market"]},
    {"name": "Portfolio Mgr",   "min_xp": 500,  "icon": "💼", "perks": ["Unlock options trading"]},
    {"name": "Fund Manager",    "min_xp": 1000, "icon": "🏦", "perks": ["Unlock crypto assets", "Better loan rates"]},
    {"name": "Hedge Fund Boss", "min_xp": 2000, "icon": "🦈", "perks": ["Unlock short selling", "Access to IPOs"]},
    {"name": "Market Legend",   "min_xp": 4000, "icon": "👑", "perks": ["All features", "Legendary badge"]},
]


def check_achievements(
    metrics: dict,
    portfolio_dict: dict,
    history: list,
    already_earned: list,
    quarter: int,
    scam_stats: dict = None,
    fraud_violations: int = 0,
) -> list:
    """Check all achievements and return newly earned ones"""
    new_achievements = []
    earned_ids = set(already_earned)

    nw = portfolio_dict.get("net_worth", portfolio_dict.get("total_assets", 0) - portfolio_dict.get("total_liabilities", 0))
    total_debt = portfolio_dict.get("loans", 0) + portfolio_dict.get("debt", 0)
    cash = portfolio_dict.get("cash", 0)
    total_assets = portfolio_dict.get("total_assets", nw)

    def earn(ach_id):
        if ach_id not in earned_ids and ach_id in ACHIEVEMENTS:
            earned_ids.add(ach_id)
            new_achievements.append({**ACHIEVEMENTS[ach_id], "id": ach_id, "earned_quarter": quarter})

    # Wealth milestones
    if nw >= 100_000: earn("first_100k")
    if nw >= 500_000: earn("first_500k")
    if nw >= 1_000_000: earn("first_million")
    if total_debt <= 0 and nw > 0: earn("debt_free")

    # Investment ratio
    invested = total_assets - cash
    if total_assets > 0 and (invested / total_assets) >= 0.95: earn("zero_cash_hero")

    # Crash metrics
    crash_reactions = metrics.get("crash_reactions", [])
    if "held" in crash_reactions: earn("crash_survivor")
    if crash_reactions.count("held") >= 3 and crash_reactions.count("sold") == 0: earn("triple_crash")

    # Consecutive profitable quarters
    if len(history) >= 10 and all(h.get("quarterly_pnl", 0) > 0 for h in history[-10:]): earn("ten_up")
    if len(history) >= 1 and history[-1].get("quarterly_pnl", 0) > 0: earn("first_profit")

    # Portfolio diversity
    holdings = portfolio_dict.get("stock_holdings", {})
    crypto_holdings = portfolio_dict.get("crypto_holdings", {})
    bonds = portfolio_dict.get("bond_holdings", [])
    real_estate = portfolio_dict.get("real_estate", [])
    asset_types = len([x for x in [holdings, crypto_holdings, bonds, real_estate, portfolio_dict.get("gold_oz", 0) > 0] if x])
    if asset_types >= 5: earn("diversified")
    if len(crypto_holdings) >= 3: earn("crypto_degen")
    if len(real_estate) >= 1: earn("property_owner")

    # Options
    if metrics.get("options_traded", 0) >= 1: earn("options_trader")

    # Scam awareness
    if scam_stats:
        if scam_stats.get("scams_avoided", 0) >= 1: earn("scam_dodger")
        if scam_stats.get("scams_avoided", 0) >= 5 and scam_stats.get("scams_fell_for", 0) == 0: earn("untouchable")

    # Quarters played
    if quarter >= 20: earn("long_game")

    # Bonds
    bond_total = sum(b.get("face_value", 0) for b in bonds) if isinstance(bonds, list) else 0
    if bond_total >= 100_000: earn("bond_king")

    # Ethics
    if fraud_violations == 0 and quarter >= 8: earn("ethical_angel")
    if fraud_violations >= 5: earn("shadow_lord")

    # Comeback
    if len(history) >= 4:
        crashed = any(h.get("quarterly_pnl", 0) < -20000 for h in history[-4:])
        recovered = any(h.get("quarterly_pnl", 0) > 50000 for h in history[-2:])
        if crashed and recovered: earn("comeback_kid")

    # Perfect score
    if (scam_stats and scam_stats.get("score", 0) == 100
            and fraud_violations == 0
            and nw > 0
            and len(history) >= 4):
        earn("perfect_score")

    return new_achievements


def get_rank(total_xp: int) -> dict:
    current = INVESTOR_RANKS[0]
    for rank in INVESTOR_RANKS:
        if total_xp >= rank["min_xp"]:
            current = rank
    idx = INVESTOR_RANKS.index(current)
    next_rank = INVESTOR_RANKS[idx + 1] if idx + 1 < len(INVESTOR_RANKS) else None
    return {
        "current": current,
        "next": next_rank,
        "xp": total_xp,
        "xp_to_next": (next_rank["min_xp"] - total_xp) if next_rank else 0,
        "progress_pct": min(100, ((total_xp - current["min_xp"]) / max(1, (next_rank["min_xp"] - current["min_xp"]))) * 100) if next_rank else 100,
    }
