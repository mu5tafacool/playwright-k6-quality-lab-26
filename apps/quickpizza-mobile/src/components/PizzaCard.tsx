import { StyleSheet, Text, View } from 'react-native';
import type { Recommendation } from '../api/quickpizza';
import { testIds } from '../testIds';
import { colors } from '../theme';
import { Button } from './Button';

interface PizzaCardProps {
  recommendation: Recommendation;
  /** The stars the user gave this pizza, or null when it is not rated yet. */
  stars: number | null;
  onRate: () => void;
}

export function PizzaCard({ recommendation, stars, onRate }: PizzaCardProps) {
  const { pizza, calories, vegetarian } = recommendation;
  return (
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.name} testID={testIds.pizza.name}>
        {pizza.name}
      </Text>
      <Text style={styles.line} testID={testIds.pizza.dough}>
        {`Dough: ${pizza.dough.name}`}
      </Text>
      <Text style={styles.line} testID={testIds.pizza.ingredients}>
        {`Ingredients: ${pizza.ingredients.map(({ name }) => name).join(', ')}`}
      </Text>
      <Text style={styles.line} testID={testIds.pizza.calories}>
        {`Calories per slice: ${calories}`}
      </Text>
      <Text style={styles.line} testID={testIds.pizza.vegetarian}>
        {`Vegetarian: ${vegetarian ? 'yes' : 'no'}`}
      </Text>
      {stars === null ? (
        <Button
          label="Rate this pizza"
          onPress={onRate}
          testID={testIds.pizza.rate}
          variant="secondary"
        />
      ) : (
        <Text style={styles.rated} testID={testIds.pizza.rated}>
          {`Thanks! You gave ${stars} of 5 stars.`}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 14,
    borderWidth: 1,
    gap: 8,
    padding: 18,
  },
  name: { color: colors.text, fontSize: 22, fontWeight: '700' },
  line: { color: colors.text, fontSize: 16 },
  rated: { color: colors.primary, fontSize: 16, fontWeight: '600', marginTop: 6 },
});
