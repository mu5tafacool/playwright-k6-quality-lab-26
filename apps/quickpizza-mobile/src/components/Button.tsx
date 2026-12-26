import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { colors } from '../theme';

interface ButtonProps {
  label: string;
  testID: string;
  onPress: () => void;
  /** Shows a spinner and ignores taps, so one action is never sent twice. */
  busy?: boolean;
}

export function Button({ label, testID, onPress, busy = false }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: busy, busy }}
      disabled={busy}
      onPress={onPress}
      style={({ pressed }) => [styles.button, (pressed || busy) && styles.dimmed]}
      testID={testID}
    >
      {busy ? (
        <ActivityIndicator color={colors.onPrimary} />
      ) : (
        <Text style={styles.label}>{label}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    backgroundColor: colors.primary,
    borderRadius: 10,
    justifyContent: 'center',
    minHeight: 50,
  },
  dimmed: { opacity: 0.7 },
  label: { color: colors.onPrimary, fontSize: 17, fontWeight: '600' },
});
