/**
 * Every testID in the app. Appium finds them as resource id (Android) and accessibility id (iOS),
 * so renaming one is a breaking change for the mobile tests.
 */
export const testIds = {
  login: {
    screen: 'login-screen',
    username: 'login-username',
    password: 'login-password',
    submit: 'login-submit',
    error: 'login-error',
    notice: 'login-notice',
  },
  home: {
    screen: 'home-screen',
    greeting: 'home-greeting',
    signOut: 'home-sign-out',
    recommend: 'home-recommend',
    quickVegetarian: 'home-quick-vegetarian',
    quickLight: 'home-quick-light',
    error: 'home-error',
  },
  pizza: {
    name: 'pizza-name',
    dough: 'pizza-dough',
    ingredients: 'pizza-ingredients',
    calories: 'pizza-calories',
    vegetarian: 'pizza-vegetarian',
    rate: 'pizza-rate',
    rated: 'pizza-rated',
  },
  rating: {
    screen: 'rating-screen',
    pizzaName: 'rating-pizza-name',
    /** One per star: rating-star-1 ... rating-star-5. */
    star: (stars: number) => `rating-star-${stars}`,
    submit: 'rating-submit',
    back: 'rating-back',
    error: 'rating-error',
  },
} as const;
