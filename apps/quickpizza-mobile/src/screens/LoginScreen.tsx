import { useRef } from 'react';
import { StyleSheet, Text, TextInput } from 'react-native';
import type { Credentials } from '../api/quickpizza';
import { useRequest } from '../api/useRequest';
import { Button } from '../components/Button';
import { ErrorText } from '../components/ErrorText';
import { Screen } from '../components/Screen';
import { testIds } from '../testIds';
import { colors } from '../theme';

interface LoginScreenProps {
  /** The saved session was no longer valid, so the user did not choose to be here. */
  expired: boolean;
  onSignIn: (credentials: Credentials) => Promise<void>;
}

export function LoginScreen({ expired, onSignIn }: LoginScreenProps) {
  // The native fields own their text and we only read it. Writing it back on every key press
  // (value={...}) can lose characters when text is typed very fast, as UI tests do.
  const typed = useRef<Credentials>({ username: '', password: '' });
  const { busy, error, setError, run } = useRequest();

  const submit = () => {
    const username = typed.current.username.trim();
    const { password } = typed.current;
    if (!username || !password) {
      setError('Enter your username and password.');
      return;
    }
    void run(() => onSignIn({ username, password }));
  };

  return (
    <Screen testID={testIds.login.screen}>
      <Text accessibilityRole="header" style={styles.title}>
        QuickPizza
      </Text>
      <Text style={styles.hint}>Sign in to get a pizza recommendation.</Text>
      {expired && (
        <Text style={styles.notice} testID={testIds.login.notice}>
          Your session has ended. Please sign in again.
        </Text>
      )}
      <TextInput
        accessibilityLabel="Username"
        autoCapitalize="none"
        autoCorrect={false}
        onChangeText={(text) => {
          typed.current.username = text;
        }}
        placeholder="Username"
        placeholderTextColor={colors.muted}
        style={styles.input}
        testID={testIds.login.username}
      />
      <TextInput
        accessibilityLabel="Password"
        autoCapitalize="none"
        autoCorrect={false}
        onChangeText={(text) => {
          typed.current.password = text;
        }}
        onSubmitEditing={submit}
        placeholder="Password"
        placeholderTextColor={colors.muted}
        returnKeyType="done"
        secureTextEntry
        style={styles.input}
        testID={testIds.login.password}
      />
      <ErrorText message={error} testID={testIds.login.error} />
      <Button busy={busy} label="Sign in" onPress={submit} testID={testIds.login.submit} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { color: colors.text, fontSize: 32, fontWeight: '700' },
  hint: { color: colors.muted, fontSize: 16, marginBottom: 8 },
  notice: { color: colors.text, fontSize: 15, fontWeight: '600' },
  input: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 10,
    borderWidth: 1,
    color: colors.text,
    fontSize: 16,
    minHeight: 50,
    paddingHorizontal: 14,
  },
});
