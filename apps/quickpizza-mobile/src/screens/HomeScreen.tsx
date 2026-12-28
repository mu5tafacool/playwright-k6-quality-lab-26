import { StyleSheet, Text, View } from 'react-native';
import type { PizzaWishes, Recommendation } from '../api/quickpizza';
import { useRequest } from '../api/useRequest';
import { Button } from '../components/Button';
import { ErrorText } from '../components/ErrorText';
import { PizzaCard } from '../components/PizzaCard';
import { Screen } from '../components/Screen';
import { testIds } from '../testIds';
import { colors } from '../theme';

/** QuickPizza misses lower limits: at 400, half of its pizzas had more calories. */
const LIGHT_CALORIES = 500;

const QUICK_CHOICES: { label: string; testID: string; wishes: PizzaWishes }[] = [
  {
    label: 'Vegetarian',
    testID: testIds.home.quickVegetarian,
    wishes: { mustBeVegetarian: true },
  },
  {
    label: 'Light',
    testID: testIds.home.quickLight,
    wishes: { maxCaloriesPerSlice: LIGHT_CALORIES },
  },
];

interface HomeScreenProps {
  username: string;
  recommendation: Recommendation | null;
  stars: number | null;
  /** Variant B of the A/B test. */
  showsQuickChoices: boolean;
  onRecommend: (wishes: PizzaWishes) => Promise<void>;
  onRate: () => void;
  onSignOut: () => void;
}

export function HomeScreen(props: HomeScreenProps) {
  const { username, recommendation, stars, showsQuickChoices } = props;
  const { onRecommend, onRate, onSignOut } = props;
  const { busy, error, run } = useRequest();

  return (
    <Screen testID={testIds.home.screen}>
      <Text accessibilityRole="header" style={styles.greeting} testID={testIds.home.greeting}>
        {`Hello, ${username}!`}
      </Text>
      {showsQuickChoices && (
        <View style={styles.choices}>
          {QUICK_CHOICES.map(({ label, testID, wishes }) => (
            <View key={testID} style={styles.choice}>
              <Button
                busy={busy}
                label={label}
                onPress={() => void run(() => onRecommend(wishes))}
                testID={testID}
                variant="secondary"
              />
            </View>
          ))}
        </View>
      )}
      <Button
        busy={busy}
        label="Recommend a pizza"
        onPress={() => void run(() => onRecommend({}))}
        testID={testIds.home.recommend}
      />
      <ErrorText message={error} testID={testIds.home.error} />
      {recommendation && (
        <PizzaCard onRate={onRate} recommendation={recommendation} stars={stars} />
      )}
      <Button
        label="Sign out"
        onPress={onSignOut}
        testID={testIds.home.signOut}
        variant="secondary"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  greeting: { color: colors.text, fontSize: 26, fontWeight: '700' },
  choices: { flexDirection: 'row', gap: 12 },
  choice: { flex: 1 },
});
