"""Thin client over the QuickPizza HTTP API: one method per endpoint, no assertions.
Tests decide what a correct answer is, so positive and negative tests share this client."""

from __future__ import annotations

import os
from dataclasses import dataclass
from typing import Any, Self

import httpx
from pydantic import BaseModel

from quickpizza_api.models import IngredientType

BASE_URL = os.environ.get("BASE_URL", "http://localhost:3333")


@dataclass(frozen=True)
class ApiResponse:
    status: int
    body: Any

    def parse[M: BaseModel](self, model: type[M]) -> M:
        """Validates the body against a response model (a contract check)."""
        return model.model_validate(self.body)


class QuickPizzaClient:
    def __init__(self, http: httpx.Client, token: str | None = None) -> None:
        self._http = http
        self._token = token

    def with_token(self, token: str) -> Self:
        """A copy of this client that sends the given user token."""
        return type(self)(self._http, token)

    # --- users -----------------------------------------------------------------

    def register(self, username: str, password: str) -> ApiResponse:
        return self._send("POST", "/api/users", {"username": username, "password": password})

    def login(self, username: str, password: str) -> ApiResponse:
        return self._send(
            "POST", "/api/users/token/login", {"username": username, "password": password}
        )

    def who_am_i(self) -> ApiResponse:
        return self._send("POST", "/api/users/token/authenticate")

    # --- pizza and catalog -----------------------------------------------------

    def recommend_pizza(self, **restrictions: Any) -> ApiResponse:
        """Keyword names follow the API body: excludedTools=[...], mustBeVegetarian=True, ..."""
        return self._send("POST", "/api/pizza", restrictions)

    def list_tools(self) -> ApiResponse:
        return self._send("GET", "/api/tools")

    def list_doughs(self) -> ApiResponse:
        return self._send("GET", "/api/doughs")

    def list_ingredients(self, kind: IngredientType | str) -> ApiResponse:
        """`kind` also accepts any string, so negative tests can send unknown types."""
        return self._send("GET", f"/api/ingredients/{kind}")

    # --- ratings ---------------------------------------------------------------

    def rate(self, pizza_id: int, stars: int) -> ApiResponse:
        return self._send("POST", "/api/ratings", {"pizza_id": pizza_id, "stars": stars})

    def list_ratings(self) -> ApiResponse:
        return self._send("GET", "/api/ratings")

    def get_rating(self, rating_id: int) -> ApiResponse:
        return self._send("GET", f"/api/ratings/{rating_id}")

    def update_rating(self, rating_id: int, stars: int) -> ApiResponse:
        return self._send("PUT", f"/api/ratings/{rating_id}", {"stars": stars})

    def delete_rating(self, rating_id: int) -> ApiResponse:
        return self._send("DELETE", f"/api/ratings/{rating_id}")

    # --- plumbing --------------------------------------------------------------

    def send_raw(self, method: str, path: str, content: str) -> ApiResponse:
        """Sends a body as-is, for malformed-input tests."""
        return self._wrap(self._http.request(method, path, content=content, headers=self._auth()))

    def _send(self, method: str, path: str, json: dict[str, Any] | None = None) -> ApiResponse:
        return self._wrap(self._http.request(method, path, json=json, headers=self._auth()))

    def _auth(self) -> dict[str, str]:
        return {"Authorization": f"Token {self._token}"} if self._token else {}

    @staticmethod
    def _wrap(response: httpx.Response) -> ApiResponse:
        try:
            body = response.json() if response.content else {}
        except ValueError:
            body = {"error": response.text}
        return ApiResponse(response.status_code, body)
