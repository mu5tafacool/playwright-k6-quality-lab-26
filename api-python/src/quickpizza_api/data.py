"""Test data builders: every call returns new values, so tests can run in parallel."""

import secrets
import string
import time
from dataclasses import dataclass

_ALPHANUMERIC = string.ascii_letters + string.digits


@dataclass(frozen=True)
class Credentials:
    username: str
    password: str


def build_user() -> Credentials:
    """A unique user. QuickPizza usernames are limited to 32 characters."""
    stamp = format(time.time_ns() // 1_000_000, "x")
    return Credentials(
        username=f"py_{stamp}_{secrets.token_hex(4)}",
        password=f"pw_{secrets.token_hex(6)}",
    )


def build_unknown_token() -> str:
    """A token with the right shape (16 alphanumeric characters) that was never issued."""
    return "".join(secrets.choice(_ALPHANUMERIC) for _ in range(16))
