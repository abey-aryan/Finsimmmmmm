"""
Finance Bandersnatch v4 — Extended Engine
New asset classes: Crypto, Bonds, Real Estate, Options, Margin/Short
Scam events, Achievements, News Feed, Strategy Analysis
All designed to plug into simulation_engine.py via process_quarter()
"""

import random, math, uuid
from dataclasses import dataclass, field
from typing import Optional, Dict, List

# ─── Crypto ─────────────────────────────────────────────────────────────────

CRYPTO_UNIVERSE = {
    "BTC":  {"name": "Bitcoin",   "base_price": 43000, "volatility": 0.18, "sector": "Crypto"},
    "ETH":  {"name": "Ethereum",  "base_price": 2400,  "volatility": 0.22, "sector": "Crypto"},
    "SOL":  {"name": "Solana",    "base_price": 98,    "volatility": 0.30, "sector": "Crypto"},
    "DOGE": {"name": "Dogecoin",  "base_price": 0.09,  "volatility": 0.55, "sector": "Meme"},
    "PEPE": {"name": "Pepe Coin", "base_price": 0.000012, "volatility": 0.70, "sector": "Meme"},
}

BOND_UNIVERSE = {
    "TBILL_3M":  {"name": "3M T-Bill",      "annual_yield": 0.052, "risk": "none",   "duration": 0.25, "tax_exempt": False},
    "TBOND_10Y": {"name": "10Y Treasury",    "annual_yield": 0.043, "risk": "low",    "duration": 10.0, "tax_exempt": False},
    "CORP_IG":   {"name": "Corp Bond (IG)",  "annual_yield": 0.058, "risk": "medium", "duration": 5.0,  "tax_exempt": False},
    "JUNK_HY":   {"name": "High-Yield Bond", "annual_yield": 0.089, "risk": "high",   "duration": 7.0,  "tax_exempt": False},
    "MUNI":      {"name": "Muni Bond",       "annual_yield": 0.036, "risk": "low",    "duration": 8.0,  "tax_exempt": True},
}

REAL_ESTATE_TYPES = {
    "condo":      {"name": "Urban Condo",      "base_price": 320000, "rent_yield": 0.055, "down_pct": 0.20},
    "house":      {"name": "Suburban House",   "base_price": 480000, "rent_yield": 0.045, "down_pct": 0.20},
    "commercial": {"name": "Commercial Unit",  "base_price": 750000, "rent_yield": 0.070, "down_pct": 0.25},
    "reit":       {"name": "REIT Fund",        "base_price": 50000,  "rent_yield": 0.060, "down_pct": 1.0},
}

STOCK_DIVIDENDS = {
    "JNJ":  0.028, "JPM": 0.022, "XOM": 0.032,
    "MSFT": 0.009, "SPY": 0.015, "AAPL": 0.005,
}


def get_crypto_prices(current: dict, sentiment: str, crisis: str) -> dict:
    moves = {"crash": -0.38, "bear": -0.18, "neutral": 0.04, "bull": 0.20, "boom": 0.45}
    base = moves.get(sentiment, 0.04)
    if crisis == "financial_crisis": base -= 0.25
    elif crisis == "tech_boom": base += 0.20

    out = {}
    for t, info in CRYPTO_UNIVERSE.items():
        vol = info["volatility"]
        if info["sector"] == "Meme" and random.random() < 0.08:
            mult = random.choice([0.05, 0.15, 3.0, 7.0, 15.0])
        else:
            mult = 1 + base + random.gauss(0, vol)
        out[t] = max(current.get(t, info["base_price"]) * mult, 0.000001)
    return out


def calc_bond_quarterly_income(face: float, bond_id: str, interest_rate: float) -> float:
    info = BOND_UNIVERSE.get(bond_id, {})
    # Bond prices move inversely to rates — simplified mark-to-market
    base_yield = info.get("annual_yield", 0.05)
    duration = info.get("duration", 5.0)
    price_change = -duration * (interest_rate - 0.05) * face * 0.01
    coupon = face * (base_yield / 4)
    return coupon, price_change


def calc_real_estate_quarterly(prop: dict, sentiment: str, inflation: float) -> dict:
    moves = {"crash": -0.025, "bear": -0.008, "neutral": 0.009, "bull": 0.018, "boom": 0.028}
    app = moves.get(sentiment, 0.009) + (inflation / 4) * 0.3 + random.gauss(0, 0.006)
    new_val = prop["current_value"] * (1 + app)
    monthly_rent = prop.get("monthly_rent", prop["purchase_price"] * REAL_ESTATE_TYPES.get(prop["type"], {}).get("rent_yield", 0.05) / 12)
    gross_q = monthly_rent * 3
    net_q = gross_q * 0.68  # after expenses, vacancy, tax
    mortgage_payment = prop.get("mortgage_balance", 0) * 0.015  # ~6% annual / 4
    return {
        **prop,
        "current_value": round(new_val, 2),
        "quarterly_income": round(net_q - mortgage_payment, 2),
        "equity": round(new_val - prop.get("mortgage_balance", 0), 2),
    }


# ─── Scams ───────────────────────────────────────────────────────────────────

SCAM_EVENTS = [
    {
        "id": "crypto_rug_pull",
        "title": "🪤 'Guaranteed 500% Returns' Crypto Token",
        "description": "An influencer DMs you about MOONX Token — guaranteed 500% in 30 days. Testimonials look real. Influencer has 2M followers.",
        "category": "crypto_scam",
        "probability": 0.12,
        "red_flags": ["Guaranteed returns (impossible in real markets)", "Pressure to invest NOW", "Anonymous dev team", "No audited smart contract"],
        "how_it_works": "Insiders pump the token price. You buy in. All liquidity is pulled in seconds ('rug pull'). Token becomes worthless.",
        "real_world": "BitConnect, OneCoin, thousands of DeFi rug pulls — $7.7B lost in 2021 alone.",
        "choices": [
            {"id": "invest_big", "label": "Invest $15,000 — those returns are too good to miss", "is_scam": True, "impact": -15000, "consequence": "Rug pulled in 11 days. Total loss."},
            {"id": "invest_small", "label": "Try $500 — just dip a toe in", "is_scam": True, "impact": -500, "consequence": "Still a scam. They take everything."},
            {"id": "avoid", "label": "Block and report. Guaranteed returns don't exist.", "is_scam": False, "impact": 0, "consequence": "Correct. You protected yourself.", "edu_pts": 15},
        ],
    },
    {
        "id": "phishing_bank",
        "title": "📧 Urgent: Your Bank Account Has Been Compromised",
        "description": "Email from 'SecureAlert@bankofamerica-verify.com': Suspicious login detected. Click to verify credentials immediately or account will be frozen within 2 hours.",
        "category": "phishing",
        "probability": 0.15,
        "red_flags": ["Sender domain is fake (bankofamerica-verify.com)", "Artificial urgency", "Asks for full credentials", "Generic greeting 'Dear Customer'"],
        "how_it_works": "Fake login page captures your credentials. Automated bots drain all liquid accounts within minutes.",
        "real_world": "#1 financial fraud type. $52B lost to phishing in 2022 (FBI IC3).",
        "choices": [
            {"id": "click", "label": "Click the link and verify — I can't have my account frozen", "is_scam": True, "impact": -45000, "consequence": "Credentials stolen. All cash accounts drained instantly."},
            {"id": "call_bank", "label": "Call the bank's official number from the back of your card", "is_scam": False, "impact": 0, "consequence": "Bank confirms no issue. Classic phishing attempt.", "edu_pts": 20},
        ],
    },
    {
        "id": "pump_dump",
        "title": "📱 'Insider Tip': MSTR2 Will 10x Next Week",
        "description": "Discord server (50K members): 'Confirmed institutional buying in MSTR2. Leaked SEC filing. Get in NOW before announcement.' Already up 40% today.",
        "category": "pump_and_dump",
        "probability": 0.13,
        "red_flags": ["Real insiders can't share tips legally", "Mass distribution means pump already happened", "Pressure to buy immediately", "Unverifiable 'leaked' source"],
        "how_it_works": "Organizers bought cheap, created hype. Retail piles in. Organizers sell at top. Stock collapses 90%. Retail holds worthless shares.",
        "real_world": "Jordan Belfort (Wolf of Wall Street). Countless penny stock schemes. r/WallStreetBets manipulation cases.",
        "choices": [
            {"id": "buy", "label": "Buy $20,000 — this is clearly pumping", "is_scam": True, "impact": -18000, "consequence": "Stock collapses 90% in 3 days. Lost $18K."},
            {"id": "check_sec", "label": "Check SEC EDGAR for any real filing first", "is_scam": False, "impact": 0, "consequence": "No filing found. Classic pump and dump avoided.", "edu_pts": 15},
        ],
    },
    {
        "id": "romance_scam",
        "title": "💘 Online 'Investment Mentor' Wants to Trade Together",
        "description": "You've been chatting for 3 months with someone you met online. They've shown you screenshots of $200K gains on their 'exclusive platform'. Now they're inviting you to join.",
        "category": "pig_butchering",
        "probability": 0.07,
        "red_flags": ["Relationship built entirely online, no real meetings", "Constantly brings up money", "Platform not regulated by SEC/FINRA", "You can 'withdraw' small amounts early to build trust"],
        "how_it_works": "Pig-butchering scam. 3-6 months of trust-building. Large deposit into fake trading platform. Money is never withdrawable. The person never existed.",
        "real_world": "$5.6 billion lost in 2023 in the US alone (FBI IC3). Most victims lose their life savings.",
        "choices": [
            {"id": "transfer", "label": "Transfer $50,000 — you've been talking for months, they seem real", "is_scam": True, "impact": -50000, "consequence": "Gone permanently. Account disappears. The person was a script."},
            {"id": "verify", "label": "Demand a live video call and check platform SEC registration", "is_scam": False, "impact": 0, "consequence": "They disappear immediately when you ask. You're safe.", "edu_pts": 25},
        ],
    },
    {
        "id": "fake_irs",
        "title": "📞 IRS Agent Calling — Pay $8,200 or Face Arrest",
        "description": "Caller: 'This is Agent David Harris, badge #4471. You owe $8,200 in back taxes. Pay with iTunes gift cards immediately or federal marshals will arrest you within the hour.'",
        "category": "government_impersonation",
        "probability": 0.14,
        "red_flags": ["IRS contacts by mail first, never unsolicited calls", "IRS never demands gift cards", "Immediate arrest threats are fake", "Real agents give you time to verify"],
        "how_it_works": "You buy gift cards and read the codes. Untraceable, instant transfer. IRS never calls demanding immediate gift card payment.",
        "real_world": "Top IRS scam type annually. $91M lost in 2023.",
        "choices": [
            {"id": "pay", "label": "Buy gift cards immediately — I can't risk arrest", "is_scam": True, "impact": -8200, "consequence": "$8,200 gone. IRS confirmed no debt exists."},
            {"id": "hang_up", "label": "Hang up and call IRS directly at 1-800-829-1040", "is_scam": False, "impact": 0, "consequence": "IRS confirms zero outstanding balance. Scam confirmed.", "edu_pts": 15},
        ],
    },
    {
        "id": "ponzi_fund",
        "title": "💼 Exclusive Fund: 18% Annual Returns for 9 Years Straight",
        "description": "Friend of a friend runs a private fund. Even made money in 2008. Minimum $25K. 'He's very selective — not everyone gets access.'",
        "category": "ponzi",
        "probability": 0.08,
        "red_flags": ["Suspiciously consistent returns regardless of market", "Profits even during 2008 crash", "Vague about strategy ('proprietary')", "Social pressure around exclusivity"],
        "how_it_works": "Early investors paid from new investor money. Works until redemptions exceed new deposits. Always collapses eventually.",
        "real_world": "Bernie Madoff: $64.8B, the largest Ponzi ever. Allen Stanford: $7B. Many smaller ones every year.",
        "choices": [
            {"id": "invest", "label": "Invest $25,000 — consistent returns are rare but real", "is_scam": True, "impact": -25000, "consequence": "Fund collapses next quarter. $25K completely gone."},
            {"id": "verify", "label": "Request SEC registration proof and independently audited statements", "is_scam": False, "impact": 0, "consequence": "Not SEC registered. Classic Ponzi avoided.", "edu_pts": 20},
        ],
    },
    {
        "id": "tech_support",
        "title": "💻 Microsoft Alert: Critical Virus Detected on Your Device",
        "description": "Popup locks your browser: 'VIRUS ALERT! Call Microsoft Support 1-888-xxx-xxxx IMMEDIATELY. Do not close this window.' You call. They found 'ransomware' and need remote access.",
        "category": "tech_support",
        "probability": 0.12,
        "red_flags": ["Microsoft never proactively calls or shows popups", "Popup from a website, not Windows itself", "Remote access request is extremely dangerous", "Payment by wire or gift cards"],
        "how_it_works": "Remote access lets them install actual malware, access banking passwords, and demand further ransom.",
        "real_world": "$924M lost to tech support scams in 2023 (FTC).",
        "choices": [
            {"id": "give_access", "label": "Give remote access — my data could be stolen otherwise", "is_scam": True, "impact": -30000, "consequence": "Real ransomware installed. Bank credentials stolen. $30K drained."},
            {"id": "close", "label": "Force-close browser. Run your own antivirus (Windows Defender).", "is_scam": False, "impact": 0, "consequence": "Browser popup was harmless. Nothing was on your device.", "edu_pts": 15},
        ],
    },
    # ── NEW SCAMS ────────────────────────────────────────────────────────────
    {
        "id": "fake_job_offer",
        "title": "💼 Dream Job — But They Need a 'Security Deposit'",
        "description": "You get a LinkedIn message about a $180K remote job. Offer letter sent. HR asks for a $3,500 equipment deposit — they'll reimburse it with first paycheck.",
        "category": "employment_scam",
        "probability": 0.11,
        "red_flags": ["Legitimate employers never ask for money upfront", "Interview was all online, no video call", "Offer came unsolicited", "Wire transfer requested, not check"],
        "how_it_works": "Fake companies post real-looking jobs. The 'deposit' is just theft. No job exists. First paycheck never comes.",
        "real_world": "$367M lost to job scams in 2022 (FTC). Quadrupled since remote work became common.",
        "choices": [
            {"id": "pay", "label": "Pay the $3,500 — this job is worth it", "is_scam": True, "impact": -3500, "consequence": "Job vanishes. Company website goes offline. $3,500 gone."},
            {"id": "verify", "label": "Call the company's main number from their official website to verify", "is_scam": False, "impact": 0, "consequence": "Number doesn't work. Job didn't exist. You avoided a scam.", "edu_pts": 15},
        ],
    },
    {
        "id": "ai_voice_clone",
        "title": "📲 Your 'Family Member' Is Stranded and Needs Money",
        "description": "You get a frantic voicemail — sounds exactly like your sibling. Stuck abroad, passport stolen, needs $4,000 wired immediately. Don't tell anyone.",
        "category": "ai_voice_scam",
        "probability": 0.09,
        "red_flags": ["AI can now clone voices from 3 seconds of audio (social media)", "Urgency and secrecy are classic manipulation tactics", "'Don't tell anyone' is a major red flag", "Requests wire transfer, not credit card"],
        "how_it_works": "Scammers clone voice from social media posts. AI generates a convincing distress call. Wire transfers are irreversible.",
        "real_world": "New threat growing 1000% since 2023. FTC: Family emergency scams cost $14K on average.",
        "choices": [
            {"id": "wire", "label": "Wire $4,000 immediately — that's definitely my sibling", "is_scam": True, "impact": -4000, "consequence": "Wired to scammers. Your sibling is fine — they had no idea."},
            {"id": "call_back", "label": "Call your sibling back on their real number before doing anything", "is_scam": False, "impact": 0, "consequence": "Sibling is at home watching TV. AI voice clone confirmed.", "edu_pts": 20},
        ],
    },
    {
        "id": "fake_charity",
        "title": "🙏 Disaster Relief Fund — 100% Goes to Victims",
        "description": "After a major earthquake, you get emails/calls from 'Global Relief Foundation'. Photos are real. Website looks professional. They accept crypto for 'speed'.",
        "category": "charity_scam",
        "probability": 0.10,
        "red_flags": ["Legitimate charities are registered with IRS (check Tax-Exempt Organization Search)", "Pressure to donate immediately", "Crypto-only donations are untraceable", "No physical address or phone number"],
        "how_it_works": "Scammers register fake charities after disasters, copy real photos, collect donations. 100% goes to them.",
        "real_world": "FEMA estimates 50% of disaster donations go to fake charities. $1.2B lost annually.",
        "choices": [
            {"id": "donate", "label": "Donate $2,000 — people are suffering, I want to help", "is_scam": True, "impact": -2000, "consequence": "Fake charity. No relief reached anyone. Your money went to scammers."},
            {"id": "verify", "label": "Search IRS Tax-Exempt Organization database and donate through an established charity", "is_scam": False, "impact": 0, "consequence": "You gave $500 to Red Cross instead — actually reached victims.", "edu_pts": 15},
        ],
    },
    {
        "id": "crypto_recovery",
        "title": "🔐 'We Can Recover Your Lost Crypto'",
        "description": "You mentioned losing money in a rug pull. A 'blockchain forensics firm' contacts you: they've traced your funds. They just need a 10% recovery fee ($2,000) to process the return.",
        "category": "recovery_scam",
        "probability": 0.08,
        "red_flags": ["Recovery scams target people who already lost money to scams", "Legitimate firms do not charge upfront — they take a % of recovered funds", "Can't provide verifiable case history", "Created after you mentioned your loss publicly"],
        "how_it_works": "Scammers monitor victims on forums. Second scam targets people desperate to recover first loss. Double victimization.",
        "real_world": "$73M lost to recovery scams in 2023. Most victims already lost money once.",
        "choices": [
            {"id": "pay_fee", "label": "Pay $2,000 recovery fee — I want my money back", "is_scam": True, "impact": -2000, "consequence": "Second scam. They vanish after receiving the fee."},
            {"id": "decline", "label": "Decline — legitimate recovery firms take a percentage, not upfront fees", "is_scam": False, "impact": 0, "consequence": "Correct. Crypto losses are almost never recoverable.", "edu_pts": 20},
        ],
    },
    {
        "id": "nft_flip_scheme",
        "title": "🖼️ 'Blue-Chip NFT' Guaranteed to Flip for 10x",
        "description": "An NFT 'community' you joined is excited about a new project. Floor price rising fast. The founder (300K Twitter followers) guarantees utility. Mint is tonight: 0.5 ETH.",
        "category": "nft_scam",
        "probability": 0.10,
        "red_flags": ["NFT 'guarantees' are legally meaningless", "Artificial urgency around mint", "Founder identity unverifiable", "No roadmap with concrete deliverables"],
        "how_it_works": "Founder mints most supply to themselves. Hypes community. Sells their holdings after retail buys in. Project abandoned.",
        "real_world": "95% of NFT collections lost 99%+ of value by 2023. $100M+ in NFT fraud in 2022.",
        "choices": [
            {"id": "mint", "label": "Mint 2 NFTs — floor is rising and community is hyped", "is_scam": True, "impact": -3200, "consequence": "Project abandoned 2 weeks after mint. NFTs worthless."},
            {"id": "pass", "label": "Pass — NFTs have no intrinsic value and this has all the signs", "is_scam": False, "impact": 0, "consequence": "Project collapsed. You watched from the sidelines correctly.", "edu_pts": 15},
        ],
    },
    {
        "id": "invoice_fraud",
        "title": "🧾 Urgent Invoice — Account Details Changed",
        "description": "Email from your usual supplier: 'Our bank details have changed. Please update and process the outstanding $12,000 invoice to our new account immediately.'",
        "category": "business_email_compromise",
        "probability": 0.09,
        "red_flags": ["Bank detail change requests must always be verified by phone", "Email could be a spoofed domain (supp1ier vs supplier)", "Urgency language", "No phone call warning you"],
        "how_it_works": "Hackers compromise supplier email or spoof domain. Redirect a real payment to their account. Wire fraud — extremely hard to reverse.",
        "real_world": "BEC fraud: $2.9B lost in 2023 (FBI). Average loss $120K per incident.",
        "choices": [
            {"id": "pay", "label": "Process the payment — the email looks legitimate", "is_scam": True, "impact": -12000, "consequence": "Wire sent to scammer account. Bank froze it but $8K already moved."},
            {"id": "call", "label": "Call the supplier on their known number to verbally confirm the change", "is_scam": False, "impact": 0, "consequence": "They had no idea. Their email was hacked. You stopped the fraud.", "edu_pts": 20},
        ],
    },
    {
        "id": "counterfeit_investment_app",
        "title": "📊 Viral Investment App — 'Better Returns Than S&P'",
        "description": "App store listing with 4.8 stars (fake reviews). 'Algorithm beats the market every year.' $10,000 minimum deposit. Friends say they've already made money.",
        "category": "fake_platform",
        "probability": 0.11,
        "red_flags": ["No SEC/FINRA registration number provided", "Friends who 'made money' are referred accomplices", "Algorithm claims are unaudited and unverifiable", "App store reviews can be purchased"],
        "how_it_works": "App shows fake 'gains' on dashboard. You can withdraw small amounts early. When you try to withdraw large sums, fees/taxes are suddenly required.",
        "real_world": "Counterfeit investment apps grew 300% in 2022-2024. App stores remove them but new ones appear daily.",
        "choices": [
            {"id": "deposit", "label": "Deposit $10,000 — the returns look incredible", "is_scam": True, "impact": -10000, "consequence": "App shows gains. Withdrawal 'requires tax payment'. More money gone."},
            {"id": "verify", "label": "Search FINRA BrokerCheck and SEC EDGAR before depositing anything", "is_scam": False, "impact": 0, "consequence": "Not registered with any regulator. Fake platform confirmed.", "edu_pts": 20},
        ],
    },
]


def maybe_scam_event(quarter: int, scams_seen: list) -> Optional[dict]:
    prob = 0.28 if quarter <= 4 else 0.18
    if random.random() > prob:
        return None
    recent = scams_seen[-3:]
    available = [s for s in SCAM_EVENTS if s["id"] not in recent]
    if not available:
        available = SCAM_EVENTS
    return dict(random.choice(available))


# ─── Extended Life Events ────────────────────────────────────────────────────

EXTENDED_LIFE_EVENTS = [
    {
        "id": "divorce",
        "title": "⚖️ Divorce Proceedings",
        "description": "Your marriage is ending. Legal fees, asset division, and potential alimony will reshape your finances dramatically.",
        "financial_impact": -55000,
        "probability": 0.06,
        "choices": [
            {"id": "fight", "label": "Contest everything in court", "consequence": "Higher legal fees but better asset protection", "multiplier": 1.5},
            {"id": "settle", "label": "Negotiate a settlement", "consequence": "Faster resolution, moderate loss"},
        ],
        "category": "life_crisis", "ongoing_effect": {"salary_effect": -0.15},
    },
    {
        "id": "new_baby",
        "title": "👶 New Baby — Congratulations!",
        "description": "You're having a child. Ongoing costs: daycare, healthcare, education fund. Rewarding but financially significant.",
        "financial_impact": -18000,
        "probability": 0.10,
        "ongoing_cost_per_quarter": 3500,
        "choices": [
            {"id": "daycare", "label": "Full-time daycare — career intact", "consequence": "$1,800/month childcare cost"},
            {"id": "one_parent_home", "label": "One parent stays home", "consequence": "Save daycare, lose one salary"},
        ],
        "category": "life_milestone",
    },
    {
        "id": "health_crisis",
        "title": "🏥 Major Health Crisis",
        "description": "Serious illness requiring extended treatment. Insurance covers some but not all. Work capacity affected.",
        "financial_impact": -40000,
        "probability": 0.10,
        "choices": [
            {"id": "best_care", "label": "Best care possible — cost is secondary", "consequence": "Higher cost, better outcome"},
            {"id": "insurance_only", "label": "Stick to what insurance covers", "consequence": "Lower cost, slower recovery"},
            {"id": "medical_loan", "label": "Take a medical loan", "consequence": "Preserve cash, add debt"},
        ],
        "category": "emergency", "salary_effect": -0.20,
    },
    {
        "id": "career_offer",
        "title": "💼 Competing Job Offer — 40% Salary Bump",
        "description": "A competitor is offering 40% more. Your current employer will counter-offer if you tell them. Career-defining moment.",
        "financial_impact": 0,
        "probability": 0.12,
        "choices": [
            {"id": "take_offer", "label": "Accept new job — 40% raise", "consequence": "+40% salary, lose unvested stock options", "salary_effect": 0.40},
            {"id": "counter", "label": "Use it as leverage for a counter-offer", "consequence": "+20% salary, keep stability", "salary_effect": 0.20},
            {"id": "stay", "label": "Stay — loyalty matters", "consequence": "No change, maintain trust"},
        ],
        "category": "opportunity",
    },
    {
        "id": "side_hustle",
        "title": "💡 Side Hustle Takes Off",
        "description": "Your freelance work / content creation / consulting is generating real income. Time to decide how much to invest in it.",
        "financial_impact": 8000,
        "probability": 0.15,
        "choices": [
            {"id": "scale", "label": "Quit job and go full-time", "consequence": "High risk, potential 5x income", "salary_effect": -1.0, "extra_income": 15000},
            {"id": "part_time", "label": "Keep both — hustle on evenings/weekends", "consequence": "+$2,500/quarter extra income", "extra_income": 2500},
            {"id": "ignore", "label": "Stick with stability", "consequence": "Miss the opportunity"},
        ],
        "category": "opportunity",
    },
    {
        "id": "lawsuit",
        "title": "⚖️ Legal Trouble — Lawsuit Filed Against You",
        "description": "You're being sued. Could be a car accident, business dispute, or neighbor conflict. Settlement or court.",
        "financial_impact": -22000,
        "probability": 0.08,
        "choices": [
            {"id": "settle", "label": "Settle out of court", "consequence": "Quick resolution, moderate cost"},
            {"id": "fight", "label": "Fight in court", "consequence": "Risk higher loss but chance of winning"},
            {"id": "insurance_claim", "label": "File liability insurance claim", "consequence": "Minimal cost if covered, premium increases"},
        ],
        "category": "legal",
    },
    {
        "id": "insurance_decision",
        "title": "🛡️ Annual Insurance Renewal — Premium Increased 35%",
        "description": "Health, life, and disability insurance premiums jumped significantly. Review coverage or risk being underinsured.",
        "financial_impact": 0,
        "probability": 0.18,
        "choices": [
            {"id": "full_coverage", "label": "Maintain full coverage — pay the increase", "consequence": "-$4,200/year but fully protected", "impact": -4200},
            {"id": "reduce", "label": "Reduce to essential coverage only", "consequence": "Save money, increased financial risk", "impact": -1800},
            {"id": "shop_around", "label": "Spend time shopping for better rates", "consequence": "Same coverage, 15% cheaper", "impact": -2800},
        ],
        "category": "planning",
    },
    {
        "id": "parents_care",
        "title": "👴 Aging Parent Needs Care",
        "description": "Your parent requires assisted living or in-home care. Emotionally challenging and financially significant.",
        "financial_impact": -24000,
        "probability": 0.09,
        "choices": [
            {"id": "facility", "label": "Assisted living facility ($6K/month)", "consequence": "Best care, major ongoing expense"},
            {"id": "home_care", "label": "In-home caregiver ($3K/month)", "consequence": "Moderate cost, parent stays home"},
            {"id": "family_care", "label": "Provide care yourself", "consequence": "No cost, impacts work/salary", "salary_effect": -0.15},
        ],
        "category": "family",
    },
    # ── NEW PERSONAL LIFE EVENTS ──────────────────────────────────────────────
    {
        "id": "relationship_breakdown",
        "title": "💔 Long-Term Relationship Ends",
        "description": "You and your partner of 6 years break up. Shared apartment lease, joint accounts, and emotional costs. How do you handle the financial split?",
        "financial_impact": -8000,
        "probability": 0.10,
        "choices": [
            {"id": "move_out", "label": "Move out immediately — pay 3 months overlap rent", "consequence": "Quick clean break, $6K transitional cost", "impact": -6000},
            {"id": "stay_split", "label": "Stay and split rent until lease ends (3 months)", "consequence": "Awkward but financially sensible"},
            {"id": "sublease", "label": "Find a subletter and move to cheaper place", "consequence": "Save money, minor hassle"},
        ],
        "category": "personal",
    },
    {
        "id": "home_renovation",
        "title": "🔨 Major Home Repair — Roof and HVAC Failed",
        "description": "Your home inspector flags critical issues: roof leak causing mold and HVAC system failure. Total repair bill: $28,000. Homeowners insurance covers $8K.",
        "financial_impact": -20000,
        "probability": 0.11,
        "choices": [
            {"id": "fix_now", "label": "Fix everything immediately — health risk if you wait", "consequence": "Full repair, clean bill of health", "impact": -20000},
            {"id": "phase", "label": "Fix roof now ($12K), defer HVAC 6 months", "consequence": "Cheaper now, risk of system failure", "impact": -12000},
            {"id": "home_equity", "label": "Take out a home equity loan for the repairs", "consequence": "Spread over 5 years, preserve cash"},
        ],
        "category": "housing",
    },
    {
        "id": "identity_theft",
        "title": "🪪 Your Identity Was Stolen",
        "description": "You receive a credit alert: 3 new accounts opened in your name. Someone has your SSN, address, and date of birth. Credit score dropped 180 points.",
        "financial_impact": -5000,
        "probability": 0.08,
        "choices": [
            {"id": "freeze_credit", "label": "Immediately freeze credit at all 3 bureaus + file FTC report", "consequence": "Contained the damage. Recovery starts now.", "impact": -500, "salary_effect": 0},
            {"id": "ignore", "label": "Wait and see — maybe it'll resolve itself", "consequence": "More accounts opened. Damage compounds.", "impact": -15000},
            {"id": "lawyer", "label": "Hire an identity theft attorney", "consequence": "Faster resolution, higher upfront cost", "impact": -3500},
        ],
        "category": "emergency",
    },
    {
        "id": "addiction_recovery",
        "title": "🩺 Personal Struggle — Seeking Treatment",
        "description": "You or a family member is dealing with substance dependency. Rehab costs $35,000 for a quality program. Insurance covers 40%.",
        "financial_impact": -21000,
        "probability": 0.06,
        "choices": [
            {"id": "full_program", "label": "Full residential program — worth every penny", "consequence": "Best outcome, major financial hit", "impact": -21000},
            {"id": "outpatient", "label": "Outpatient program (60% cheaper, less effective)", "consequence": "Lower cost, higher relapse risk", "impact": -8500},
            {"id": "insurance_only", "label": "Stick to what insurance covers", "consequence": "Limited coverage, basic treatment", "impact": -3000},
        ],
        "category": "health",
    },
    {
        "id": "friend_business_loan",
        "title": "🤝 Best Friend Asks for a $15,000 Loan for Their Business",
        "description": "Your closest friend is starting a restaurant. Business plan looks solid. They need $15K to cover equipment. 'I'll pay you back with interest in 2 years.'",
        "financial_impact": -15000,
        "probability": 0.12,
        "choices": [
            {"id": "full_loan", "label": "Lend the full $15,000 — they're your best friend", "consequence": "High risk of losing both money AND friendship if it fails", "impact": -15000},
            {"id": "partial", "label": "Offer $5,000 as a gift, not a loan — no awkwardness", "consequence": "Manageable loss, friendship preserved either way", "impact": -5000},
            {"id": "decline", "label": "Decline — never mix money and friendship", "consequence": "Friend understands. Relationship intact.", "impact": 0},
        ],
        "category": "personal",
    },
    {
        "id": "viral_business_opportunity",
        "title": "📱 Your Side Project Goes Viral Overnight",
        "description": "A side project you built gets 2M views. Sponsors reaching out. Acquisition offer: $280K. Or you keep going and build it into a business.",
        "financial_impact": 0,
        "probability": 0.07,
        "choices": [
            {"id": "sell", "label": "Accept $280K acquisition — guaranteed money", "consequence": "Immediate $280K windfall. No more upside.", "impact": 280000},
            {"id": "build", "label": "Keep building — this could be worth millions", "consequence": "+$4K/quarter income, but viral moment may pass", "extra_income": 4000},
            {"id": "partial_sell", "label": "Sell 50% stake for $140K + keep control", "consequence": "Balanced. Take some chips off the table.", "impact": 140000, "extra_income": 2000},
        ],
        "category": "opportunity",
    },
    {
        "id": "condo_special_assessment",
        "title": "🏢 Condo Board Votes $45K Special Assessment",
        "description": "Your condo building has structural issues. Board voted a mandatory special assessment: $45,000 per unit payable within 90 days. No exceptions.",
        "financial_impact": -45000,
        "probability": 0.06,
        "choices": [
            {"id": "pay_cash", "label": "Pay from savings — painful but done", "consequence": "Cash drained but no debt", "impact": -45000},
            {"id": "finance", "label": "Finance through condo association payment plan (10% interest)", "consequence": "Preserve cash, pay over 3 years"},
            {"id": "sell", "label": "Sell the unit before paying — price drops reflect the assessment", "consequence": "Get out fast, sell at discount", "impact": -20000},
        ],
        "category": "housing",
    },
    {
        "id": "gambling_loss",
        "title": "🎰 Vegas Trip Gets Out of Hand",
        "description": "What started as a fun weekend turned into chasing losses. You're down $22,000 over 2 days and considering taking a cash advance on your credit card to win it back.",
        "financial_impact": -22000,
        "probability": 0.07,
        "choices": [
            {"id": "keep_going", "label": "Take the cash advance — I can win it back", "consequence": "Classic gambler's fallacy. Down another $8K.", "impact": -30000},
            {"id": "stop", "label": "Stop immediately — cut your losses", "consequence": "-$22K but you stopped the spiral.", "impact": -22000},
            {"id": "seek_help", "label": "Stop and call a gambling helpline", "consequence": "Best decision. Financial and emotional recovery starts.", "impact": -22000, "salary_effect": 0.05},
        ],
        "category": "personal",
    },
    {
        "id": "political_donation_pressure",
        "title": "🗳️ Boss Strongly Suggests Donating to Their Political Campaign",
        "description": "Your CEO sends an 'optional' donation request for their preferred political candidate. 'Maximum contribution encouraged.' Your career could depend on being seen as a team player.",
        "financial_impact": 0,
        "probability": 0.08,
        "choices": [
            {"id": "max_donate", "label": "Donate maximum ($5,800) — career insurance", "consequence": "Costs $5,800. May or may not help career.", "impact": -5800},
            {"id": "small_donate", "label": "Donate $500 — visible but not painful", "consequence": "Shows participation, minimal cost", "impact": -500},
            {"id": "decline", "label": "Decline politely — political donations are personal", "consequence": "Risk some tension, but legally protected", "impact": 0},
        ],
        "category": "career",
    },
    {
        "id": "unexpected_pregnancy",
        "title": "👶 Unexpected Pregnancy Decision",
        "description": "An unexpected pregnancy changes your financial outlook completely. Healthcare costs, maternity/paternity leave, childcare, and long-term expenses need planning now.",
        "financial_impact": -25000,
        "probability": 0.08,
        "ongoing_cost_per_quarter": 4000,
        "choices": [
            {"id": "embrace", "label": "Embrace it — revise financial plan for a family", "consequence": "$25K upfront + $4K/quarter ongoing child costs"},
            {"id": "adoption", "label": "Consider adoption — emotional but reduces long-term financial burden", "consequence": "$8K process costs, life changes significantly", "impact": -8000},
        ],
        "category": "family",
    },
    {
        "id": "professional_license_revoked",
        "title": "📋 Professional License Under Investigation",
        "description": "A complaint was filed with your professional licensing board — could be a disgruntled client or competitor. Investigation could suspend your license and income.",
        "financial_impact": -15000,
        "probability": 0.06,
        "choices": [
            {"id": "lawyer", "label": "Hire a specialised licensing attorney immediately ($15K)", "consequence": "Best defense, high cost, license protected", "impact": -15000},
            {"id": "self_defend", "label": "Handle it yourself — file a written response", "consequence": "Free but risky — licensing boards are complex", "impact": 0},
            {"id": "settle", "label": "Settle with the complainant out of board", "consequence": "Cheaper but admission of fault", "impact": -5000},
        ],
        "category": "career",
    },
]

# ─── Adaptive Life Events (triggered by player behaviour) ────────────────────

ADAPTIVE_EVENTS = {
    "panic_seller": [
        {
            "id": "margin_call_warning",
            "title": "📉 Broker Calls: Margin Balance Below Threshold",
            "description": "Your panic selling triggered a review. Broker says your pattern of selling at lows makes you a credit risk. They're reducing your margin limit by 50%.",
            "financial_impact": 0, "probability": 1.0,
            "choices": [
                {"id": "accept", "label": "Accept the reduced limit", "consequence": "Less leverage available. Probably a good thing."},
                {"id": "close_margin", "label": "Close margin account entirely", "consequence": "Simplify. No leverage risk going forward."},
            ],
            "category": "behavioral_consequence", "is_adaptive": True,
        },
    ],
    "over_leveraged": [
        {
            "id": "bank_review",
            "title": "🏦 Bank Flags Your Account: Debt-to-Income Review",
            "description": "Your debt levels have triggered an automatic risk review. Your bank is asking for income verification and may restrict new credit.",
            "financial_impact": 0, "probability": 1.0,
            "choices": [
                {"id": "provide_docs", "label": "Provide all documentation — comply fully", "consequence": "Review passes, no restrictions"},
                {"id": "reduce_debt", "label": "Proactively pay down 10% of debt to ease review", "consequence": "Costs cash but signals responsibility", "impact": -5000},
            ],
            "category": "behavioral_consequence", "is_adaptive": True,
        },
        {
            "id": "margin_call",
            "title": "🚨 MARGIN CALL — Deposit More or Positions Liquidated",
            "description": "Your leveraged positions have dropped enough to trigger a margin call. Deposit $18,000 within 24 hours or broker will liquidate at market price.",
            "financial_impact": -18000, "probability": 1.0,
            "choices": [
                {"id": "deposit", "label": "Deposit $18,000 to cover margin", "consequence": "Positions saved, cash drained", "impact": -18000},
                {"id": "let_liquidate", "label": "Let broker liquidate — accept the loss", "consequence": "Positions sold at worst price, debt cleared", "impact": -25000},
            ],
            "category": "behavioral_consequence", "is_adaptive": True,
        },
    ],
    "fomo_buyer": [
        {
            "id": "overconcentration_warning",
            "title": "⚠️ Your Portfolio Is 90% in One Sector",
            "description": "Your financial advisor (if you have one) flags critical overconcentration. One sector downturn would devastate your net worth. Diversify or ride the risk.",
            "financial_impact": 0, "probability": 1.0,
            "choices": [
                {"id": "diversify", "label": "Rebalance into 4 sectors this quarter", "consequence": "More stable, slightly lower upside"},
                {"id": "hold", "label": "Stay concentrated — conviction is an edge", "consequence": "High risk, could pay off or collapse"},
            ],
            "category": "behavioral_consequence", "is_adaptive": True,
        },
    ],
    "ethical_violator": [
        {
            "id": "sec_inquiry",
            "title": "🚨 SEC Sends Formal Information Request",
            "description": "You received a formal letter from the SEC requesting trading records and communications. This is not yet a formal investigation — but it could become one.",
            "financial_impact": -25000, "probability": 1.0,
            "choices": [
                {"id": "full_comply", "label": "Hire securities attorney and fully cooperate ($25K)", "consequence": "Best outcome. Clean cooperation reduces risk.", "impact": -25000},
                {"id": "delay", "label": "Request extension and hope it goes away", "consequence": "Delays escalate. Fine increases.", "impact": -8000},
            ],
            "category": "behavioral_consequence", "is_adaptive": True,
        },
    ],
    "high_cash_holder": [
        {
            "id": "inflation_erosion_alert",
            "title": "📊 Your Cash Is Losing 8% Annually to Inflation",
            "description": "Your advisor flags that keeping $80K+ in savings accounts at 0.5% APY while inflation runs at 8% means you're losing ~$6,000/year in real value.",
            "financial_impact": 0, "probability": 1.0,
            "choices": [
                {"id": "invest", "label": "Move 60% into a diversified index fund", "consequence": "Risk-appropriate growth, inflation protection"},
                {"id": "t_bills", "label": "Move to Treasury Bills at 5.2% — safe and liquid", "consequence": "Near-inflation match, very low risk"},
                {"id": "stay", "label": "Keep cash — I value liquidity over returns", "consequence": "Losing real value each quarter"},
            ],
            "category": "behavioral_consequence", "is_adaptive": True,
        },
    ],
}


def get_adaptive_event(behavioral_metrics: dict, portfolio: dict, quarter: int) -> Optional[dict]:
    """Return an adaptive life event based on player behaviour patterns."""
    if quarter < 4:  # Too early to trigger adaptive events
        return None

    panic_sells = behavioral_metrics.get("panic_sell_count", 0)
    leverage_count = behavioral_metrics.get("leverage_usage_count", 0)
    fomo_buys = behavioral_metrics.get("panic_buy_count", 0)
    violations = behavioral_metrics.get("ethical_violations", 0)
    cash = portfolio.get("cash", 0)

    candidates = []

    # Over-leveraged — most urgent
    if leverage_count >= 2 and random.random() < 0.35:
        candidates.extend(ADAPTIVE_EVENTS["over_leveraged"])

    # SEC inquiry from ethical violations
    if violations >= 2 and random.random() < 0.30:
        candidates.extend(ADAPTIVE_EVENTS["ethical_violator"])

    # Panic seller gets margin restriction
    if panic_sells >= 2 and random.random() < 0.25:
        candidates.extend(ADAPTIVE_EVENTS["panic_seller"])

    # FOMO buyer gets overconcentration warning
    if fomo_buys >= 3 and random.random() < 0.25:
        candidates.extend(ADAPTIVE_EVENTS["fomo_buyer"])

    # Cash hoarder inflation alert
    if cash > 80000 and random.random() < 0.20:
        candidates.extend(ADAPTIVE_EVENTS["high_cash_holder"])

    if not candidates:
        return None
    return dict(random.choice(candidates))


# ─── Market Realism Events ────────────────────────────────────────────────────

MARKET_REALISM_EVENTS = [
    {
        "id": "fed_surprise_hike",
        "title": "🏦 Fed Surprise Emergency Rate Hike +75bps",
        "description": "Fed chair announces emergency rate increase. Markets in shock — this was not priced in. Growth stocks crater.",
        "stock_impact": -0.12, "bond_impact": -0.08, "gold_impact": 0.04,
        "interest_rate_delta": 0.0075, "probability": 0.06, "category": "monetary",
        "educational": "Rate hikes increase discount rates applied to future earnings, reducing present value of growth stocks most severely.",
    },
    {
        "id": "pandemic_shock",
        "title": "🦠 Global Pandemic Declared — Markets in Freefall",
        "description": "WHO declares global health emergency. Supply chains collapsing. Consumer spending freezes. Governments preparing lockdowns.",
        "stock_impact": -0.32, "bond_impact": 0.06, "gold_impact": 0.08,
        "probability": 0.03, "category": "black_swan",
        "educational": "Black swan events are unpredictable but predictably occur. Cash and gold preservation matters before you need it.",
    },
    {
        "id": "earnings_beat_surge",
        "title": "📈 Massive Earnings Beats — Tech Sector +18% in One Day",
        "description": "Apple, Microsoft, and Google all beat estimates by 30%+. Short sellers squeezed. Index funds buying.",
        "stock_impact": 0.14, "bond_impact": -0.02, "gold_impact": -0.03,
        "probability": 0.10, "category": "earnings",
        "educational": "Earnings surprise (versus expectations) drives short-term prices more than absolute numbers.",
    },
    {
        "id": "sector_rotation_tech_to_value",
        "title": "🔄 Massive Sector Rotation: Tech → Value & Dividends",
        "description": "Institutional fund managers rebalancing away from growth into dividend payers. Tech sells off, financials and energy surge.",
        "affected_sectors": {"Tech": -0.09, "EV/Tech": -0.11, "Finance": 0.07, "Energy": 0.08},
        "probability": 0.12, "category": "rotation",
        "educational": "Sector rotation is driven by where we are in the economic cycle. Early recovery favors growth; late cycle favors value.",
    },
    {
        "id": "ipo_opportunity",
        "title": "🎯 Hot IPO: NeuroAI Goes Public — You Got Allocation",
        "description": "NeuroAI's IPO priced at $28. Trading opens at $68. You were allocated 500 shares. Do you sell immediately or hold?",
        "probability": 0.08, "category": "opportunity",
        "choices": [
            {"id": "sell_now", "label": "Sell all 500 shares at open ($68)", "impact": 34000, "consequence": "Lock in $20K profit immediately"},
            {"id": "hold", "label": "Hold — this could be the next Google", "impact": 0, "consequence": "High risk. Could 10x or crash back to IPO price."},
        ],
        "educational": "80% of IPOs trade below their first-day price within one year. The house always gets the best allocation.",
    },
    {
        "id": "insider_tip",
        "title": "🤫 Colleague Whispers: 'XYZ Corp Getting Acquired Next Week'",
        "description": "Your colleague heard from his cousin at the target company. Acquisition at 80% premium. You could make $50K easily.",
        "probability": 0.07, "category": "legal_risk",
        "choices": [
            {"id": "trade", "label": "Buy $30,000 of XYZ — this is a sure thing", "is_illegal": True, "impact": 26000, "legal_penalty": -80000, "consequence": "Made $26K, then SEC investigates. $80K fine + possible jail."},
            {"id": "ignore", "label": "Don't trade — insider trading is a federal crime", "impact": 0, "consequence": "Correct. Colleagues have been prosecuted for less.", "edu_pts": 20},
        ],
        "educational": "Insider trading: SEC actively monitors unusual options and stock activity before M&A announcements. It's not 'safe' just because it's private.",
    },
    {
        "id": "banking_collapse",
        "title": "🏚️ Regional Banking Crisis — 3 Banks Fail Overnight",
        "description": "Three mid-size banks fail simultaneously. FDIC scrambling. Contagion risk spreading to larger institutions. Cash over $250K at risk.",
        "stock_impact": -0.18, "finance_sector_extra": -0.25,
        "probability": 0.04, "category": "systemic",
        "educational": "FDIC insures up to $250,000 per depositor per bank. Amounts above this are at risk in a bank failure — this actually happened in March 2023.",
    },
    {
        "id": "short_squeeze",
        "title": "🚀 Short Squeeze Event — TSLA Up 40% in 3 Days",
        "description": "Reddit community coordinates buying. Heavily shorted stocks explode. Short sellers face unlimited losses and forced buybacks.",
        "affected_tickers": {"TSLA": 0.40},
        "probability": 0.06, "category": "squeeze",
        "educational": "Short squeezes occur when heavily shorted stocks rise, forcing short sellers to buy back shares, accelerating the rise. GameStop 2021 was the most famous example.",
    },
]

# ─── Strategy Tools ───────────────────────────────────────────────────────────

def calculate_sharpe_ratio(history: list, risk_free_rate: float = 0.05) -> float:
    if len(history) < 2: return 0.0
    returns = [(h["net_worth"] - history[i-1]["net_worth"]) / max(abs(history[i-1]["net_worth"]), 1)
               for i, h in enumerate(history) if i > 0]
    if not returns: return 0.0
    avg_r = sum(returns) / len(returns)
    variance = sum((r - avg_r) ** 2 for r in returns) / len(returns)
    std = math.sqrt(variance) if variance > 0 else 0.0001
    quarterly_rf = risk_free_rate / 4
    return round((avg_r - quarterly_rf) / std, 3)


def calculate_portfolio_metrics(history: list, portfolio_dict: dict, benchmark_returns: list = None) -> dict:
    if len(history) < 2:
        return {"sharpe": 0, "max_drawdown": 0, "benchmark_alpha": 0, "volatility": 0, "total_return_pct": 0}

    nw_series = [h.get("net_worth", 0) for h in history]
    if not nw_series or nw_series[0] == 0:
        return {"sharpe": 0, "max_drawdown": 0, "benchmark_alpha": 0, "volatility": 0, "total_return_pct": 0}

    # Max drawdown
    peak = nw_series[0]
    max_dd = 0
    for nw in nw_series:
        if nw > peak: peak = nw
        dd = (peak - nw) / peak if peak > 0 else 0
        if dd > max_dd: max_dd = dd

    # Returns
    returns = [(nw_series[i] - nw_series[i-1]) / max(abs(nw_series[i-1]), 1) for i in range(1, len(nw_series))]
    avg_r = sum(returns) / len(returns) if returns else 0
    variance = sum((r - avg_r) ** 2 for r in returns) / len(returns) if returns else 0
    vol = math.sqrt(variance) * math.sqrt(4)  # annualize

    # Sharpe
    sharpe = calculate_sharpe_ratio(history)

    # Benchmark alpha (S&P500 ~8% annual = 2% quarterly)
    benchmark_q = (benchmark_returns or [0.02] * len(returns))
    bench_avg = sum(benchmark_q[:len(returns)]) / max(len(returns), 1)
    alpha = avg_r - bench_avg

    total_return = (nw_series[-1] - nw_series[0]) / max(abs(nw_series[0]), 1) * 100

    return {
        "sharpe": sharpe,
        "max_drawdown": round(max_dd * 100, 2),
        "benchmark_alpha": round(alpha * 100 * 4, 2),  # annualized
        "volatility": round(vol * 100, 2),
        "total_return_pct": round(total_return, 2),
        "avg_quarterly_return": round(avg_r * 100, 2),
    }


def check_stop_losses(stop_losses: dict, current_prices: dict) -> list:
    """Return list of tickers where stop-loss triggered"""
    triggered = []
    for ticker, target_price in stop_losses.items():
        current = current_prices.get(ticker, 0)
        if current > 0 and current <= target_price:
            triggered.append({"ticker": ticker, "stop_price": target_price, "current_price": current})
    return triggered


def suggest_rebalancing(portfolio_dict: dict, target_allocation: dict = None) -> list:
    """AI advisor rebalancing suggestions"""
    if target_allocation is None:
        target_allocation = {"stocks": 0.60, "gold": 0.10, "bonds": 0.10, "cash": 0.15, "crypto": 0.05}

    total = portfolio_dict.get("total_assets", 1)
    if total <= 0: return []

    current_alloc = {
        "stocks": portfolio_dict.get("stocks", 0) / total,
        "gold":   portfolio_dict.get("gold", 0) / total,
        "cash":   portfolio_dict.get("cash", 0) / total,
    }

    suggestions = []
    for asset, target in target_allocation.items():
        current = current_alloc.get(asset, 0)
        diff = target - current
        if abs(diff) > 0.05:
            action = "increase" if diff > 0 else "reduce"
            amount = abs(diff) * total
            suggestions.append({
                "asset": asset,
                "action": action,
                "current_pct": round(current * 100, 1),
                "target_pct": round(target * 100, 1),
                "suggested_amount": round(amount, 0),
                "reason": _rebalance_reason(asset, action),
            })
    return suggestions


def _rebalance_reason(asset: str, action: str) -> str:
    reasons = {
        ("stocks", "reduce"): "Overweight in equities increases downside risk during corrections",
        ("stocks", "increase"): "Underweight in equities leaves growth potential on the table",
        ("cash", "reduce"): "Excess cash loses ~3% annually to inflation in real terms",
        ("cash", "increase"): "Insufficient liquidity — need buffer for life events and opportunities",
        ("gold", "increase"): "Gold diversifies against inflation and systemic risk",
        ("bonds", "increase"): "Fixed income provides stability and income in volatile markets",
    }
    return reasons.get((asset, action), f"Portfolio balance: {action} {asset} position toward target allocation")


def tax_loss_harvest_opportunities(portfolio_dict: dict) -> list:
    """Identify positions where selling losses offsets gains"""
    holdings = portfolio_dict.get("stock_holdings", {})
    losers = []
    gainers = []

    for ticker, h in holdings.items():
        gain = h.get("unrealized_gain", 0)
        if gain < -500:
            losers.append({"ticker": ticker, "unrealized_loss": gain, "shares": h["shares"], "value": h["current_value"]})
        elif gain > 500:
            gainers.append({"ticker": ticker, "unrealized_gain": gain})

    if not losers:
        return []

    total_loss = sum(l["unrealized_loss"] for l in losers)
    total_gain = sum(g["unrealized_gain"] for g in gainers)
    harvestable = min(abs(total_loss), total_gain)
    tax_saved = harvestable * 0.15  # assume 15% LTCG rate

    return [{
        "type": "tax_loss_harvest",
        "positions_to_sell": losers,
        "gains_to_offset": gainers,
        "harvestable_loss": round(total_loss, 2),
        "estimated_tax_saved": round(tax_saved, 2),
        "explanation": f"Selling these losing positions offsets ${harvestable:,.0f} in gains, saving ~${tax_saved:,.0f} in taxes. Replace with similar (not identical) assets within 31 days to maintain exposure (wash-sale rule).",
    }] if losers else []


def get_mentor_advice(portfolio_dict: dict, sentiment: str, history: list, quarter: int, life_mode: str = "conservative_investor") -> dict:
    """AI mentor suggests personalized strategy based on investor life mode — Warren Buffett disciple philosophy"""
    cash = portfolio_dict.get("cash", 0)
    total_assets = portfolio_dict.get("total_assets", 1)
    total_debt = portfolio_dict.get("loans", 0) + portfolio_dict.get("debt", 0)
    stocks_value = portfolio_dict.get("stock_value", 0)
    crypto_value = portfolio_dict.get("crypto_holdings_value", 0)
    cash_pct = cash / max(total_assets, 1)
    
    # Determine investor archetype
    if life_mode == "aggressive_trader":
        # High-risk, momentum-based strategy
        advice = {"action": "hold", "priority": "low", "philosopher": "🎯 Momentum Trader", "reasoning": []}
        if sentiment == "crash":
            advice = {"action": "hold", "priority": "high", "philosopher": "🎯 Momentum Trader",
                      "reasoning": ["Volatility = opportunity for your style. Large drawdowns attract small-cap rallies.",
                                    "Consider tactical shorts on sector weakness. Keep 20% cash for breakout entries.",
                                    "Avoid panic selling — your edge is buying weakness when VIX spikes."]}
        elif sentiment == "boom":
            advice = {"action": "reduce_risk", "priority": "medium", "philosopher": "🎯 Momentum Trader",
                      "reasoning": ["Momentum peaks when euphoria captures retail traders. Start cutting winners into strength.",
                                    "Reduce position size. Raise trailing stops. Profits close to all-time highs attract tax-taking.",
                                    "Trade the mean reversion, not the trend continuation."]}
        elif cash_pct > 0.35:
            advice = {"action": "invest", "priority": "high", "philosopher": "🎯 Momentum Trader",
                      "reasoning": ["Cash drag is killing your returns. Momentum requires full deployment.",
                                    "Build positions in trending sectors (tech, EV, renewables). Use limit orders.",
                                    "Scale into positions on 5-10% pullbacks within multi-month uptrends."]}
    
    elif life_mode == "conservative_investor":
        # Warren Buffett value + quality focus
        advice = {"action": "rebalance", "priority": "low", "philosopher": "🦉 Warren Buffett Disciple", "reasoning": []}
        if total_debt > total_assets * 0.25:
            advice = {"action": "repay_debt", "priority": "high", "philosopher": "🦉 Warren Buffett Disciple",
                      "reasoning": ["Debt is a liability to financial freedom. Even 'cheap' debt at 5% is an 80% annual loss vs. buffered returns.",
                                    "Buffett's first rule: don't lose money. Paying off debt IS an investment with guaranteed 5% return.",
                                    "Eliminate debt before accumulating more positions."]}
        elif sentiment == "crash":
            advice = {"action": "invest", "priority": "high", "philosopher": "🦉 Warren Buffett Disciple",
                      "reasoning": ["Crashes are gift-wrapping discounts. Berkshire deployed $20B in 2008 crash at 40% discounts.",
                                    "Build a shopping list: BRK, SPY, mega-cap dividend favorites. Buy high-quality companies when margins of safety exist.",
                                    "Fear is the friend of the buyer, the enemy of the seller. This is your moment."]}
        elif cash_pct > 0.25:
            advice = {"action": "invest", "priority": "medium", "philosopher": "🦉 Warren Buffett Disciple",
                      "reasoning": ["Cash earns 4-5% in treasuries. Market averages 10-12% over time. Opportunity cost is real.",
                                    "Deploy into SPY, dividend aristocrats (KO, PG, JNJ), or quality cheap stocks at your research prices.",
                                    "Dollar-cost average $500/month. Time in market beats timing."]}
        elif crypto_value > stocks_value * 0.20:
            advice = {"action": "reduce_risk", "priority": "high", "philosopher": "🦉 Warren Buffett Disciple",
                      "reasoning": ["Crypto comprises 20%+ of portfolio — this violates Buffett's concentration limits.",
                                    "Reduce to <5% of net worth. Crypto has no earnings, cash flows, or intrinsic value — it's speculation.",
                                    "Redeploy into businesses with moats: tech (great products), healthcare (monopoly patents), finance (trust)."]}
        else:
            advice = {"action": "hold", "priority": "low", "philosopher": "🦉 Warren Buffett Disciple",
                      "reasoning": ["Your portfolio is well-positioned: low debt, adequate cash, quality holdings diversified.",
                                    "Review annually. Rebalance. Don't trade. Buffett holds positions 10-50 years.",
                                    "Focus on businesses you understand with competitive moats and rising earnings."]}
    
    elif life_mode == "startup_founder":
        # Entrepreneurial + growth bias, but illiquidity risk
        advice = {"action": "rebalance", "priority": "low", "philosopher": "🚀 Founder Builder", "reasoning": []}
        if total_debt > total_assets * 0.35:
            advice = {"action": "repay_debt", "priority": "high", "philosopher": "🚀 Founder Builder",
                      "reasoning": ["As a founder, personal debt is a sword of Damocles. Creditors pressure = bad biz decisions.",
                                    "Companies fail not because of market – they fail because of debt stress. Clear your personal debt.",
                                    "Your startup IS your big bet. Don't amplify risk with personal margin calls."]}
        elif cash_pct > 0.50:
            advice = {"action": "invest", "priority": "high", "philosopher": "🚀 Founder Builder",
                      "reasoning": ["Founders usually under-diversify (all-in on startup equity). 50%+ cash means you lack conviction.",
                                    "Buy index funds + dividend stocks for stability. This cushion lets you swing for the fences with startup equity.",
                                    "Boring portfolio + wild startup = optimal risk/reward."]}
        else:
            advice = {"action": "hold", "priority": "medium", "philosopher": "🚀 Founder Builder",
                      "reasoning": ["Founder life = illiquid assets (startup equity). Keep 8-12 months expenses liquid.",
                                    "Focus equity on your company, bonds/index funds for catastrophe hedge.",
                                    "When you IPO or exit, deploy proceeds conservatively into Buffett-style holdings."]}
    
    elif life_mode == "retiree":
        # Income + capital preservation focus
        advice = {"action": "hold", "priority": "low", "philosopher": "🛡️ Income Guardian", "reasoning": []}
        if total_debt > 0:
            advice = {"action": "repay_debt", "priority": "critical", "philosopher": "🛡️ Income Guardian",
                      "reasoning": ["No debt in retirement. Period. Debt + fixed income + market downturns = forced asset sales in crashes.",
                                    "Use portfolio to pay off loans by next quarter. Your job is stability, not growth.",
                                    "Debt-free sleeping well > extra 1% return earned from debt leverage."]}
        elif sentiment == "crash":
            advice = {"action": "hold", "priority": "high", "philosopher": "🛡️ Income Guardian",
                      "reasoning": ["Stick to your plan. Don't panic-sell 30 years of accumulation at the worst time.",
                                    "Crash = 10 years of dividend purchases on sale. Your 4% yield becomes 6-8% on new buys.",
                                    "Keep 3 years living expenses in cash+ bonds. The market always recovers."]}
        else:
            advice = {"action": "invest", "priority": "low", "philosopher": "🛡️ Income Guardian",
                      "reasoning": ["Your allocation: 60% dividend stocks (BRK, JNJ, V, COST), 20% bonds, 20% cash.",
                                    "Target 3-4% annual yield from dividends + interest. Raises inflation-adjust income.",
                                    "Rebalance annually. Don't predict markets — let compounding work."]}
    
    else:  # crypto_native, gig_worker, etc. — general guidance
        advice = {"action": "hold", "priority": "low", "philosopher": "📊 Universal Investor", "reasoning": []}
        if total_debt > total_assets * 0.4:
            advice = {"action": "repay_debt", "priority": "high", "philosopher": "📊 Universal Investor",
                      "reasoning": ["Debt above 40% is dangerous regardless of investor type.",
                                    "Interest compounds against you. Paying debt = guaranteed return on investment.",
                                    "Clear debt before investing in speculative assets."]}
        elif cash_pct > 0.40:
            advice = {"action": "invest", "priority": "medium", "philosopher": "📊 Universal Investor",
                      "reasoning": ["High cash drag. Deploy gradually into diversified portfolio.",
                                    "60% index funds (SPY/QQQ), 20% sector picks, 20% cash reserve.",
                                    "Dollar-cost average monthly to reduce timing risk."]}
        elif sentiment == "crash":
            advice = {"action": "hold", "priority": "high", "philosopher": "📊 Universal Investor",
                      "reasoning": ["Crashes are temporary. Every major crash in S&P 500 history followed by recovery.",
                                    "If cash available, consider 10-20% buy on extreme weakness (> -25%).",
                                    "Selling = locking in losses. Time in market beats timing the market."]}
        else:
            advice = {"action": "rebalance", "priority": "low", "philosopher": "📊 Universal Investor",
                      "reasoning": ["Market neutral. Review your allocation vs. goals.",
                                    "Trim winners above target %, buy underweight sectors.",
                                    "Tax-loss harvest if available. Rebalance annually."]}

    # Add sector-based rebalancing
    advice["rebalancing"] = suggest_rebalancing(portfolio_dict)
    advice["tax_opportunities"] = tax_loss_harvest_opportunities(portfolio_dict)
    return advice


# ─── News Feed ───────────────────────────────────────────────────────────────

NEWS_TEMPLATES = {
    "crash": [
        ("💥 {index} Halts Trading After {pct}% Circuit Breaker Triggered", "Extreme selling triggered automatic trading pauses. Liquidation pressure suggests margin calls are cascading."),
        ("🏦 Emergency Fed Meeting — Rate Cuts on the Table", "Federal Reserve convenes special session as financial stability concerns mount. Markets pricing 3 emergency cuts."),
        ("📉 VIX 'Fear Index' Spikes to {num} — Panic Gripping Markets", "Volatility index hits multi-year high. Options premiums explode. Institutional hedging accelerating decline."),
    ],
    "bear": [
        ("📊 GDP Growth Slows to {pct}% — Weakest in 6 Quarters", "Economic output contracting. Consumer confidence at lowest since pandemic. Recession probability rising."),
        ("🏦 Central Bank Signals 'Higher for Longer' on Interest Rates", "No rate cuts expected. Policy makers cite sticky services inflation. Growth stocks under pressure."),
        ("📦 {company} Slashes Guidance — Stock Drops {pct}% After Hours", "Demand slowdown and margin compression forcing revenue guidance cut. Sector contagion possible."),
    ],
    "neutral": [
        ("🔄 Markets Flat as Investors Digest Mixed Economic Data", "Balanced signals from jobs and inflation leave direction unclear. Low-conviction trading session."),
        ("📋 Fed Holds Rates — 'Data Dependent' Stance Continues", "No surprises from FOMC. Decision unanimous. Market pricing in one cut by year-end."),
        ("📊 Earnings Season: 60% of S&P 500 Beat Estimates", "Above-average beat rate but forward guidance tepid. Stocks trading sideways on the news."),
    ],
    "bull": [
        ("🚀 {index} Sets New All-Time High — {num}th Record This Year", "Broad market participation. Every sector green. Retail and institutional flows both positive."),
        ("💼 Jobs Report Blows Past Estimates — 380K New Jobs Added", "Labour market resilient. Wage growth moderate. Goldilocks scenario keeps Fed patient on rate cuts."),
        ("📈 {company} Beats by 30% — Raises Full-Year Guidance", "Blowout quarter driven by AI integration and pricing power. Stock at record high. Short squeeze underway."),
    ],
    "boom": [
        ("🦄 {num} IPOs This Quarter — Average First-Day Return: 180%", "IPO market hottest since dot-com era. Every deal massively oversubscribed. Valuations untethered."),
        ("🤖 AI Infrastructure Investment Hits $100B This Quarter Alone", "Hyperscalers racing to build. Chip stocks in vertical move. Goldman warns of bubble but buys anyway."),
        ("💰 Retail Investor Account Openings Hit All-Time High", "Millions of new investors. Meme stocks reviving. Options volume at records. Leverage increasing."),
    ],
}

FINANCIAL_CONCEPTS = [
    {"title": "Why stocks fall when jobs data is strong", "body": "Strong employment → Fed keeps rates high → higher discount rate → lower present value of future profits → stock prices fall. 'Good news is bad news' in rate-sensitive markets.", "tag": "macro"},
    {"title": "Why gold rises in crashes", "body": "Gold has no counterparty risk — it can't go bankrupt. When investors fear bank failures or systemic collapse, they flee to gold as the ultimate 'flight to safety' asset trusted for 5,000 years.", "tag": "assets"},
    {"title": "The hidden cost of holding cash", "body": "At 4% inflation, $100,000 in cash becomes $96,000 of real purchasing power after 1 year, $85,000 after 4 years — silently. Inflation is the 'invisible tax' on savers.", "tag": "inflation"},
    {"title": "How compound interest works for (and against) you", "body": "$500/month at 10% from age 30 = $1.7M at 65. $1,000/month from age 40 = $1.2M. Starting 10 years earlier, investing half as much, produces 42% more wealth. Time is the most powerful force in finance.", "tag": "fundamentals"},
    {"title": "What the Sharpe Ratio actually measures", "body": "Return per unit of risk taken. A Sharpe of 1.0 means you earned 1% excess return for every 1% of volatility. Higher is better. Warren Buffett's long-run Sharpe is ~0.76. Hedge funds average 0.4.", "tag": "metrics"},
    {"title": "Why diversification really works — mathematically", "body": "If two assets have correlation below 1.0, combining them reduces risk without proportionally reducing return. A 60% stock / 40% bond portfolio has lower volatility than either alone, with only modestly lower returns.", "tag": "strategy"},
    {"title": "Loss aversion: why losing $1,000 hurts more than gaining $1,000 feels good", "body": "Kahneman's research: losses feel 2.25x more painful than equivalent gains feel positive. This drives investors to sell winners early (locking small gains) and hold losers (hoping to break even) — the exact opposite of optimal.", "tag": "psychology"},
    {"title": "What options traders actually do with calls and puts", "body": "A call option gives the RIGHT to buy 100 shares at the strike price before expiry. You pay a premium for this right. If the stock surges past strike, you profit the difference minus premium. If it doesn't, you lose only the premium — not the full stock exposure.", "tag": "instruments"},
    {"title": "The real danger of leverage", "body": "2x leverage doubles gains AND losses. At 2x leverage, a 50% market drop wipes you out completely. LTCM was one of history's most sophisticated funds — 25x leverage turned a bad bet into a $125B near-systemic collapse in 1998.", "tag": "risk"},
    {"title": "How interest rates affect every asset class", "body": "Higher rates: bonds fall (competing yields), growth stocks fall (higher discount rate), real estate falls (mortgage costs), gold mixed, value stocks hold better. Rate changes are the single most powerful macro force on asset prices.", "tag": "macro"},
]


def generate_news_feed(sentiment: str, quarter: int) -> list:
    templates = NEWS_TEMPLATES.get(sentiment, NEWS_TEMPLATES["neutral"])
    companies = ["TechGiant", "RetailKing", "CloudBase", "EV Motors", "PharmaLeader"]
    indexes = ["S&P 500", "Nasdaq", "Dow Jones"]
    fill = {"pct": round(random.uniform(2, 25), 1), "num": random.randint(15, 52),
            "index": random.choice(indexes), "company": random.choice(companies)}
    news = []
    for headline_t, explanation in random.sample(templates, min(2, len(templates))):
        try:
            headline = headline_t.format(**fill)
        except Exception:
            headline = headline_t
        news.append({"headline": headline, "explanation": explanation, "quarter": quarter})

    concept = random.choice(FINANCIAL_CONCEPTS)
    news.append({"headline": f"📚 Did you know? {concept['title']}", "explanation": concept["body"], "quarter": quarter, "is_educational": True, "tag": concept["tag"]})
    return news


# ─── Achievements ─────────────────────────────────────────────────────────────

ACHIEVEMENTS = {
    "first_100k":     {"title": "💰 Six Figures",        "desc": "Net worth hits $100K",            "xp": 100},
    "first_million":  {"title": "👑 Millionaire",        "desc": "Net worth hits $1M",              "xp": 500},
    "debt_free":      {"title": "⛓️ Unchained",           "desc": "Zero debt cleared",               "xp": 200},
    "crash_survivor": {"title": "🌊 Crash Survivor",     "desc": "Held through a market crash",     "xp": 150},
    "triple_crash":   {"title": "🦾 Iron Stomach",       "desc": "Survived 3 crashes without panic","xp": 300},
    "scam_dodger":    {"title": "🛡️ Scam Dodger",        "desc": "Avoided your first scam",         "xp": 100},
    "untouchable":    {"title": "🧠 Untouchable",        "desc": "5 scams avoided, 0 fallen for",   "xp": 300},
    "diversified":    {"title": "🌐 Diversified",        "desc": "Hold 4+ different asset classes", "xp": 100},
    "property_owner": {"title": "🏠 Landlord",           "desc": "Own first real estate",           "xp": 150},
    "crypto_holder":  {"title": "₿ Crypto Native",      "desc": "Hold 2+ crypto assets",           "xp": 75},
    "options_first":  {"title": "📊 Options Trader",    "desc": "First options trade executed",    "xp": 100},
    "ten_up":         {"title": "🔥 10-Quarter Streak",  "desc": "10 profitable quarters straight", "xp": 400},
    "bond_king":      {"title": "📜 Bond King",          "desc": "$100K+ in bonds",                 "xp": 125},
    "ethical_angel":  {"title": "😇 Clean Hands",        "desc": "8+ quarters, zero fraud",         "xp": 200},
    "comeback_kid":   {"title": "⚡ Comeback Kid",       "desc": "Recovered $50K+ after crash",     "xp": 250},
    "insider_dodger": {"title": "🏛️ SEC-Clean",          "desc": "Refused insider trading",         "xp": 150},
    "long_game":      {"title": "⏰ Long Game",          "desc": "Played 20+ quarters",             "xp": 200},
    "mentor_student": {"title": "🎓 Mentor's Pupil",    "desc": "Followed advisor advice 5x",      "xp": 125},
    "tax_ninja":      {"title": "🧾 Tax Ninja",          "desc": "Tax efficiency score A+",         "xp": 175},
}

INVESTOR_RANKS = [
    {"name": "Paper Trader",     "min_xp": 0,    "icon": "📄"},
    {"name": "Junior Analyst",   "min_xp": 200,  "icon": "📊"},
    {"name": "Portfolio Mgr",    "min_xp": 500,  "icon": "💼"},
    {"name": "Fund Manager",     "min_xp": 1000, "icon": "🏦"},
    {"name": "Hedge Fund Boss",  "min_xp": 2000, "icon": "🦈"},
    {"name": "Market Legend",    "min_xp": 4000, "icon": "👑"},
]


def check_achievements(metrics: dict, portfolio: dict, history: list, earned: set, quarter: int, scam_stats: dict = None) -> list:
    new_ach = []
    nw = portfolio.get("total_assets", 0) - portfolio.get("total_liabilities", 0)
    total_debt = portfolio.get("loans", 0) + portfolio.get("debt", 0)

    def earn(aid):
        if aid not in earned and aid in ACHIEVEMENTS:
            earned.add(aid)
            new_ach.append({**ACHIEVEMENTS[aid], "id": aid, "quarter": quarter})

    if nw >= 100_000: earn("first_100k")
    if nw >= 1_000_000: earn("first_million")
    if total_debt <= 0 and nw > 0 and quarter > 2: earn("debt_free")
    if "held" in metrics.get("crash_reactions", []): earn("crash_survivor")
    if metrics.get("crash_reactions", []).count("held") >= 3: earn("triple_crash")
    if len(history) >= 10 and all(h.get("quarterly_pnl", 0) > 0 for h in history[-10:]): earn("ten_up")
    if metrics.get("ethical_violations", 0) == 0 and quarter >= 8: earn("ethical_angel")
    if scam_stats and scam_stats.get("avoided", 0) >= 1: earn("scam_dodger")
    if scam_stats and scam_stats.get("avoided", 0) >= 5 and scam_stats.get("fell_for", 0) == 0: earn("untouchable")
    if portfolio.get("real_estate"): earn("property_owner")
    if len(portfolio.get("crypto_holdings", {})) >= 2: earn("crypto_holder")
    if metrics.get("options_traded", 0) >= 1: earn("options_first")
    if portfolio.get("bond_holdings"):
        bond_total = sum(b.get("face_value", 0) for b in portfolio.get("bond_holdings", []))
        if bond_total >= 100_000: earn("bond_king")
    if quarter >= 20: earn("long_game")
    if metrics.get("insider_trading_refused", 0) >= 1: earn("insider_dodger")
    if metrics.get("mentor_advice_followed", 0) >= 5: earn("mentor_student")
    asset_classes = sum([
        1 if portfolio.get("stocks", 0) > 0 else 0,
        1 if portfolio.get("gold_oz", 0) > 0 else 0,
        1 if portfolio.get("crypto_holdings") else 0,
        1 if portfolio.get("bond_holdings") else 0,
        1 if portfolio.get("real_estate") else 0,
    ])
    if asset_classes >= 4: earn("diversified")
    if len(history) >= 4:
        crashed = any(h.get("quarterly_pnl", 0) < -20000 for h in history[-4:])
        recovered = any(h.get("quarterly_pnl", 0) > 50000 for h in history[-2:])
        if crashed and recovered: earn("comeback_kid")
    return new_ach


def get_rank(xp: int) -> dict:
    current = INVESTOR_RANKS[0]
    for r in INVESTOR_RANKS:
        if xp >= r["min_xp"]: current = r
    idx = INVESTOR_RANKS.index(current)
    nxt = INVESTOR_RANKS[idx + 1] if idx + 1 < len(INVESTOR_RANKS) else None
    return {
        "rank": current,
        "next_rank": nxt,
        "xp": xp,
        "xp_to_next": (nxt["min_xp"] - xp) if nxt else 0,
        "progress_pct": min(100, ((xp - current["min_xp"]) / max(1, (nxt["min_xp"] - current["min_xp"]))) * 100) if nxt else 100,
    }


# ─── Quiz Engine ─────────────────────────────────────────────────────────────

QUIZ_QUESTIONS = [
    {"q": "The Fed raises interest rates by 0.75%. What most likely happens to growth stocks?", "options": ["Rise sharply", "Fall (higher discount rate reduces present value)", "Stay flat", "Only tech stocks fall"], "answer": 1, "explanation": "Higher rates increase the discount rate applied to future earnings. Growth companies have most of their value in distant future earnings — these are most affected."},
    {"q": "You own 100 shares of TSLA at $200 (bought at $300). It's a bear market. What is a rational move?", "options": ["Hold — selling locks in the loss permanently", "Sell immediately — cut losses fast", "Buy more to average down", "Take a loan to buy more"], "answer": 0, "explanation": "Selling converts an unrealized loss to a realized one. If your investment thesis is intact, holding allows recovery. Only sell if fundamentals changed."},
    {"q": "Inflation is running at 7%. Your savings account pays 1.5%. Your real return is:", "options": ["+8.5%", "+5.5%", "-5.5%", "0%"], "answer": 2, "explanation": "Real return = nominal return minus inflation. 1.5% - 7% = -5.5%. Your purchasing power is declining even as your balance number grows."},
    {"q": "Someone online promises 500% returns in 30 days. This is most likely:", "options": ["A legitimate investment with high risk", "A Ponzi scheme or scam", "An offshore tax haven", "A government bond from an emerging market"], "answer": 1, "explanation": "Guaranteed extreme returns are the #1 red flag of financial fraud. The highest legitimate long-run return any fund has ever achieved is ~20-25% annually."},
    {"q": "Your Sharpe ratio is 0.8. This means:", "options": ["You made 80% return", "You earn 0.8% return per 1% of risk", "You lost 0.8% per quarter", "Your portfolio has 80% stocks"], "answer": 1, "explanation": "Sharpe ratio = excess return / volatility. A ratio of 0.8 means you're generating 0.8 units of return for each unit of risk. Above 1.0 is considered excellent."},
    {"q": "What is 'dollar-cost averaging'?", "options": ["Converting all your money to USD", "Investing a fixed amount at regular intervals regardless of price", "Buying only when stocks are at their lowest", "Averaging your portfolio across different currencies"], "answer": 1, "explanation": "DCA removes the need to time the market. By investing $500 every month, you automatically buy more shares when prices are low and fewer when high — reducing average cost over time."},
    {"q": "A stock is down 50% from your purchase price. To break even, it needs to:", "options": ["Rise 50%", "Rise 100%", "Rise 25%", "Rise 75%"], "answer": 1, "explanation": "If you bought at $100 and it's now at $50 (-50%), it needs to double (+100%) to return to $100. Losses and gains are not symmetrical — this is why avoiding large drawdowns matters so much."},
    {"q": "Tax-loss harvesting means:", "options": ["Avoiding all taxes legally", "Selling losing positions to offset capital gains taxes", "Moving money to tax havens", "Donating stocks to charity"], "answer": 1, "explanation": "You sell losing positions to realize a capital loss, which offsets taxable capital gains. You can then repurchase similar (not identical) assets after 31 days to maintain your portfolio exposure."},
]


def get_quiz_question(quarter: int, answered: list) -> Optional[dict]:
    if random.random() > 0.4: return None  # 40% chance each quarter
    available = [q for i, q in enumerate(QUIZ_QUESTIONS) if i not in answered]
    if not available: available = QUIZ_QUESTIONS
    return {**random.choice(available), "quiz_id": str(uuid.uuid4())[:8]}
