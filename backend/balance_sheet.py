"""
Finance Bandersnatch - Balance Sheet Generator
Generates formatted balance sheets and financial reports
"""

from typing import Optional
import datetime


def generate_balance_sheet(quarter_data: dict, user_name: str, life_mode: str) -> dict:
    """Generate a complete formatted balance sheet from quarter data"""
    portfolio = quarter_data.get("portfolio", {})
    market = quarter_data.get("market_conditions", {})
    q = quarter_data.get("quarter", 1)
    year = quarter_data.get("year", 2024)

    # Asset section
    cash = portfolio.get("cash", 0)
    stocks = portfolio.get("stocks", 0)
    gold = portfolio.get("gold", 0)
    other = portfolio.get("other_investments", 0)
    total_assets = cash + stocks + gold + other

    # Liability section
    loans = portfolio.get("loans", 0)
    debt = portfolio.get("debt", 0)
    total_liabilities = loans + debt

    # Key metrics
    net_worth = total_assets - total_liabilities
    prev_nw = quarter_data.get("previous_net_worth", net_worth)
    quarterly_pnl = quarter_data.get("quarterly_pnl", 0)
    tax_paid = quarter_data.get("tax_paid", 0)
    salary = quarter_data.get("salary_received", 0)

    # Asset allocation percentages
    alloc = {}
    if total_assets > 0:
        alloc["cash_pct"] = (cash / total_assets) * 100
        alloc["stocks_pct"] = (stocks / total_assets) * 100
        alloc["gold_pct"] = (gold / total_assets) * 100
        alloc["other_pct"] = (other / total_assets) * 100
    else:
        alloc = {"cash_pct": 0, "stocks_pct": 0, "gold_pct": 0, "other_pct": 0}

    # Solvency ratios
    debt_to_asset = total_liabilities / total_assets if total_assets > 0 else 0
    liquidity_ratio = cash / total_liabilities if total_liabilities > 0 else 999

    # Market context
    market_sentiment = market.get("sentiment", "neutral")
    inflation_rate = market.get("inflation_rate", 0.02)
    interest_rate = market.get("interest_rate", 0.05)
    stock_return = market.get("stock_return", 0)
    gold_return = market.get("gold_return", 0)

    # Rating
    rating = _calculate_financial_rating(
        net_worth, debt_to_asset, liquidity_ratio, quarterly_pnl
    )

    # Alerts
    alerts = []
    if debt_to_asset > 0.7:
        alerts.append({
            "type": "danger",
            "icon": "🚨",
            "message": f"Debt-to-Asset ratio is {debt_to_asset:.1%} — dangerously high. Risk of insolvency.",
        })
    if cash < 5000:
        alerts.append({
            "type": "warning",
            "icon": "⚠️",
            "message": "Cash reserves critically low. One emergency could be catastrophic.",
        })
    if quarterly_pnl < 0:
        alerts.append({
            "type": "info",
            "icon": "📉",
            "message": f"Net worth declined by ${abs(quarterly_pnl):,.0f} this quarter.",
        })
    if quarterly_pnl > net_worth * 0.1:
        alerts.append({
            "type": "success",
            "icon": "🎉",
            "message": f"Exceptional quarter! Net worth grew by {(quarterly_pnl/max(abs(prev_nw),1))*100:.1f}%.",
        })

    return {
        "header": {
            "title": "QUARTERLY BALANCE SHEET",
            "user_name": user_name,
            "life_mode": life_mode.replace("_", " ").title(),
            "period": f"Q{q} {year}",
            "generated_at": datetime.datetime.utcnow().isoformat(),
        },
        "assets": {
            "cash": round(cash, 2),
            "stocks": round(stocks, 2),
            "gold": round(gold, 2),
            "other_investments": round(other, 2),
            "total_assets": round(total_assets, 2),
            "allocation": {k: round(v, 1) for k, v in alloc.items()},
        },
        "liabilities": {
            "loans": round(loans, 2),
            "long_term_debt": round(debt, 2),
            "total_liabilities": round(total_liabilities, 2),
        },
        "metrics": {
            "net_worth": round(net_worth, 2),
            "quarterly_pnl": round(quarterly_pnl, 2),
            "quarterly_pnl_pct": round(
                (quarterly_pnl / max(abs(prev_nw), 1)) * 100, 2
            ),
            "salary_income": round(salary, 2),
            "tax_paid": round(tax_paid, 2),
            "after_tax_income": round(salary - tax_paid, 2),
            "debt_to_asset_ratio": round(debt_to_asset, 4),
            "liquidity_ratio": round(min(liquidity_ratio, 99), 4),
        },
        "market_context": {
            "sentiment": market_sentiment,
            "inflation_rate": round(inflation_rate * 100, 2),
            "interest_rate": round(interest_rate * 100, 2),
            "stock_market_return": round(stock_return * 100, 2),
            "gold_return": round(gold_return * 100, 2),
        },
        "events_summary": {
            "market_events": quarter_data.get("market_events", []),
            "life_events": quarter_data.get("life_events", []),
            "fraud_events": quarter_data.get("fraud_events", []),
        },
        "rating": rating,
        "alerts": alerts,
    }


def _calculate_financial_rating(
    net_worth: float,
    debt_ratio: float,
    liquidity: float,
    pnl: float,
) -> dict:
    """Financial health rating system"""
    score = 50  # Base score

    # Net worth contribution
    if net_worth > 1_000_000:
        score += 25
    elif net_worth > 500_000:
        score += 20
    elif net_worth > 100_000:
        score += 15
    elif net_worth > 0:
        score += 5
    else:
        score -= 20

    # Debt ratio
    if debt_ratio < 0.2:
        score += 15
    elif debt_ratio < 0.4:
        score += 8
    elif debt_ratio > 0.7:
        score -= 20
    elif debt_ratio > 0.5:
        score -= 10

    # Liquidity
    if liquidity > 3:
        score += 10
    elif liquidity > 1:
        score += 5
    elif liquidity < 0.5:
        score -= 15

    # PnL momentum
    if pnl > 0:
        score += 5
    else:
        score -= 5

    score = max(0, min(100, score))

    if score >= 85:
        grade = "A+"
        label = "Exceptional"
        color = "#00ff88"
    elif score >= 75:
        grade = "A"
        label = "Strong"
        color = "#22c55e"
    elif score >= 65:
        grade = "B"
        label = "Good"
        color = "#84cc16"
    elif score >= 55:
        grade = "C"
        label = "Fair"
        color = "#eab308"
    elif score >= 40:
        grade = "D"
        label = "Struggling"
        color = "#f97316"
    else:
        grade = "F"
        label = "Critical"
        color = "#ef4444"

    return {
        "score": score,
        "grade": grade,
        "label": label,
        "color": color,
    }


def generate_investor_personality_report(behavioral_metrics: dict, history: list) -> dict:
    """Generate end-of-simulation investor personality profile"""
    panic_sells   = behavioral_metrics.get("panic_sell_count", 0)
    fomo_buys     = behavioral_metrics.get("panic_buy_count", 0)
    leverage      = behavioral_metrics.get("leverage_usage_count", 0)
    violations    = behavioral_metrics.get("ethical_violations", 0)
    disc_holds    = behavioral_metrics.get("disciplined_hold_count", 0)
    crash_reactions = behavioral_metrics.get("crash_reactions", [])

    total_quarters = len(history)
    crash_held = crash_reactions.count("held") + disc_holds  # combine both sources
    crash_sold = crash_reactions.count("sold")

    # ── Score each archetype from all available behavioral signals ────────
    # Uses both crash_reactions (from process_quarter) AND explicit counters
    n_decisions = max(total_quarters, 1)

    scores = {
        "Emotional Whiplash Trader": panic_sells * 18 + fomo_buys * 15,
        "Nervous Saver":            panic_sells * 22 + max(0, 3 - leverage) * 4,
        "Reckless Risk-Taker":      leverage * 18 + violations * 20,
        "Warren Buffett Disciple":  (
            crash_held * 20
            + max(0, 1 - panic_sells) * 15
            + max(0, 2 - fomo_buys) * 8
            + max(0, 1 - leverage) * 8
            + max(0, 1 - violations) * 10
        ),
        "Shadow Operator":          violations * 25 + leverage * 8,
        "Balanced Strategist":      (
            max(0, 2 - panic_sells) * 10
            + max(0, 2 - fomo_buys) * 8
            + max(0, 2 - leverage) * 6
            + max(0, 1 - violations) * 8
        ),
    }

    # Hard overrides for extreme behavior
    if violations > 2:
        personality = "Shadow Operator"
    elif panic_sells > 3 and fomo_buys > 3:
        personality = "Emotional Whiplash Trader"
    elif panic_sells > 3 and leverage == 0:
        personality = "Nervous Saver"
    elif leverage > 3 and violations > 0:
        personality = "Reckless Risk-Taker"
    else:
        personality = max(scores, key=scores.get)

    ARCHETYPES = {
        "Emotional Whiplash Trader": {
            "description": "You react to every market move with extremes — selling in fear and buying in greed. Markets punish emotional investors heavily over time.",
            "strengths": ["High engagement", "Decisive action"],
            "weaknesses": ["Chases highs", "Panic sells lows", "High transaction costs"],
            "recommendations": [
                "Implement a 48-hour rule before any trade decision",
                "Automate investments with dollar-cost averaging",
                "Read 'The Psychology of Money' by Morgan Housel",
            ],
        },
        "Nervous Saver": {
            "description": "You flee at the first sign of trouble, missing recovery gains. Your caution preserves capital but leaves significant returns on the table.",
            "strengths": ["Preserves capital", "Avoids catastrophic losses"],
            "weaknesses": ["Misses recoveries", "Low long-term returns", "Cash drag"],
            "recommendations": [
                "Keep a 'never sell' emergency fund separate from investments",
                "Study historical market recoveries — every crash recovered",
                "Consider target-date funds to automate rebalancing",
            ],
        },
        "Reckless Risk-Taker": {
            "description": "Heavy leverage, grey-area decisions, maximum exposure. You might win big once — but the math says you'll eventually blow up.",
            "strengths": ["High upside potential", "Bold conviction"],
            "weaknesses": ["Overleveraged", "Ethical blind spots", "One bad event = catastrophe"],
            "recommendations": [
                "Limit leverage to 1.5x maximum",
                "Separate ethical risks from financial risks",
                "Study the LTCM collapse as a warning about leverage",
            ],
        },
        "Warren Buffett Disciple": {
            "description": "You held through crashes, avoided panic, and stayed disciplined. This is the hardest and most rewarding investor behavior. Compounding will reward you enormously.",
            "strengths": ["Emotionally disciplined", "Long-term oriented", "Low costs"],
            "weaknesses": ["May underperform in momentum markets", "Slow to cut losers"],
            "recommendations": [
                "Continue holding diversified index funds through all cycles",
                "Increase equity allocation if time horizon > 10 years",
                "Consider a small value tilt for additional expected return",
            ],
        },
        "Shadow Operator": {
            "description": "You found the grey areas and pushed them. Short-term gains came with long-term legal and reputational risk. The financial system has a long memory.",
            "strengths": ["Creative problem solver", "Tax minimization instinct"],
            "weaknesses": ["Legal exposure", "Reputational risk", "IRS scrutiny"],
            "recommendations": [
                "Consult a licensed CPA for legitimate tax optimization",
                "Understand tax avoidance (legal) vs tax evasion (criminal)",
                "Consider the reputational cost of financial shortcuts",
            ],
        },
        "Balanced Strategist": {
            "description": "You maintained reasonable balance across risk, return, and ethics. Consistent, disciplined investing compounds into real wealth over time.",
            "strengths": ["Balanced approach", "Consistent behavior", "Moderate risk awareness"],
            "weaknesses": ["Could optimize returns further", "Diversification could improve"],
            "recommendations": [
                "Fine-tune asset allocation for your time horizon",
                "Explore tax-loss harvesting for efficiency gains",
                "Consider adding international diversification",
            ],
        },
    }

    archetype = ARCHETYPES.get(personality, ARCHETYPES["Balanced Strategist"])
    description    = archetype["description"]
    strengths      = archetype["strengths"]
    weaknesses     = archetype["weaknesses"]
    recommendations = archetype["recommendations"]

    # Final net worth
    final_nw = history[-1]["net_worth"] if history else 0
    initial_nw = history[0]["net_worth"] if history else 0
    total_return = ((final_nw - initial_nw) / max(abs(initial_nw), 1)) * 100

    return {
        "personality": personality,
        "description": description,
        "strengths": strengths,
        "weaknesses": weaknesses,
        "recommendations": recommendations,
        "stats": {
            "total_quarters": total_quarters,
            "panic_sells": panic_sells,
            "fomo_buys": fomo_buys,
            "leverage_instances": leverage,
            "ethical_violations": violations,
            "crash_held_ratio": f"{crash_held}/{len(crash_reactions)}" if crash_reactions else "N/A",
            "total_return_pct": round(total_return, 2),
            "final_net_worth": round(final_nw, 2),
        },
    }
