"""Default thresholds, weights and constants. Users can override per request."""
from __future__ import annotations

from pydantic import BaseModel, Field

TIMEFRAMES = ("5m", "15m", "30m", "1h", "4h", "12h", "1d")
# Higher timeframe = roughly 4-7x the current one (Binance has 30m, 2h and 3d candles).
HIGHER_TF = {"5m": "30m", "15m": "1h", "30m": "2h", "1h": "4h", "4h": "1d", "12h": "3d", "1d": "1w"}
QUOTE = "USDT"
BTC_SYMBOL = "BTCUSDT"
CHART_CANDLES = 120
CACHE_TTL_SECONDS = 15
# Open-interest period behind the liquidation map (500 points; Binance keeps 30 days):
# 5m -> ~1.7 days, 15m -> ~5 days, 30m -> ~10 days, 1h/4h -> ~21 days,
# 12h (2h points) and 1d (4h) -> 30 days.
LIQ_PERIOD = {"5m": "5m", "15m": "15m", "30m": "30m", "1h": "1h", "4h": "1h", "12h": "2h", "1d": "4h"}


class Thresholds(BaseModel):
    # EMA20/50 (Nov 2026 backtest, 13 coins): on 4h-1d it beat 9/20, 50/200 and 100/200 on the
    # newer half, on 11/13 coins and in every third of the history. The pair drives the EMA trend,
    # higher-timeframe and BTC-context criteria.
    ema_fast: int = Field(20, ge=5, le=200)
    ema_slow: int = Field(50, ge=20, le=400)
    rsi_mid: float = Field(50, ge=30, le=70, description="RSI above = bullish side")
    rsi_overbought: float = Field(75, ge=55, le=95)
    rsi_oversold: float = Field(25, ge=5, le=45)
    vol_lookback: int = Field(20, ge=5, le=100)
    vol_ratio: float = Field(1.2, ge=1.0, le=5.0)
    oi_change_pct: float = Field(3.0, ge=0, le=100)
    funding_ok_max: float = Field(0.03, description="% per 8h")
    funding_hot: float = Field(0.05, description="% per 8h")
    pivot_window: int = Field(3, ge=2, le=10)
    adx_trend_min: float = Field(20, ge=0, le=50)
    score_strong: float = Field(50, ge=1, le=100)
    score_lean: float = Field(20, ge=1, le=100)
    liq_range_pct: float = Field(5, ge=1, le=15, description="± % around price")
    liq_imbalance: float = Field(0.25, ge=0.05, le=0.9, description="min |up-down|/(up+down)")


class Weights(BaseModel):
    """Backtest-based (Nov 2026: 13 large coins, 7 timeframes, next-5-candle return, EMA20/50).

    The six price criteria share 90 points in proportion to their information coefficient on
    4h/12h/1d (fitted on the older half of the data; on the newer half it beat the EMA50/200
    set, composite IC +0.048 -> +0.052). Derivatives and liquidation keep a small weight; the
    weekly backtest refits all eight. Below 1h no criterion showed an edge.
    """
    htf: float = Field(12, ge=0)
    trend: float = Field(19, ge=0)
    structure: float = Field(12, ge=0)
    momentum: float = Field(15, ge=0)
    volume: float = Field(13, ge=0)
    derivatives: float = Field(5, ge=0)
    btc: float = Field(19, ge=0)
    liquidation: float = Field(5, ge=0)


# Labels as (Vietnamese, English); the main page has a VN/EN switch, Admin stays Vietnamese.
CRITERIA_TEXT = {
    "htf": ("Đồng thuận khung lớn", "Higher-timeframe agreement"),
    "trend": ("Xu hướng EMA", "EMA trend"),
    "structure": ("Cấu trúc giá", "Price structure"),
    "momentum": ("Động lượng (RSI + MACD)", "Momentum (RSI + MACD)"),
    "volume": ("Volume xác nhận", "Volume confirmation"),
    "derivatives": ("Phái sinh (OI + Funding)", "Derivatives (OI + Funding)"),
    "btc": ("Bối cảnh BTC", "BTC context"),
    "liquidation": ("Vùng thanh lý (ước tính)", "Liquidation zones (estimated)"),
}
CRITERIA_META = {k: v[0] for k, v in CRITERIA_TEXT.items()}   # Vietnamese (Admin, default)

THRESHOLD_TEXT = {
    "ema_fast": ("EMA nhanh (kỳ)", "Fast EMA (periods)"),
    "ema_slow": ("EMA chậm (kỳ)", "Slow EMA (periods)"),
    "rsi_mid": ("RSI ranh giới tăng/giảm", "RSI bull/bear line"),
    "rsi_overbought": ("RSI quá mua", "RSI overbought"),
    "rsi_oversold": ("RSI quá bán", "RSI oversold"),
    "vol_lookback": ("Số nến xét volume / OI", "Candles for volume / OI"),
    "vol_ratio": ("Tỉ lệ volume áp đảo (×)", "Dominant volume ratio (×)"),
    "oi_change_pct": ("OI thay đổi tối thiểu (%)", "Minimum OI change (%)"),
    "funding_ok_max": ("Funding lành mạnh tối đa (%)", "Max healthy funding (%)"),
    "funding_hot": ("Funding quá nóng (%)", "Overheated funding (%)"),
    "pivot_window": ("Cửa sổ pivot (nến mỗi bên)", "Pivot window (candles each side)"),
    "adx_trend_min": ("ADX tối thiểu để có xu hướng", "Minimum ADX for a trend"),
    "score_strong": ("Điểm 'mạnh' từ", "'Strong' score from"),
    "score_lean": ("Điểm 'nghiêng' từ", "'Leaning' score from"),
    "liq_range_pct": ("Phạm vi xét vùng thanh lý (±%)", "Liquidation zone range (±%)"),
    "liq_imbalance": ("Chênh lệch lực hút tối thiểu (0–1)", "Minimum pull imbalance (0–1)"),
}
THRESHOLD_LABELS = {k: v[0] for k, v in THRESHOLD_TEXT.items()}
