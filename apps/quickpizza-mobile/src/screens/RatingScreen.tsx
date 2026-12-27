import { useEffect, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRequest } from '../api/useRequest';
import { Button } from '../components/Button';
import { ErrorText } from '../components/ErrorText';
import { Screen } from '../components/Screen';
import { testIds } from '../testIds';
import { colors } from '../theme';

const STARS = [1, 2, 3, 4, 5];

interface RatingScreenProps {
  pizzaName: string;
  onSubmit: (stars: number) => Promise<void>;
  onBack: () => void;
}

export function RatingScreen({ pizzaName, onSubmit, onBack }: RatingScreenProps) {
  const [selected, setSelected] = useState(0);
  const { busy, error, setError, run } = useRequest();

  // Android's back gesture returns to the pizza instead of closing the app.
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => subscription.remove();
  }, [onBack]);

  const select = (stars: number) => {
    setSelected(stars);
    setError(null);
  };

  const submit = () => {
    if (selected === 0) {
      setError('Choose 1 to 5 stars.');
      return;
    }
    void run(() => onSubmit(selected));
  };

  return (
    <Screen testID={testIds.rating.screen}>
      <Text accessibilityRole="header" style={styles.title}>
        How was your pizza?
      </Text>
      <Text style={styles.name} testID={testIds.rating.pizzaName}>
        {pizzaName}
      </Text>
      <View accessibilityRole="radiogroup" style={styles.stars}>
        {STARS.map((stars) => (
          <Pressable
            accessibilityLabel={stars === 1 ? '1 star' : `${stars} stars`}
            accessibilityRole="radio"
            accessibilityState={{ checked: stars === selected }}
            key={stars}
            onPress={() => select(stars)}
            style={styles.star}
            testID={testIds.rating.star(stars)}
          >
            <Text style={styles.starText}>{stars <= selected ? '★' : '☆'}</Text>
          </Pressable>
        ))}
      </View>
      <ErrorText message={error} testID={testIds.rating.error} />
      <Button busy={busy} label="Send rating" onPress={submit} testID={testIds.rating.submit} />
      <Button label="Back" onPress={onBack} testID={testIds.rating.back} variant="secondary" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { color: colors.text, fontSize: 26, fontWeight: '700' },
  name: { color: colors.muted, fontSize: 18 },
  stars: { flexDirection: 'row', justifyContent: 'space-between' },
  star: { alignItems: 'center', justifyContent: 'center', minHeight: 56, minWidth: 48 },
  starText: { color: colors.primary, fontSize: 40 },
});
