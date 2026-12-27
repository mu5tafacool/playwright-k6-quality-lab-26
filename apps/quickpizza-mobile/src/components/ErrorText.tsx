import { StyleSheet, Text } from 'react-native';
import { colors } from '../theme';

interface ErrorTextProps {
  message: string | null;
  testID: string;
}

export function ErrorText({ message, testID }: ErrorTextProps) {
  if (!message) return null;
  return (
    <Text accessibilityRole="alert" style={styles.error} testID={testID}>
      {message}
    </Text>
  );
}

const styles = StyleSheet.create({
  error: { color: colors.error, fontSize: 15 },
});
