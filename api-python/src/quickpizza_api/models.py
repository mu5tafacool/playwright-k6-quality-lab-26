"""Response models. Validating a body against them is a contract check: a renamed or retyped
field fails the test with a clear message instead of a KeyError somewhere later."""

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

IngredientType = Literal["olive_oil", "tomato", "mozzarella", "topping"]


class Strict(BaseModel):
    """Exact contract: unknown fields are an error, so API drift is noticed."""

    model_config = ConfigDict(extra="forbid", frozen=True)


class Loose(BaseModel):
    """Only the fields the tests rely on; extra fields are allowed."""

    model_config = ConfigDict(extra="ignore", frozen=True)


class User(Strict):
    id: int
    username: str


class CurrentUser(User):
    """`GET /api/users/token/me` also echoes the token that was sent."""

    token: str = Field(min_length=16, max_length=16)


class Token(Strict):
    token: str = Field(min_length=16, max_length=16)


class Rating(Strict):
    id: int
    stars: int = Field(ge=1, le=5)
    pizza_id: int


class RatingList(Strict):
    ratings: list[Rating]


class Ingredient(Loose):
    id: int = Field(alias="ID")
    name: str
    calories_per_slice: int = Field(alias="caloriesPerSlice")
    vegetarian: bool


class Dough(Loose):
    id: int = Field(alias="ID")
    name: str
    calories_per_slice: int = Field(alias="caloriesPerSlice")


class Pizza(Loose):
    id: int
    name: str
    dough: Dough
    ingredients: list[Ingredient]
    tool: str


class Recommendation(Loose):
    pizza: Pizza
    calories: int
    vegetarian: bool


class ErrorBody(Loose):
    error: str
