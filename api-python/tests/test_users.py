from collections.abc import Callable

import pytest

from quickpizza_api.client import ApiResponse, QuickPizzaClient
from quickpizza_api.data import Credentials, build_unknown_token, build_user
from quickpizza_api.models import CurrentUser, ErrorBody, Token, User


@pytest.mark.auth
@pytest.mark.registration
class TestRegistration:
    @pytest.mark.smoke
    @pytest.mark.security
    def test_register_returns_the_user_without_the_password(
        self, anonymous_api: QuickPizzaClient
    ) -> None:
        user = build_user()

        response = anonymous_api.register(user.username, user.password)

        assert response.status == 201
        assert response.parse(User).username == user.username  # Strict model: no password field

    @pytest.mark.validation
    def test_a_taken_username_is_rejected(
        self, anonymous_api: QuickPizzaClient, new_user: Credentials
    ) -> None:
        response = anonymous_api.register(new_user.username, "another-password")

        assert response.status == 400
        assert "already taken" in response.parse(ErrorBody).error

    @pytest.mark.validation
    def test_an_empty_username_is_rejected(self, anonymous_api: QuickPizzaClient) -> None:
        assert anonymous_api.register("", "some-password").status == 400

    @pytest.mark.validation
    def test_malformed_json_is_rejected(self, anonymous_api: QuickPizzaClient) -> None:
        assert anonymous_api.send_raw("POST", "/api/users", '{"username": ').status == 400


@pytest.mark.auth
@pytest.mark.login
class TestLogin:
    @pytest.mark.smoke
    def test_a_valid_login_returns_a_token_for_that_user(
        self, anonymous_api: QuickPizzaClient, new_user: Credentials
    ) -> None:
        session = anonymous_api.login(new_user.username, new_user.password)
        assert session.status == 200

        me = anonymous_api.with_token(session.parse(Token).token).who_am_i()

        assert me.parse(CurrentUser).username == new_user.username

    @pytest.mark.security
    def test_wrong_password_and_unknown_user_get_the_same_answer(
        self, anonymous_api: QuickPizzaClient, new_user: Credentials
    ) -> None:
        wrong_password = anonymous_api.login(new_user.username, "not-the-password")
        unknown = build_user()
        unknown_user = anonymous_api.login(unknown.username, unknown.password)

        assert wrong_password.status == 401
        # Identical answers, so the API does not reveal which usernames exist.
        assert unknown_user == wrong_password


@pytest.mark.auth
@pytest.mark.tokens
@pytest.mark.security
class TestTokens:
    @pytest.mark.parametrize(
        "token",
        [None, "short"],
        ids=["no token", "malformed token"],
    )
    @pytest.mark.parametrize(
        "call",
        [QuickPizzaClient.who_am_i, QuickPizzaClient.recommend_pizza, QuickPizzaClient.list_tools],
        ids=["who_am_i", "recommend_pizza", "list_tools"],
    )
    def test_protected_endpoints_refuse_a_missing_or_malformed_token(
        self,
        anonymous_api: QuickPizzaClient,
        token: str | None,
        call: Callable[[QuickPizzaClient], ApiResponse],
    ) -> None:
        api = anonymous_api.with_token(token) if token else anonymous_api

        response = call(api)

        assert response.status == 401

    def test_a_well_formed_unknown_token_falls_back_to_the_default_user(
        self, anonymous_api: QuickPizzaClient
    ) -> None:
        # QuickPizza maps any 16-character token it does not know to a shared "default" user.
        # Documented here because it means "got 200" alone never proves who you are.
        me = anonymous_api.with_token(build_unknown_token()).who_am_i()

        assert me.status == 200
        assert me.parse(CurrentUser).username == "default"
