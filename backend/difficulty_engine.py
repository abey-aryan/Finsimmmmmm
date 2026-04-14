"""
Difficulty Level System
Manages progressive feature unlocking based on user experience level and quarters played.
"""

from enum import Enum

class ExperienceLevelEnum(str, Enum):
    BEGINNER = "beginner"
    INTERMEDIATE = "intermediate"
    ADVANCED = "advanced"


# ─── BEGINNER Configuration ────────────────────────────────
BEGINNER_CONFIG = {
    "description": "Learn the basics with guided features",
    "quarters_visible_tabs": {
        1: ["Portfolio", "Trade", "Decisions", "Education"],
        2: ["Portfolio", "Trade", "Decisions", "Education", "Chart"],
        3: ["Portfolio", "Trade", "Decisions", "Education", "Chart"],
    },
    "show_complex_metrics": False,  # Hide P&L %, tax details
    "show_advanced_trading": False,  # No crypto, bonds, real estate until later
    "show_sector_allocation": False,
    "show_tax_details": False,
    "show_risk_metrics": False,
    "dashboard_complexity": "minimal",  # Focused, clean dashboard
    "available_actions": ["buy", "sell", "hold"],  # Stocks only initially
    "feature_unlock_schedule": {
        1: ["basic_stocks"],
        2: ["stock_strategies"],  # stop loss, DCA
        3: ["gold", "leverage"],
        4: ["full_features"],  # Everything unlocked
    },
    "guidance_level": "high",  # Show helpful tooltips
    "suggestion_frequency": "high",  # More suggestions
    # UI/UX Settings
    "ui_theme": "light_friendly",  # Simple, high contrast
    "font_size": "large",  # Larger text for readability
    "card_spacing": "generous",  # Less cluttered
    "max_metrics_per_card": 3,  # Limited info per card
    "show_penalties": True,  # Show penalties clearly
    "penalty_display_mode": "prominent",  # Big, easy to see
    "show_grey_zone_actions": False,  # Don't show until later
    "show_fraud_actions": False,  # Don't show fraud options to beginners
    "show_educational_tooltips": True,
    "dark_mode_background": "#0a0e27",  # Slightly lighter for readability
    "text_contrast_boost": True,  # Higher contrast for better reading
}

# ─── INTERMEDIATE Configuration ────────────────────────────
INTERMEDIATE_CONFIG = {
    "description": "Balance between guidance and freedom",
    "quarters_visible_tabs": {
        1: ["Portfolio", "Trade", "Decisions", "Education", "Chart"],
        2: ["Portfolio", "Trade", "Decisions", "Education", "Chart", "Leaderboard"],
        3: ["Portfolio", "Trade", "Advanced Trading", "Decisions", "Education", "Chart", "Leaderboard"],
    },
    "show_complex_metrics": True,  # Show P&L %, tax basics
    "show_advanced_trading": True,  # Crypto, bonds available early
    "show_sector_allocation": True,
    "show_tax_details": True,
    "show_risk_metrics": True,
    "dashboard_complexity": "balanced",
    "available_actions": ["buy", "sell", "hold", "take_loan", "buy_crypto", "buy_bond"],
    "feature_unlock_schedule": {
        1: ["all_assets"],
        2: ["all_assets"],  # Everything available
        3: ["all_assets"],
    },
    "guidance_level": "medium",
    "suggestion_frequency": "medium",
    # UI/UX Settings
    "ui_theme": "professional",
    "font_size": "medium",
    "card_spacing": "moderate",
    "max_metrics_per_card": 6,
    "show_penalties": True,
    "penalty_display_mode": "detailed",  # Show penalty breakdown
    "show_grey_zone_actions": True,  # Show grey zone options
    "show_fraud_actions": False,  # Still hide fraud until advanced
    "show_educational_tooltips": True,
    "dark_mode_background": "#0d1117",  # GitHub dark theme style
    "text_contrast_boost": False,
}

# ─── ADVANCED Configuration ────────────────────────────────
ADVANCED_CONFIG = {
    "description": "Professional investor dashboard with full control",
    "quarters_visible_tabs": {
        1: ["Portfolio", "Trade", "Advanced Trading", "Decisions", "Chart", "Leaderboard", "Analytics"],
    },
    "show_complex_metrics": True,  # All metrics
    "show_advanced_trading": True,  # Full suite
    "show_sector_allocation": True,
    "show_tax_details": True,
    "show_risk_metrics": True,
    "show_greek_letters": True,  # Advanced portfolio metrics
    "dashboard_complexity": "comprehensive",  # Full professional dashboard
    "available_actions": [
        "buy", "sell", "hold", "take_loan", "repay_debt",
        "buy_crypto", "sell_crypto", "buy_bond", "buy_real_estate",
        "set_stop_loss", "set_dca", "toggle_drip"
    ],
    "feature_unlock_schedule": {
        1: ["all_assets", "advanced_tools", "backtesting"],
    },
    "guidance_level": "low",
    "suggestion_frequency": "low",
    "show_api_mode": True,  # Advanced users might want API access
    # UI/UX Settings
    "ui_theme": "professional_dark",  # Bloomberg Terminal style
    "font_size": "normal",
    "card_spacing": "compact",
    "max_metrics_per_card": 12,  # Many metrics
    "show_penalties": True,
    "penalty_display_mode": "analytics",  # Show in detail with charts
    "show_grey_zone_actions": True,  # Show all ethical choices
    "show_fraud_actions": True,  # Full access to decision scenarios
    "show_educational_tooltips": False,
    "dark_mode_background": "#000000",  # Pure black
    "text_contrast_boost": False,
    "show_advanced_dashboard": True,  # Real investor dashboard
    "show_performance_analytics": True,
    "show_risk_heatmap": True,
    "show_sector_rotation": True,
}


def get_difficulty_config(experience_level: str):
    """
    Get configuration for a given experience level.
    """
    level = experience_level.lower()
    if level == ExperienceLevelEnum.BEGINNER:
        return BEGINNER_CONFIG
    elif level == ExperienceLevelEnum.INTERMEDIATE:
        return INTERMEDIATE_CONFIG
    elif level == ExperienceLevelEnum.ADVANCED:
        return ADVANCED_CONFIG
    else:
        return BEGINNER_CONFIG  # Default to beginner


def get_available_tabs(experience_level: str, current_quarter: int):
    """
    Get available dashboard tabs based on experience level and progress.
    """
    config = get_difficulty_config(experience_level)
    schedule = config.get("quarters_visible_tabs", {})
    
    # Find the appropriate tab set for this quarter
    applicable_quarter = min(q for q in schedule.keys() if q <= current_quarter)
    return schedule.get(applicable_quarter, [])


def get_unlocked_features(experience_level: str, current_quarter: int):
    """
    Get list of unlocked features for the current quarter.
    """
    config = get_difficulty_config(experience_level)
    schedule = config.get("feature_unlock_schedule", {})
    
    unlocked = []
    for q in sorted(schedule.keys()):
        if q <= current_quarter:
            unlocked.extend(schedule[q])
    
    return list(set(unlocked))  # Remove duplicates


def should_show_metric(experience_level: str, metric_name: str):
    """
    Determine if a specific metric should be shown to this user.
    """
    config = get_difficulty_config(experience_level)
    
    metric_config = {
        "pnl_percentage": config.get("show_complex_metrics", False),
        "tax_details": config.get("show_tax_details", False),
        "sector_allocation": config.get("show_sector_allocation", False),
        "risk_metrics": config.get("show_risk_metrics", False),
        "greek_letters": config.get("show_greek_letters", False),
    }
    
    return metric_config.get(metric_name, False)


def get_dashboard_view(experience_level: str, current_quarter: int):
    """
    Return a complete dashboard configuration with available tabs, metrics, and features.
    """
    config = get_difficulty_config(experience_level)
    available_tabs = get_available_tabs(experience_level, current_quarter)
    unlocked_features = get_unlocked_features(experience_level, current_quarter)
    
    return {
        "experience_level": experience_level,
        "current_quarter": current_quarter,
        "dashboard_complexity": config.get("dashboard_complexity", "minimal"),
        "available_tabs": available_tabs,
        "unlocked_features": unlocked_features,
        "available_actions": config.get("available_actions", []),
        "show_metrics": {
            "complex_metrics": config.get("show_complex_metrics", False),
            "advanced_trading": config.get("show_advanced_trading", False),
            "sector_allocation": config.get("show_sector_allocation", False),
            "tax_details": config.get("show_tax_details", False),
            "risk_metrics": config.get("show_risk_metrics", False),
        },
        "guidance": {
            "guidance_level": config.get("guidance_level", "high"),
            "suggestion_frequency": config.get("suggestion_frequency", "high"),
        },
        "next_unlock": get_next_unlock(experience_level, current_quarter),
    }


def get_next_unlock(experience_level: str, current_quarter: int):
    """
    Return what features unlock at the next quarter.
    """
    config = get_difficulty_config(experience_level)
    schedule = config.get("feature_unlock_schedule", {})
    
    next_quarters = sorted([q for q in schedule.keys() if q > current_quarter])
    if next_quarters:
        next_q = next_quarters[0]
        return {
            "quarter": next_q,
            "features": schedule[next_q]
        }
    return None


def filter_actions_by_difficulty(actions: list, experience_level: str, current_quarter: int) -> list:
    """
    Filter user actions based on what's available for their difficulty level.
    """
    config = get_difficulty_config(experience_level)
    available_actions = config.get("available_actions", [])
    available_features = get_unlocked_features(experience_level, current_quarter)
    
    filtered = []
    for action in actions:
        action_type = action.get("action", "hold")
        
        # Check if action is in available list
        if action_type not in available_actions:
            continue
        
        # Check feature unlock for advanced actions
        if action_type == "buy_crypto" and "all_assets" not in available_features:
            continue
        if action_type == "buy_bond" and "all_assets" not in available_features:
            continue
        if action_type == "buy_real_estate" and "all_assets" not in available_features:
            continue
        if action_type in ["set_stop_loss", "set_dca"] and "stock_strategies" not in available_features:
            continue
        
        filtered.append(action)
    
    return filtered
