import { useCallback, useState } from 'react';
import { ApiError, ratePizza, recommendPizza, type Recommendation } from '../api/quickpizza';
import type { Session } from '../session/sessionStore';
import { HomeScreen } from './HomeScreen';
import { RatingScreen } from './RatingScreen';

interface SignedInProps {
  session: Session;
  onSignOut: () => void;
  onExpired: () => Promise<void>;
}

/** What a signed-in user does: get a pizza, rate it once. Keeps the pizza between the screens. */
export function SignedIn({ session, onSignOut, onExpired }: SignedInProps) {
  const [recommendation, setRecommendation] = useState<Recommendation | null>(null);
  // Kept with its pizza: a slow rating may arrive after the user already asked for a new one.
  const [rated, setRated] = useState<{ pizzaId: number; stars: number } | null>(null);
  const [rating, setRating] = useState(false);

  /** A 401 here means the session ended, not a wrong password. */
  const withSession = async (request: (token: string) => Promise<void>) => {
    try {
      await request(session.token);
    } catch (cause) {
      if (cause instanceof ApiError && cause.reason === 'unauthorized') return onExpired();
      throw cause;
    }
  };

  const recommend = () =>
    withSession(async (token) => {
      setRecommendation(await recommendPizza(token));
    });

  const closeRating = useCallback(() => setRating(false), []);

  if (rating && recommendation) {
    const { id, name } = recommendation.pizza;
    return (
      <RatingScreen
        onBack={closeRating}
        onSubmit={(given) =>
          withSession(async (token) => {
            await ratePizza(token, id, given);
            setRated({ pizzaId: id, stars: given });
            closeRating();
          })
        }
        pizzaName={name}
      />
    );
  }

  return (
    <HomeScreen
      onRate={() => setRating(true)}
      onRecommend={recommend}
      onSignOut={onSignOut}
      recommendation={recommendation}
      stars={rated && rated.pizzaId === recommendation?.pizza.id ? rated.stars : null}
      username={session.username}
    />
  );
}
