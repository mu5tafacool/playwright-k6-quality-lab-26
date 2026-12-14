import pytest

from quickpizza_api.client import QuickPizzaClient
from quickpizza_api.models import Recommendation

# Recommendations are random, so rules that must always hold are checked on several samples.
SAMPLES = 5


@pytest.mark.recommendation
class TestRecommendations:
    @pytest.mark.smoke
    def test_a_recommendation_matches_the_contract(self, user_api: QuickPizzaClient) -> None:
        response = user_api.recommend_pizza()

        assert response.status == 200
        response.parse(Recommendation)

    def test_a_vegetarian_request_never_returns_meat(self, user_api: QuickPizzaClient) -> None:
        for _ in range(SAMPLES):
            pizza = user_api.recommend_pizza(mustBeVegetarian=True).parse(Recommendation)
            assert pizza.vegetarian
            assert all(i.vegetarian for i in pizza.pizza.ingredients), pizza.pizza.name

    def test_the_vegetarian_flag_matches_the_ingredients(self, user_api: QuickPizzaClient) -> None:
        for _ in range(SAMPLES):
            result = user_api.recommend_pizza().parse(Recommendation)
            assert result.vegetarian == all(i.vegetarian for i in result.pizza.ingredients)

    def test_a_custom_name_is_used(self, user_api: QuickPizzaClient) -> None:
        result = user_api.recommend_pizza(customName="QA Special").parse(Recommendation)

        assert result.pizza.name == "QA Special"

    @pytest.mark.parametrize("tool", ["Knife", "Pizza cutter", "Scissors"])
    def test_an_excluded_tool_is_never_chosen(self, user_api: QuickPizzaClient, tool: str) -> None:
        for _ in range(SAMPLES):
            result = user_api.recommend_pizza(excludedTools=[tool]).parse(Recommendation)
            assert result.pizza.tool != tool

    def test_an_excluded_ingredient_is_never_used(self, user_api: QuickPizzaClient) -> None:
        for _ in range(SAMPLES):
            result = user_api.recommend_pizza(excludedIngredients=["Pepperoni"])
            names = [i.name for i in result.parse(Recommendation).pizza.ingredients]
            assert "Pepperoni" not in names

    @pytest.mark.validation
    @pytest.mark.known_issue("POST /api/pizza with every tool excluded responds 500; expected 4xx")
    @pytest.mark.xfail(reason="known app bug, GitHub issue #3", strict=True)
    def test_excluding_every_tool_is_a_client_error_not_a_crash(
        self, user_api: QuickPizzaClient
    ) -> None:
        response = user_api.recommend_pizza(excludedTools=["Knife", "Pizza cutter", "Scissors"])

        assert response.status < 500
