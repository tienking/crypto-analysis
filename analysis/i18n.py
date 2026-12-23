"""Language of the texts the analysis returns: Vietnamese (default) or English.

The main page has a VN/EN switch; Admin and the score recorder always use Vietnamese. The
language is a context variable set once per request (`use(lang)` in api.py), so the pure
criteria functions keep their signatures: every text is written as `tx(vi, en)`, both
versions side by side, never translated at runtime.
"""
from __future__ import annotations

from contextvars import ContextVar

LANGS = ("vi", "en")
_lang: ContextVar[str] = ContextVar("ca_lang", default="vi")


def use(lang: str | None) -> None:
    """Set the language for the rest of the current request (unknown values = Vietnamese)."""
    _lang.set(lang if lang in LANGS else "vi")


def lang() -> str:
    return _lang.get()


def tx(vi: str, en: str) -> str:
    return en if _lang.get() == "en" else vi


def pick(d: dict) -> dict:
    """{key: (vi, en)} -> {key: text in the current language}."""
    return {k: tx(*v) for k, v in d.items()}
