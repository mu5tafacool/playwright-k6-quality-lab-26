import pytest

from quickpizza_api.client import QuickPizzaClient
from quickpizza_api.models import Dough, Ingredient


@pytest.mark.catalog
class TestCatalog:
    @pytest.mark.smoke
    def test_tools_are_listed(self, user_api: QuickPizzaClient) -> None:
        response = user_api.list_tools()

        assert response.status == 200
        assert set(response.body["tools"]) >= {"Knife", "Pizza cutter", "Scissors"}

    def test_every_dough_has_a_name_and_calories(self, user_api: QuickPizzaClient) -> None:
        response = user_api.list_doughs()

        assert response.status == 200
        doughs = [Dough.model_validate(d) for d in response.body["doughs"]]
        assert doughs
        assert all(d.name and d.calories_per_slice > 0 for d in doughs)

    @pytest.mark.parametrize("kind", ["olive_oil", "tomato", "mozzarella", "topping"])
    def test_each_ingredient_type_is_listed(self, user_api: QuickPizzaClient, kind: str) -> None:
        response = user_api.list_ingredients(kind)

        assert response.status == 200
        assert [Ingredient.model_validate(i) for i in response.body["ingredients"]]

    @pytest.mark.parametrize("kind", ["olive_oil", "tomato", "mozzarella"])
    def test_only_toppings_can_be_non_vegetarian(
        self, user_api: QuickPizzaClient, kind: str
    ) -> None:
        ingredients = [
            Ingredient.model_validate(i)
            for i in user_api.list_ingredients(kind).body["ingredients"]
        ]

        assert all(i.vegetarian for i in ingredients)

    @pytest.mark.validation
    def test_an_unknown_ingredient_type_is_rejected(self, user_api: QuickPizzaClient) -> None:
        assert user_api.list_ingredients("cheese").status == 400
