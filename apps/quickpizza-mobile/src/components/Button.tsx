import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { colors } from '../theme';

interface ButtonProps {
  label: string;
  testID: string;
  onPress: () => void;
  /** Shows a spinner and ignores taps, so one action is never sent twice. */
  busy?: boolean;
  variant?: 'primary' | 'secondary';
}

export function Button({ label, testID, onPress, busy = false, variant = 'primary' }: ButtonProps) {
  const primary = variant === 'primary';
  const textColor = primary ? colors.onPrimary : colors.primary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: busy, busy }}
      disabled={busy}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        primary ? styles.primary : styles.secondary,
        (pressed || busy) && styles.dimmed,
      ]}
      testID={testID}
    >
      {busy ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <Text style={[styles.label, { color: textColor }]}>{label}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { alignItems: 'center', borderRadius: 10, justifyContent: 'center', minHeight: 50 },
  primary: { backgroundColor: colors.primary },
  secondary: { borderColor: colors.primary, borderWidth: 1 },
  dimmed: { opacity: 0.7 },
  label: { fontSize: 17, fontWeight: '600' },
});
