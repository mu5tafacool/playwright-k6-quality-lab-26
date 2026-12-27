// Steps across screens that many tests need as setup.
import type { Credentials } from '../../../src/api/types.ts';
import { restartApp } from '../flows/app.ts';
import { registerUser } from './api.ts';
import { quickPizzaApp } from './app.ts';
import { homeScreen } from './screens/HomeScreen.ts';
import { loginScreen } from './screens/LoginScreen.ts';
import { ratingScreen } from './screens/RatingScreen.ts';

/** Creates a user and signs in with it: ends on the home screen. */
export async function signInAsNewUser(): Promise<Credentials> {
  const user = await registerUser();
  await loginScreen.signIn(user);
  await homeScreen.waitUntilShown();
  return user;
}

/** Asks for a pizza and opens its rating screen. Returns the name of the pizza. */
export async function openRatingOfNewPizza(): Promise<string> {
  await homeScreen.recommendPizza();
  const { name } = await homeScreen.recommendation();
  await homeScreen.openRating();
  await ratingScreen.waitUntilShown();
  return name;
}

export const reopenApp = (): Promise<void> => restartApp(quickPizzaApp);
