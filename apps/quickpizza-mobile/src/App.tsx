import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { LoginScreen } from './screens/LoginScreen';
import { SignedIn } from './screens/SignedIn';
import { useSession } from './session/useSession';
import { colors } from './theme';

export function App() {
  const { session, loading, expired, signIn, signOut, expire } = useSession();

  return (
    <View style={styles.app}>
      <StatusBar style="dark" />
      {loading ? (
        <ActivityIndicator color={colors.primary} style={styles.loading} />
      ) : session ? (
        <SignedIn onExpired={expire} onSignOut={() => void signOut()} session={session} />
      ) : (
        <LoginScreen expired={expired} onSignIn={signIn} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  app: { backgroundColor: colors.background, flex: 1 },
  loading: { flex: 1 },
});
