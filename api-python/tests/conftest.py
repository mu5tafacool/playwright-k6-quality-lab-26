"""Shared fixtures. Each test that writes data gets its own user, so tests run in parallel."""

import json
from collections.abc import Callable, Iterator
from pathlib import Path

import httpx
import pytest

from quickpizza_api.client import BASE_URL, QuickPizzaClient
from quickpizza_api.data import Credentials, build_user
from quickpizza_api.models import Recommendation, Token

TAGS_FILE = Path(__file__).resolve().parents[2] / "tags.json"


def pytest_configure(config: pytest.Config) -> None:
    """Register each tag in tags.json as a marker: `-m security` works like `--grep @security`."""
    tags: dict[str, dict[str, str]] = json.loads(TAGS_FILE.read_text())["tags"]
    for name, info in tags.items():
        config.addinivalue_line("markers", f"{name}: {info['description']}")


@pytest.fixture(scope="session")
def http() -> Iterator[httpx.Client]:
    """One connection pool for the whole run (per xdist worker)."""
    with httpx.Client(base_url=BASE_URL, timeout=10) as client:
        yield client


@pytest.fixture
def anonymous_api(http: httpx.Client) -> QuickPizzaClient:
    """No credentials: for public endpoints and negative tests."""
    return QuickPizzaClient(http)


@pytest.fixture
def new_user(anonymous_api: QuickPizzaClient) -> Credentials:
    """A brand-new registered user, unique to this test."""
    user = build_user()
    registered = anonymous_api.register(user.username, user.password)
    assert registered.status == 201, f"precondition: register failed: {registered.body}"
    return user


SignIn = Callable[[Credentials], QuickPizzaClient]


@pytest.fixture
def sign_in(anonymous_api: QuickPizzaClient) -> SignIn:
    """Factory: logs a registered user in and returns a client with their token."""

    def _sign_in(user: Credentials) -> QuickPizzaClient:
        session = anonymous_api.login(user.username, user.password)
        assert session.status == 200, f"precondition: login failed: {session.body}"
        return anonymous_api.with_token(session.parse(Token).token)

    return _sign_in


@pytest.fixture
def user_api(sign_in: SignIn, new_user: Credentials) -> QuickPizzaClient:
    """A client signed in as `new_user`."""
    return sign_in(new_user)


@pytest.fixture
def other_user_api(anonymous_api: QuickPizzaClient, sign_in: SignIn) -> QuickPizzaClient:
    """A second, unrelated user, for access-control tests."""
    user = build_user()
    assert anonymous_api.register(user.username, user.password).status == 201
    return sign_in(user)


@pytest.fixture
def pizza_id(user_api: QuickPizzaClient) -> int:
    """The id of a freshly recommended pizza, to rate."""
    response = user_api.recommend_pizza()
    assert response.status == 200, f"precondition: no pizza to rate: {response.body}"
    return response.parse(Recommendation).pizza.id
