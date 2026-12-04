export interface Ingredient {
  ID: number;
  name: string;
  caloriesPerSlice: number;
  vegetarian: boolean;
}

export interface Pizza {
  id: number;
  name: string;
  dough: { ID: number; name: string; caloriesPerSlice: number };
  ingredients: Ingredient[];
  tool: string;
}

export interface PizzaRecommendation {
  pizza: Pizza;
  calories: number;
  vegetarian: boolean;
}

/** Body of POST /api/pizza. Every field is optional; the server fills defaults. */
export interface PizzaRestrictions {
  maxCaloriesPerSlice?: number;
  mustBeVegetarian?: boolean;
  excludedIngredients?: string[];
  excludedTools?: string[];
  maxNumberOfToppings?: number;
  minNumberOfToppings?: number;
  customName?: string;
}

export interface Rating {
  id: number;
  stars: number;
  pizza_id: number;
}

export interface Credentials {
  username: string;
  password: string;
}
