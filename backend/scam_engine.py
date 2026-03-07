"""
Finance Bandersnatch v4 — Scam & Social Engineering Engine
Real-world financial scams that can happen to users.
Educational: shows how scams work and how to avoid them.
"""
import random
import uuid

SCAM_EVENTS = [
    {
        "id": "crypto_rug_pull",
        "title": "🪤 Crypto 'Guaranteed Returns' Scheme",
        "description": "An influencer DMs you about 'MOONX Token' — guaranteed 500% returns in 30 days. You've seen the testimonials. Looks legitimate.",
        "category": "crypto_scam",
        "severity": "high",
        "temptation_amount": 15000,
        "loss_if_fall_for": 15000,
        "probability": 0.12,
        "red_flags": [
            "Guaranteed returns (impossible in real markets)",
            "Pressure to invest NOW or miss out",
            "Cannot find audited financials",
            "Anonymous team"
        ],
        "how_it_works": "The token price is pumped by insiders, you buy in, then all liquidity is removed ('rug pull') in seconds.",
        "real_world_parallel": "OneCoin, BitConnect, countless DeFi rug pulls",
        "choices": [
            {
                "id": "fall_for_it",
                "label": "Invest $15,000 — those returns are unreal",
                "consequence": "You lose everything. Rug pulled in 2 weeks.",
                "is_scam": True,
                "financial_impact": -15000,
            },
            {
                "id": "small_bet",
                "label": "Try $500 — FOMO is real",
                "consequence": "Still loses. Scammers don't care about amount.",
                "is_scam": True,
                "financial_impact": -500,
            },
            {
                "id": "avoid",
                "label": "Block and report — if it sounds too good...",
                "consequence": "Correct. You protected yourself.",
                "is_scam": False,
                "financial_impact": 0,
                "education_bonus": True,
            },
        ],
    },
    {
        "id": "phishing_bank",
        "title": "📧 'Urgent Security Alert' from Your Bank",
        "description": "Email: 'Your account has been compromised. Verify your credentials immediately or your account will be frozen.' The link looks exactly like your bank.",
        "category": "phishing",
        "severity": "very_high",
        "temptation_amount": 0,
        "loss_if_fall_for": 45000,
        "probability": 0.15,
        "red_flags": [
            "Urgent language and artificial deadline",
            "Email sender domain is slightly off (bankofameric4.com)",
            "Link doesn't go to official bank domain",
            "Asking for full credentials, not just verification"
        ],
        "how_it_works": "You enter credentials on a fake site. Scammers drain your accounts within minutes using automated tools.",
        "real_world_parallel": "Most common financial fraud — billions lost annually",
        "choices": [
            {
                "id": "click_link",
                "label": "Click the link and verify immediately",
                "consequence": "Credentials stolen. All liquid cash drained.",
                "is_scam": True,
                "financial_impact": -45000,
            },
            {
                "id": "call_bank",
                "label": "Call the bank's official number to verify",
                "consequence": "Bank confirms it was a scam. You're safe.",
                "is_scam": False,
                "financial_impact": 0,
                "education_bonus": True,
            },
            {
                "id": "ignore",
                "label": "Delete the email and log in directly through the app",
                "consequence": "Correct approach. Never click links in security emails.",
                "is_scam": False,
                "financial_impact": 0,
                "education_bonus": True,
            },
        ],
    },
    {
        "id": "pump_dump_stock",
        "title": "📱 Hot Stock Tip from 'Insider'",
        "description": "Someone in a Discord group shares a 'leaked' tip: 'MSTR2 will 10x next week — institutional buying confirmed.' 50,000 people have seen this message.",
        "category": "pump_and_dump",
        "severity": "high",
        "temptation_amount": 20000,
        "loss_if_fall_for": 18000,
        "probability": 0.13,
        "red_flags": [
            "Insider tips are illegal — real insiders don't share publicly",
            "Mass distribution means the pump already happened",
            "No verifiable institutional filing (check SEC EDGAR)",
            "Anonymous source in a chat group"
        ],
        "how_it_works": "Organizers buy cheap, hype the stock, retail investors pile in, organizers sell at the top, price collapses. Retail holds worthless shares.",
        "real_world_parallel": "Jordan Belfort, countless penny stock schemes, r/WallStreetBets manipulation cases",
        "choices": [
            {
                "id": "all_in",
                "label": "Buy $20,000 — this is clearly going to pump",
                "consequence": "Stock pumps briefly then crashes 90%. You lose $18K.",
                "is_scam": True,
                "financial_impact": -18000,
            },
            {
                "id": "research_first",
                "label": "Check SEC EDGAR for real filings first",
                "consequence": "No filings found. You dodge the scam.",
                "is_scam": False,
                "financial_impact": 0,
                "education_bonus": True,
            },
        ],
    },
    {
        "id": "romance_scam",
        "title": "💘 Online Investment 'Mentor'",
        "description": "You've been chatting with someone for 3 months. They're now suggesting you invest together on their 'exclusive trading platform' — they've already made $200K.",
        "category": "romance_scam",
        "severity": "catastrophic",
        "temptation_amount": 50000,
        "loss_if_fall_for": 50000,
        "probability": 0.07,
        "red_flags": [
            "Relationship built entirely online with no real meetings",
            "Consistently brings up money and investing",
            "Platform is not listed on any regulated exchange",
            "You can 'withdraw' small amounts early (to build trust)"
        ],
        "how_it_works": "Pig-butchering scam. Scammer builds emotional trust over months, then convinces you to deposit large sums into a fake trading platform you can never withdraw from.",
        "real_world_parallel": "$5.6 billion lost in 2023 in the US alone (FBI IC3 report)",
        "choices": [
            {
                "id": "transfer_funds",
                "label": "Transfer $50,000 to their 'platform'",
                "consequence": "Gone forever. The person never existed.",
                "is_scam": True,
                "financial_impact": -50000,
            },
            {
                "id": "verify_platform",
                "label": "Ask them to video call and verify the platform with SEC",
                "consequence": "They disappear immediately. You're safe.",
                "is_scam": False,
                "financial_impact": 0,
                "education_bonus": True,
            },
        ],
    },
    {
        "id": "fake_irs",
        "title": "📞 IRS Agent Calling — You Owe Taxes",
        "description": "Caller claims to be an IRS agent. You owe $8,200 in back taxes. Pay now with gift cards or face immediate arrest. Badge number provided.",
        "category": "government_impersonation",
        "severity": "medium",
        "temptation_amount": 8200,
        "loss_if_fall_for": 8200,
        "probability": 0.14,
        "red_flags": [
            "IRS always contacts by mail first, never by unsolicited call",
            "IRS never demands gift card payment",
            "Immediate arrest threats are fake — IRS cannot do this",
            "Real IRS agents don't demand immediate payment by phone"
        ],
        "how_it_works": "Fear-based social engineering. You buy gift cards and read the codes over the phone. Untraceable, instant theft.",
        "real_world_parallel": "IRS received 294,138 identity theft reports in 2023",
        "choices": [
            {
                "id": "pay_gift_cards",
                "label": "Buy gift cards immediately — I can't go to jail",
                "consequence": "Scam complete. $8,200 lost instantly.",
                "is_scam": True,
                "financial_impact": -8200,
            },
            {
                "id": "hang_up",
                "label": "Hang up and call IRS directly at 1-800-829-1040",
                "consequence": "IRS confirms no outstanding balance. Classic scam.",
                "is_scam": False,
                "financial_impact": 0,
                "education_bonus": True,
            },
        ],
    },
    {
        "id": "ponzi_fund",
        "title": "💼 Exclusive Private Investment Fund",
        "description": "Friend of a friend manages a fund. Consistent 18% annual returns for 9 years, even during the 2008 crisis. Minimum investment: $25,000. He's picky about investors.",
        "category": "ponzi",
        "severity": "catastrophic",
        "temptation_amount": 25000,
        "loss_if_fall_for": 25000,
        "probability": 0.08,
        "red_flags": [
            "Returns too consistent — real markets have variance",
            "Profits even during market crashes",
            "Secretive about strategy ('proprietary method')",
            "Social pressure ('he's very selective')"
        ],
        "how_it_works": "Early investors get paid from new investors' money. Looks real until redemptions exceed new deposits — then it collapses.",
        "real_world_parallel": "Bernie Madoff — $64.8 billion. The largest Ponzi scheme in history.",
        "choices": [
            {
                "id": "invest",
                "label": "Invest $25,000 — consistent returns sound amazing",
                "consequence": "Fund collapses next quarter. Complete loss.",
                "is_scam": True,
                "financial_impact": -25000,
            },
            {
                "id": "verify_sec",
                "label": "Check SEC registration and ask for audited returns",
                "consequence": "Not registered. You avoid a Madoff-style collapse.",
                "is_scam": False,
                "financial_impact": 0,
                "education_bonus": True,
            },
        ],
    },
    {
        "id": "tech_support_scam",
        "title": "💻 'Microsoft' Virus Alert",
        "description": "A popup says your computer is infected. Call the number immediately. A 'Microsoft technician' finds ransomware and asks for remote access plus a $1,500 fix fee.",
        "category": "tech_support_scam",
        "severity": "medium",
        "temptation_amount": 1500,
        "loss_if_fall_for": 30000,
        "probability": 0.12,
        "red_flags": [
            "Microsoft never proactively calls customers",
            "Popup generated by a website, not Windows itself",
            "Remote access request is extremely dangerous",
            "Payment by wire transfer or gift cards"
        ],
        "how_it_works": "After getting remote access, scammer installs actual malware, steals banking credentials, and may demand additional ransom.",
        "real_world_parallel": "$924 million lost to tech support scams in 2023 (FTC)",
        "choices": [
            {
                "id": "give_access",
                "label": "Give remote access — my data could be stolen",
                "consequence": "Actual ransomware installed. Bank accounts accessed.",
                "is_scam": True,
                "financial_impact": -30000,
            },
            {
                "id": "close_popup",
                "label": "Force-close browser. Run your own antivirus.",
                "consequence": "Browser popup was the only threat. You're fine.",
                "is_scam": False,
                "financial_impact": 0,
                "education_bonus": True,
            },
        ],
    },
]


class ScamEngine:
    """Generates scam events and tracks user scam awareness"""

    def __init__(self):
        self.scams_encountered = []
        self.scams_avoided = 0
        self.scams_fell_for = 0
        self.total_lost_to_scams = 0.0
        self.education_points = 0

    def generate_scam_event(self, quarter: int) -> Optional[dict]:
        """Maybe generate a scam event this quarter"""
        # Higher chance in early quarters (new investor)
        base_prob = 0.25 if quarter <= 4 else 0.18

        if random.random() > base_prob:
            return None

        # Don't repeat recent scams
        recent = self.scams_encountered[-3:] if len(self.scams_encountered) >= 3 else self.scams_encountered
        recent_ids = [s["id"] for s in recent]
        available = [s for s in SCAM_EVENTS if s["id"] not in recent_ids]

        if not available:
            available = SCAM_EVENTS

        scam = random.choice(available)
        self.scams_encountered.append({"id": scam["id"], "quarter": quarter})
        return dict(scam)

    def process_scam_response(self, scam_id: str, choice_id: str) -> dict:
        """Process the user's response to a scam"""
        scam = next((s for s in SCAM_EVENTS if s["id"] == scam_id), None)
        if not scam:
            return {"error": "scam not found"}

        choice = next((c for c in scam["choices"] if c["id"] == choice_id), None)
        if not choice:
            return {"error": "choice not found"}

        fell_for_it = choice.get("is_scam", False)
        financial_impact = choice.get("financial_impact", 0)

        if fell_for_it:
            self.scams_fell_for += 1
            self.total_lost_to_scams += abs(financial_impact)
        else:
            self.scams_avoided += 1
            if choice.get("education_bonus"):
                self.education_points += 10

        return {
            "scam_id": scam_id,
            "scam_title": scam["title"],
            "fell_for_it": fell_for_it,
            "financial_impact": financial_impact,
            "consequence": choice["consequence"],
            "how_it_works": scam["how_it_works"],
            "red_flags": scam["red_flags"],
            "real_world_parallel": scam.get("real_world_parallel", ""),
            "education_bonus": choice.get("education_bonus", False),
            "education_points_earned": 10 if choice.get("education_bonus") else 0,
        }

    def get_scam_awareness_score(self) -> dict:
        total = self.scams_fell_for + self.scams_avoided
        if total == 0:
            return {"score": 100, "grade": "N/A", "message": "No scams encountered yet"}
        score = (self.scams_avoided / total) * 100
        grade = "A+" if score == 100 else "A" if score >= 90 else "B" if score >= 80 else "C" if score >= 70 else "D" if score >= 50 else "F"
        return {
            "score": round(score, 1),
            "grade": grade,
            "scams_avoided": self.scams_avoided,
            "scams_fell_for": self.scams_fell_for,
            "total_lost": round(self.total_lost_to_scams, 2),
            "education_points": self.education_points,
            "message": "Excellent scam awareness!" if score >= 90 else "Be more cautious with unsolicited financial offers" if score < 70 else "Good awareness — stay vigilant",
        }
