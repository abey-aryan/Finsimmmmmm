"""
Finance Bandersnatch - Tax Engine
Calculates quarterly and annual tax obligations
"""


class TaxEngine:
    """Handles all tax calculations for the simulation"""

    # 2024 US Federal Tax Brackets (simplified)
    INCOME_BRACKETS = [
        (11600, 0.10),
        (47150, 0.12),
        (100525, 0.22),
        (191950, 0.24),
        (243725, 0.32),
        (609350, 0.35),
        (float("inf"), 0.37),
    ]

    LONG_TERM_CGT_BRACKETS = [
        (44625, 0.0),
        (492300, 0.15),
        (float("inf"), 0.20),
    ]

    SHORT_TERM_CGT_RATE = 0.35  # Taxed as ordinary income (high bracket)
    DIVIDEND_TAX_RATE = 0.15    # Qualified dividend rate
    SELF_EMPLOYMENT_TAX = 0.153  # Social Security + Medicare

    def __init__(self, tax_bracket: float = 0.24):
        self.effective_tax_bracket = tax_bracket

    def calculate_income_tax(self, annual_income: float) -> float:
        """Progressive income tax calculation"""
        tax = 0.0
        prev_limit = 0.0
        for limit, rate in self.INCOME_BRACKETS:
            if annual_income <= prev_limit:
                break
            taxable_in_bracket = min(annual_income, limit) - prev_limit
            tax += taxable_in_bracket * rate
            prev_limit = limit
        return tax

    def calculate_quarterly_tax(
        self,
        salary_income: float,
        capital_gains: float = 0.0,
        dividends: float = 0.0,
        is_short_term_gains: bool = True,
        deductions: float = 0.0,
    ) -> dict:
        """Calculate comprehensive quarterly tax bill"""

        # Annualize for bracket calculation, then divide
        annual_salary = salary_income * 4
        income_tax_annual = self.calculate_income_tax(max(0, annual_salary - deductions))
        quarterly_income_tax = income_tax_annual / 4

        # Capital gains tax
        if is_short_term_gains:
            cgt = capital_gains * self.SHORT_TERM_CGT_RATE * self.effective_tax_bracket
        else:
            cgt = self._calculate_ltcgt(capital_gains)

        # Dividend tax
        dividend_tax = dividends * self.DIVIDEND_TAX_RATE

        # FICA (Social Security + Medicare) — employee portion
        fica = min(salary_income, 160200 / 4) * 0.0765

        total_tax = quarterly_income_tax + cgt + dividend_tax + fica

        return {
            "income_tax": round(quarterly_income_tax, 2),
            "capital_gains_tax": round(cgt, 2),
            "dividend_tax": round(dividend_tax, 2),
            "fica_tax": round(fica, 2),
            "total_tax": round(total_tax, 2),
            "effective_rate": round(total_tax / max(salary_income, 1), 4),
            "breakdown": {
                "salary_income": salary_income,
                "capital_gains": capital_gains,
                "dividends": dividends,
                "deductions_applied": deductions,
                "is_short_term": is_short_term_gains,
            },
        }

    def _calculate_ltcgt(self, gains: float) -> float:
        """Long-term capital gains tax — preferential rates"""
        tax = 0.0
        prev = 0.0
        for limit, rate in self.LONG_TERM_CGT_BRACKETS:
            if gains <= prev:
                break
            taxable = min(gains, limit) - prev
            tax += taxable * rate
            prev = limit
        return tax

    def calculate_tax_efficiency_score(
        self,
        total_tax_paid: float,
        total_income: float,
        tax_loss_harvested: float = 0.0,
        deductions_taken: float = 0.0,
    ) -> dict:
        """Score the user's tax efficiency (0-100)"""
        if total_income <= 0:
            return {"score": 50, "grade": "N/A", "insights": []}

        effective_rate = total_tax_paid / total_income
        benchmark_rate = 0.28  # Average well-managed effective rate

        # Base score from effective rate vs benchmark
        score = max(0, 100 - (effective_rate / benchmark_rate) * 50)

        # Bonus for tax-loss harvesting
        if tax_loss_harvested > 0:
            score = min(100, score + 10)

        # Bonus for taking deductions
        if deductions_taken > 5000:
            score = min(100, score + 8)

        grade = (
            "A+" if score >= 90 else
            "A" if score >= 80 else
            "B" if score >= 70 else
            "C" if score >= 60 else
            "D" if score >= 50 else "F"
        )

        insights = []
        if effective_rate > 0.30:
            insights.append("Your effective tax rate is high — consider tax-advantaged accounts (401k, IRA)")
        if tax_loss_harvested == 0:
            insights.append("You haven't harvested any tax losses — review losing positions before year-end")
        if deductions_taken < 5000:
            insights.append("You may be missing deductions — track business expenses, charitable donations")
        if effective_rate < 0.15:
            insights.append("Excellent tax efficiency — you're maximizing after-tax returns")

        return {
            "score": round(score, 1),
            "grade": grade,
            "effective_rate": round(effective_rate, 4),
            "insights": insights,
        }

    def calculate_annual_summary(self, quarterly_taxes: list) -> dict:
        """Aggregate annual tax summary"""
        total = {
            "income_tax": sum(q.get("income_tax", 0) for q in quarterly_taxes),
            "capital_gains_tax": sum(q.get("capital_gains_tax", 0) for q in quarterly_taxes),
            "dividend_tax": sum(q.get("dividend_tax", 0) for q in quarterly_taxes),
            "fica_tax": sum(q.get("fica_tax", 0) for q in quarterly_taxes),
            "total_tax": sum(q.get("total_tax", 0) for q in quarterly_taxes),
        }
        return total
