export interface Ingredient {
  ID: number;
  name: string;
  caloriesPerSlice: number;
  vegetarian: boolean;
}

export type IngredientType = 'olive_oil' | 'tomato' | 'mozzarella' | 'topping';

export interface Dough {
  ID: number;
  name: string;
  caloriesPerSlice: number;
}

export interface Pizza {
  id: number;
  name: string;
  dough: Dough;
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

export interface User {
  id: number;
  username: string;
}

export interface Credentials {
  username: string;
  password: string;
}
