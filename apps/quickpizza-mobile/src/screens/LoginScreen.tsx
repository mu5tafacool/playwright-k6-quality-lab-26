import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { ApiError, type ApiFailure, type Credentials } from '../api/quickpizza';
import { Button } from '../components/Button';
import { testIds } from '../testIds';
import { colors } from '../theme';

const MESSAGES: Record<ApiFailure, string> = {
  unauthorized: 'Wrong username or password.',
  unreachable: 'QuickPizza cannot be reached. Check that the server is running.',
  unexpected: 'Something went wrong. Please try again.',
};

interface LoginScreenProps {
  onSignIn: (credentials: Credentials) => Promise<void>;
}

export function LoginScreen({ onSignIn }: LoginScreenProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    // The keyboard's "done" key does not go through the button, so it needs its own guard.
    if (busy) return;
    const name = username.trim();
    if (!name || !password) {
      setError('Enter your username and password.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await onSignIn({ username: name, password });
    } catch (cause) {
      setError(MESSAGES[cause instanceof ApiError ? cause.reason : 'unexpected']);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.screen} testID={testIds.login.screen}>
      <Text accessibilityRole="header" style={styles.title}>
        QuickPizza
      </Text>
      <Text style={styles.hint}>Sign in to get a pizza recommendation.</Text>
      <TextInput
        accessibilityLabel="Username"
        autoCapitalize="none"
        autoCorrect={false}
        onChangeText={setUsername}
        placeholder="Username"
        placeholderTextColor={colors.muted}
        style={styles.input}
        testID={testIds.login.username}
        value={username}
      />
      <TextInput
        accessibilityLabel="Password"
        autoCapitalize="none"
        autoCorrect={false}
        onChangeText={setPassword}
        onSubmitEditing={() => void submit()}
        placeholder="Password"
        placeholderTextColor={colors.muted}
        returnKeyType="done"
        secureTextEntry
        style={styles.input}
        testID={testIds.login.password}
        value={password}
      />
      {error && (
        <Text accessibilityRole="alert" style={styles.error} testID={testIds.login.error}>
          {error}
        </Text>
      )}
      <Button
        busy={busy}
        label="Sign in"
        onPress={() => void submit()}
        testID={testIds.login.submit}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // Fields sit at the top, so the keyboard never covers them or the button.
  screen: { flex: 1, gap: 14, paddingHorizontal: 24, paddingTop: 96 },
  title: { color: colors.text, fontSize: 32, fontWeight: '700' },
  hint: { color: colors.muted, fontSize: 16, marginBottom: 8 },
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
  error: { color: colors.error, fontSize: 15 },
});
