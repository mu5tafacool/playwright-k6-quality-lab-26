import { StyleSheet, Text, View } from 'react-native';
import { Button } from '../components/Button';
import { testIds } from '../testIds';
import { colors } from '../theme';

interface HomeScreenProps {
  username: string;
  onSignOut: () => void;
}

export function HomeScreen({ username, onSignOut }: HomeScreenProps) {
  return (
    <View style={styles.screen} testID={testIds.home.screen}>
      <Text accessibilityRole="header" style={styles.greeting} testID={testIds.home.greeting}>
        Hello, {username}!
      </Text>
      <Button label="Sign out" onPress={onSignOut} testID={testIds.home.signOut} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, gap: 24, paddingHorizontal: 24, paddingTop: 96 },
  greeting: { color: colors.text, fontSize: 26, fontWeight: '700' },
});
