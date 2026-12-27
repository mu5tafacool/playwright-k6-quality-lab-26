import { StyleSheet, Text } from 'react-native';
import type { Recommendation } from '../api/quickpizza';
import { useRequest } from '../api/useRequest';
import { Button } from '../components/Button';
import { ErrorText } from '../components/ErrorText';
import { PizzaCard } from '../components/PizzaCard';
import { Screen } from '../components/Screen';
import { testIds } from '../testIds';
import { colors } from '../theme';

interface HomeScreenProps {
  username: string;
  recommendation: Recommendation | null;
  stars: number | null;
  onRecommend: () => Promise<void>;
  onRate: () => void;
  onSignOut: () => void;
}

export function HomeScreen(props: HomeScreenProps) {
  const { username, recommendation, stars, onRecommend, onRate, onSignOut } = props;
  const { busy, error, run } = useRequest();

  return (
    <Screen testID={testIds.home.screen}>
      <Text accessibilityRole="header" style={styles.greeting} testID={testIds.home.greeting}>
        {`Hello, ${username}!`}
      </Text>
      <Button
        busy={busy}
        label="Recommend a pizza"
        onPress={() => void run(onRecommend)}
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
});
