from __future__ import annotations

import os
from datetime import date
from pathlib import Path

from dotenv import load_dotenv

ROOT_DIR = Path(__file__).resolve().parent.parent
load_dotenv(ROOT_DIR / ".env")

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
MODEL_NAME = os.getenv("MODEL_NAME", "gemini-3.5-flash-lite").strip() or "gemini-3.5-flash-lite"
DATABASE_PATH = Path(os.getenv("DATABASE_PATH", str(ROOT_DIR / "data" / "clinic.db")))
CLINIC_NAME = "Al Noor Medical Center — Dubai Healthcare City (Simulated)"
DISCLOSURE_BANNER = "Demo Environment — Simulated Dubai Clinic EMR (Sample Data)"

# Published Standard paid-tier rates, USD per 1M tokens.
# Free-tier billed cost is $0; estimates use these published rates.
_STATIC_RATES: dict[str, tuple[float, float]] = {
    "gemini-3.5-flash-lite": (0.30, 2.50),
    "gemini-3.6-flash": (0.75, 3.75),
}


def published_rates_usd_per_million(model_name: str | None = None) -> tuple[float, float]:
    name = (model_name or MODEL_NAME).strip()
    if name == "gemini-3.8-flash":
        if date.today() >= date(2027, 1, 1):
            return (1.50, 7.50)
        return (0.75, 3.75)
    return _STATIC_RATES.get(name, (0.30, 2.50))


def estimate_cost_usd(tokens_in: int, tokens_out: int, model_name: str | None = None) -> float:
    inp, out = published_rates_usd_per_million(model_name)
    return round((tokens_in / 1_000_000) * inp + (tokens_out / 1_000_000) * out, 8)
