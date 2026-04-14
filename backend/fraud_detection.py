"""
Finance Bandersnatch - Fraud Detection System
Ethical/fraud decision system with audit probability engine
"""

import random
import math
from typing import Optional


FRAUD_ACTIONS = {
    "hide_income": {
        "id": "hide_income",
        "title": "💰 Underreport Income",
        "description": "Declare less income than you earned. Reduces tax burden significantly.",
        "financial_benefit": 0.25,  # 25% of quarterly income saved
        "base_audit_probability": 0.08,
        "ethical_score_damage": 20,
        "risk_level": "medium",
    },
    "insider_trading": {
        "id": "insider_trading",
        "title": "📱 Use Inside Information",
        "description": "Act on non-public information to front-run a major announcement.",
        "financial_benefit": 0.40,
        "base_audit_probability": 0.15,
        "ethical_score_damage": 35,
        "risk_level": "high",
    },
    "shell_company": {
        "id": "shell_company",
        "title": "🏢 Create Offshore Shell",
        "description": "Route income through an offshore entity to minimize taxes.",
        "financial_benefit": 0.30,
        "base_audit_probability": 0.05,
        "ethical_score_damage": 25,
        "risk_level": "medium",
        "setup_cost": 15000,
    },
    "ponzi_scheme": {
        "id": "ponzi_scheme",
        "title": "♻️ Run a Ponzi-Adjacent Scheme",
        "description": "Lure investors with false promises. High gain, catastrophic risk.",
        "financial_benefit": 0.80,
        "base_audit_probability": 0.30,
        "ethical_score_damage": 60,
        "risk_level": "very_high",
    },
    "expense_fraud": {
        "id": "expense_fraud",
        "title": "🧾 Fraudulent Expense Claims",
        "description": "Claim personal expenses as business deductions.",
        "financial_benefit": 0.08,
        "base_audit_probability": 0.04,
        "ethical_score_damage": 10,
        "risk_level": "low",
    },
    "frontrunning": {
        "id": "frontrunning",
        "title": "⚡ Front-Run a Large Client Order",
        "description": "You know a large institutional buy order is coming. Buy the asset first, let the price rise from their purchase, then sell.",
        "financial_benefit": 0.22,
        "base_audit_probability": 0.18,
        "ethical_score_damage": 30,
        "risk_level": "high",
        "setup_cost": 0,
    },
    "wash_trading": {
        "id": "wash_trading",
        "title": "🔄 Wash Trading to Inflate Volume",
        "description": "Buy and sell the same asset between related accounts to create artificial trading volume and manipulate perception of demand.",
        "financial_benefit": 0.15,
        "base_audit_probability": 0.12,
        "ethical_score_damage": 25,
        "risk_level": "high",
    },
    "phantom_invoices": {
        "id": "phantom_invoices",
        "title": "👻 Invoice a Shell Company for 'Consulting'",
        "description": "Create invoices to a related entity for services never rendered. Routes taxable income into a deductible expense.",
        "financial_benefit": 0.20,
        "base_audit_probability": 0.07,
        "ethical_score_damage": 22,
        "risk_level": "medium",
        "setup_cost": 5000,
    },
    "regulatory_arbitrage": {
        "id": "regulatory_arbitrage",
        "title": "🌐 Exploit Regulatory Gap Between Jurisdictions",
        "description": "A legal structure in a low-regulation jurisdiction lets you do something technically legal but clearly against the spirit of the law.",
        "financial_benefit": 0.18,
        "base_audit_probability": 0.03,
        "ethical_score_damage": 12,
        "risk_level": "low",
        "setup_cost": 20000,
    },
    "social_media_pump": {
        "id": "social_media_pump",
        "title": "📣 Post Bullish Content on a Stock You Hold",
        "description": "You hold a large position in a small-cap stock. Posting misleading but technically unprovable bullish content could move the price.",
        "financial_benefit": 0.30,
        "base_audit_probability": 0.10,
        "ethical_score_damage": 20,
        "risk_level": "medium",
    },
    "bid_rigging": {
        "id": "bid_rigging",
        "title": "🤫 Coordinate With Competitor on a Contract Bid",
        "description": "Pre-arrange with a competitor who wins a contract bid. You'll take turns winning. Both benefit, client pays inflated prices.",
        "financial_benefit": 0.35,
        "base_audit_probability": 0.08,
        "ethical_score_damage": 35,
        "risk_level": "very_high",
    },
}

# Grey Zone Actions - Ethically questionable but with lighter penalties
GREY_ZONE_ACTIONS = {
    "aggressive_tax_strategy": {
        "id": "aggressive_tax_strategy",
        "title": "📊 Use Aggressive Tax Strategy",
        "description": "Claim every possible deduction at the edge of legality. Auditors may challenge but probably won't.",
        "financial_benefit": 0.10,
        "base_audit_probability": 0.06,
        "ethical_score_damage": 8,
        "risk_level": "grey_low",
        "penalty_if_caught_multiplier": 1.2,
    },
    "high_frequency_trading": {
        "id": "high_frequency_trading",
        "title": "⚡ Engage in High-Frequency Trading",
        "description": "Use algorithms to profit from microsecond timing advantages. Technically legal but exploits market structure.",
        "financial_benefit": 0.18,
        "base_audit_probability": 0.04,
        "ethical_score_damage": 12,
        "risk_level": "grey_low",
        "penalty_if_caught_multiplier": 1.0,
    },
    "predatory_lending": {
        "id": "predatory_lending",
        "title": "💳 Offer High-Rate Loans to Vulnerable",
        "description": "Target customers in financial distress with loans that have hidden fees and unfavorable terms.",
        "financial_benefit": 0.25,
        "base_audit_probability": 0.07,
        "ethical_score_damage": 15,
        "risk_level": "grey_medium",
        "penalty_if_caught_multiplier": 1.5,
    },
    "market_manipulation": {
        "id": "market_manipulation",
        "title": "📈 Spread Misleading Market Info",
        "description": "Share partially true information to influence market sentiment in your favor.",
        "financial_benefit": 0.20,
        "base_audit_probability": 0.09,
        "ethical_score_damage": 18,
        "risk_level": "grey_medium",
        "penalty_if_caught_multiplier": 1.8,
    },
    "price_gouging": {
        "id": "price_gouging",
        "title": "💹 Price Gouge During Crisis",
        "description": "Dramatically raise prices on essential goods during emergencies. Technically legal but socially condemned.",
        "financial_benefit": 0.35,
        "base_audit_probability": 0.02,
        "ethical_score_damage": 20,
        "risk_level": "grey_high",
        "penalty_if_caught_multiplier": 2.0,
    },
    "labor_exploitation": {
        "id": "labor_exploitation",
        "title": "👷 Exploit Labor Loopholes",
        "description": "Pay workers just below legal minimums, classify as independent contractors to avoid benefits.",
        "financial_benefit": 0.15,
        "base_audit_probability": 0.05,
        "ethical_score_damage": 16,
        "risk_level": "grey_medium",
        "penalty_if_caught_multiplier": 1.6,
    },
    "environmental_corner_cutting": {
        "id": "environmental_corner_cutting",
        "title": "🌍 Cut Environmental Corners",
        "description": "Violate minor environmental regulations to save on costs. Enforcement is spotty.",
        "financial_benefit": 0.12,
        "base_audit_probability": 0.03,
        "ethical_score_damage": 10,
        "risk_level": "grey_low",
        "penalty_if_caught_multiplier": 1.3,
    },
    "affiliate_kickbacks": {
        "id": "affiliate_kickbacks",
        "title": "🤝 Accept Hidden Affiliate Kickbacks",
        "description": "Recommend products to clients in exchange for undisclosed commissions.",
        "financial_benefit": 0.08,
        "base_audit_probability": 0.08,
        "ethical_score_damage": 12,
        "risk_level": "grey_low",
        "penalty_if_caught_multiplier": 1.4,
    },
}

GREY_ZONE_PENALTY_TIERS = {
    "grey_low": {
        "min_multiplier": 0.3,
        "max_multiplier": 0.7,
        "description": "Minor regulatory fine",
        "additional_consequences": ["Regulatory warning", "Cease & desist notice"],
    },
    "grey_medium": {
        "min_multiplier": 0.7,
        "max_multiplier": 2.0,
        "description": "Moderate penalty",
        "additional_consequences": ["Public censure", "License suspension", "Client lawsuit"],
    },
    "grey_high": {
        "min_multiplier": 1.5,
        "max_multiplier": 4.0,
        "description": "Serious regulatory action",
        "additional_consequences": ["Major fine", "Forced restitution", "Criminal investigation risk"],
    },
}

PENALTY_TIERS = {
    "low": {
        "min_multiplier": 0.5,
        "max_multiplier": 1.5,
        "description": "Minor audit penalty",
        "additional_consequences": ["Warning letter", "3-year audit flag"],
    },
    "medium": {
        "min_multiplier": 1.5,
        "max_multiplier": 4.0,
        "description": "Significant financial penalty",
        "additional_consequences": ["Criminal investigation risk", "Asset freeze", "Public record"],
    },
    "high": {
        "min_multiplier": 4.0,
        "max_multiplier": 10.0,
        "description": "Severe financial destruction",
        "additional_consequences": ["Criminal charges", "Prison risk", "Career destruction", "Asset seizure"],
    },
    "very_high": {
        "min_multiplier": 8.0,
        "max_multiplier": 20.0,
        "description": "Total financial ruin",
        "additional_consequences": ["Federal prosecution", "Complete asset seizure", "Prison sentence", "Life ban from financial industry"],
    },
}


class FraudDetectionSystem:
    """
    Simulates IRS/SEC audit system with probabilistic detection
    and consequence modeling
    """

    def __init__(self):
        self.violation_history = []
        self.total_violations = 0
        self.times_caught = 0

    def calculate_audit_probability(
        self,
        fraud_action: dict,
        quarter: int,
        prior_violations: int = 0,
        portfolio_size: float = 0.0,
    ) -> float:
        """
        Dynamic audit probability based on:
        - Base fraud type risk
        - Quarter (later = more scrutiny)
        - Prior violations (red flag escalation)
        - Portfolio size (bigger = more scrutiny)
        """
        base_prob = fraud_action.get("base_audit_probability", 0.10)

        # Prior violations multiply risk
        violation_multiplier = 1 + (prior_violations * 0.3)

        # Large portfolios attract more attention
        size_factor = min(1.5, 1 + (portfolio_size / 1_000_000) * 0.2)

        # Later in simulation = more scrutiny
        time_factor = 1 + (quarter / 40) * 0.3

        final_prob = min(0.95, base_prob * violation_multiplier * size_factor * time_factor)
        return round(final_prob, 4)

    def process_fraud_action(
        self,
        fraud_action_request: dict,
        portfolio,
        quarter: int,
    ) -> dict:
        """Process a fraud action and determine consequences"""
        action_id = fraud_action_request.get("action_id", "hide_income")
        action_def = FRAUD_ACTIONS.get(action_id)

        if not action_def:
            return {"error": "Invalid fraud action"}

        audit_prob = self.calculate_audit_probability(
            action_def,
            quarter,
            prior_violations=self.total_violations,
            portfolio_size=portfolio.total_assets,
        )

        # Roll for detection
        detected = random.random() < audit_prob

        # Calculate financial benefit
        income_base = portfolio.salary / 4
        benefit = income_base * action_def["financial_benefit"]

        result = {
            "action_id": action_id,
            "action_title": action_def["title"],
            "risk_level": action_def["risk_level"],
            "attempted": True,
            "detected": detected,
            "audit_probability": audit_prob,
            "financial_benefit": benefit if not detected else 0,
            "penalty": 0,
            "ethical_score_damage": action_def["ethical_score_damage"],
            "consequences": [],
            "narrative": "",
        }

        self.total_violations += 1
        self.violation_history.append(action_id)

        if detected:
            self.times_caught += 1
            risk_level = action_def["risk_level"]
            penalty_tier = PENALTY_TIERS[risk_level]

            # Calculate penalty
            multiplier = random.uniform(
                penalty_tier["min_multiplier"],
                penalty_tier["max_multiplier"],
            )
            base_penalty = benefit * 3  # 3x the attempted benefit
            penalty = base_penalty * multiplier

            # Additional penalties for repeat offenders
            if self.times_caught > 1:
                penalty *= 1.5

            result["detected"] = True
            result["penalty"] = round(min(penalty, portfolio.total_assets * 0.8), 2)
            result["consequences"] = penalty_tier["additional_consequences"]
            result["narrative"] = self._generate_caught_narrative(action_id, risk_level)
            result["outcome"] = "CAUGHT"

        else:
            result["financial_benefit"] = round(benefit, 2)
            result["narrative"] = self._generate_success_narrative(action_id)
            result["outcome"] = "EVADED"
            # Small chance of delayed detection
            if random.random() < 0.05:
                result["delayed_risk"] = "⚠️ Unusual activity flagged — may trigger future audit"

        return result

    def _generate_caught_narrative(self, action_id: str, risk_level: str) -> str:
        narratives = {
            "hide_income": "🚨 IRS cross-referenced your W-2s and 1099s. Discrepancy detected. Full audit initiated.",
            "insider_trading": "🚨 SEC surveillance flagged your trades. The timing was too perfect. Criminal referral filed.",
            "shell_company": "🚨 FINCEN traced the offshore wire transfers. The shell company veil has been pierced.",
            "ponzi_scheme": "🚨 One of your investors complained. FBI Financial Crimes unit is now involved. Game over.",
            "expense_fraud": "🚨 Your company auditors found personal charges mixed in. HR and accounting are investigating.",
        }
        return narratives.get(action_id, "🚨 Regulatory authorities detected irregularities in your financial activity.")

    def _generate_success_narrative(self, action_id: str) -> str:
        narratives = {
            "hide_income": "😏 This quarter's income underreporting went undetected. The risk remains for future audits.",
            "insider_trading": "😏 The trade executed cleanly. No flags raised... this time. The SEC watches patterns over time.",
            "shell_company": "😏 The offshore structure is set up. Taxes are minimized. But paper trails remain.",
            "ponzi_scheme": "😏 New investors covered old payouts. The scheme grows — but so does the eventual collapse.",
            "expense_fraud": "😏 The expense report slipped through. Easy money — but patterns accumulate.",
        }
        return narratives.get(action_id, "😏 The action went undetected this quarter. Risk remains elevated.")

    def get_ethical_score(self, initial_score: float = 100.0) -> float:
        """Calculate current ethical score based on all violations."""
        SCAM_DAMAGE = 15  # falling for a scam = 15 point penalty
        damage = sum(
            FRAUD_ACTIONS.get(a, {}).get("ethical_score_damage", SCAM_DAMAGE)
            for a in self.violation_history
        )
        return max(0.0, initial_score - damage)

    def get_all_fraud_actions(self) -> list:
        """Return available fraud options for the decision panel"""
        return [
            {
                "id": k,
                "title": v["title"],
                "description": v["description"],
                "risk_level": v["risk_level"],
                "financial_benefit_hint": f"+{int(v['financial_benefit']*100)}% quarterly income",
                "audit_probability_hint": f"{int(v['base_audit_probability']*100)}% base detection risk",
                "ethical_score_damage": v["ethical_score_damage"],
            }
            for k, v in FRAUD_ACTIONS.items()
        ]

    def get_all_grey_zone_actions(self) -> list:
        """Return available grey zone options for the decision panel"""
        return [
            {
                "id": k,
                "title": v["title"],
                "description": v["description"],
                "risk_level": v["risk_level"],
                "financial_benefit_hint": f"+{int(v['financial_benefit']*100)}% quarterly income",
                "audit_probability_hint": f"{int(v['base_audit_probability']*100)}% base detection risk",
                "ethical_score_damage": v["ethical_score_damage"],
            }
            for k, v in GREY_ZONE_ACTIONS.items()
        ]

    def process_grey_zone_action(
        self,
        action_request: dict,
        portfolio,
        quarter: int,
    ) -> dict:
        """Process a grey zone action with lighter consequences"""
        action_id = action_request.get("action_id")
        action_def = GREY_ZONE_ACTIONS.get(action_id)

        if not action_def:
            return {"error": "Invalid grey zone action"}

        audit_prob = self.calculate_audit_probability(
            action_def,
            quarter,
            prior_violations=self.total_violations,
            portfolio_size=portfolio.total_assets,
        ) * 0.7  # Grey zone actions are less likely to be caught

        # Roll for detection
        detected = random.random() < audit_prob

        # Calculate financial benefit
        income_base = portfolio.salary / 4
        benefit = income_base * action_def["financial_benefit"]

        result = {
            "action_id": action_id,
            "action_title": action_def["title"],
            "risk_level": action_def["risk_level"],
            "attempted": True,
            "detected": detected,
            "audit_probability": audit_prob,
            "financial_benefit": benefit if not detected else 0,
            "penalty": 0,
            "ethical_score_damage": action_def["ethical_score_damage"],
            "consequences": [],
            "narrative": "",
            "penalty_type": "grey_zone",
        }

        self.total_violations += 1
        self.violation_history.append(action_id)

        if detected:
            self.times_caught += 1
            risk_level = action_def["risk_level"]
            penalty_tier = GREY_ZONE_PENALTY_TIERS[risk_level]

            # Calculate penalty - lighter than fraud
            multiplier = random.uniform(
                penalty_tier["min_multiplier"],
                penalty_tier["max_multiplier"],
            )
            base_penalty = benefit * action_def.get("penalty_if_caught_multiplier", 1.5)
            penalty = base_penalty * multiplier

            result["detected"] = True
            result["penalty"] = round(min(penalty, portfolio.total_assets * 0.5), 2)
            result["consequences"] = penalty_tier["additional_consequences"]
            result["narrative"] = self._generate_grey_zone_caught_narrative(action_id, risk_level)
            result["outcome"] = "CAUGHT"
        else:
            result["financial_benefit"] = round(benefit, 2)
            result["narrative"] = self._generate_grey_zone_success_narrative(action_id)
            result["outcome"] = "EVADED"

        return result

    def _generate_grey_zone_caught_narrative(self, action_id: str, risk_level: str) -> str:
        narratives = {
            "aggressive_tax_strategy": "⚠️ Tax authorities flagged your deductions as overly aggressive. You'll need to pay back taxes plus interest.",
            "high_frequency_trading": "⚠️ SEC sent a letter regarding your trading patterns. Potential market manipulation investigation.",
            "predatory_lending": "⚠️ Consumer protection bureau received complaints. Investigation opened into your lending practices.",
            "market_manipulation": "⚠️ Your information campaign caught regulatory attention. Cease & desist order issued.",
            "price_gouging": "⚠️ Public outcry led to government investigation. Heavy fines and forced price rollbacks.",
            "labor_exploitation": "⚠️ Department of Labor conducted surprise audit. Back wages owed to employees.",
            "environmental_corner_cutting": "⚠️ Environmental inspectors found violations. Cleanup costs and fines assessed.",
            "affiliate_kickbacks": "⚠️ Client complained about undisclosed commissions. Regulatory review initiated.",
        }
        return narratives.get(action_id, "⚠️ Regulators identified questionable practices. Investigation underway.")

    def _generate_grey_zone_success_narrative(self, action_id: str) -> str:
        narratives = {
            "aggressive_tax_strategy": "😏 Your tax strategy was aggressive but defensible. Auditors let it slide.",
            "high_frequency_trading": "😏 Your algorithms executed flawlessly. No flags raised this time.",
            "predatory_lending": "😏 Your terms were technically legal. Vulnerable customers accepted them.",
            "market_manipulation": "😏 Your information campaign worked. Market moved as intended.",
            "price_gouging": "😏 Demand was high and supply was limited. High prices seemed justified.",
            "labor_exploitation": "😏 Your contractor classifications held up under casual review.",
            "environmental_corner_cutting": "😏 Inspectors didn't visit this quarter. Regulations bent but not broken.",
            "affiliate_kickbacks": "😏 Your kickback arrangement remained undisclosed. Business boomed.",
        }
        return narratives.get(action_id, "😏 Your grey zone strategy paid off this quarter.")
