import pytest

from quickpizza_api.client import QuickPizzaClient
from quickpizza_api.data import build_unknown_token
from quickpizza_api.models import ErrorBody, Rating, RatingList


@pytest.mark.ratings
class TestRatings:
    @pytest.mark.smoke
    def test_full_lifecycle_create_read_update_delete(
        self, user_api: QuickPizzaClient, pizza_id: int
    ) -> None:
        created = user_api.rate(pizza_id, 4)
        assert created.status == 201
        rating = created.parse(Rating)
        assert (rating.stars, rating.pizza_id) == (4, pizza_id)

        assert rating in user_api.list_ratings().parse(RatingList).ratings
        assert user_api.get_rating(rating.id).parse(Rating) == rating

        updated = user_api.update_rating(rating.id, 2)
        assert updated.status == 200
        assert updated.parse(Rating).stars == 2

        assert user_api.delete_rating(rating.id).status == 204
        assert user_api.get_rating(rating.id).status == 404

    @pytest.mark.validation
    @pytest.mark.parametrize("stars", [0, 6, -1])
    def test_stars_outside_one_to_five_are_rejected(
        self, user_api: QuickPizzaClient, pizza_id: int, stars: int
    ) -> None:
        response = user_api.rate(pizza_id, stars)

        assert response.status == 400
        assert "between 1 and 5" in response.parse(ErrorBody).error

    @pytest.mark.validation
    def test_rating_a_pizza_that_does_not_exist_is_rejected(
        self, user_api: QuickPizzaClient
    ) -> None:
        assert user_api.rate(999_999_999, 3).status == 400

    @pytest.mark.security
    def test_one_user_cannot_read_change_or_delete_another_users_rating(
        self, user_api: QuickPizzaClient, other_user_api: QuickPizzaClient, pizza_id: int
    ) -> None:
        owner_rating = user_api.rate(pizza_id, 5).parse(Rating)
        intruder = other_user_api

        assert owner_rating not in intruder.list_ratings().parse(RatingList).ratings
        assert intruder.get_rating(owner_rating.id).status == 404
        assert intruder.update_rating(owner_rating.id, 1).status >= 400
        assert intruder.delete_rating(owner_rating.id).status >= 400
        # And the owner's rating is untouched.
        assert user_api.get_rating(owner_rating.id).parse(Rating) == owner_rating

    @pytest.mark.security
    def test_the_shared_default_user_cannot_delete_ratings(
        self, anonymous_api: QuickPizzaClient
    ) -> None:
        default_user = anonymous_api.with_token(build_unknown_token())

        response = default_user.delete_rating(1)

        assert response.status == 403
        assert "default user" in response.parse(ErrorBody).error
