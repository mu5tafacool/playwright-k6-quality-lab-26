import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { HomeScreen } from './screens/HomeScreen';
import { LoginScreen } from './screens/LoginScreen';
import { useSession } from './session/useSession';
import { colors } from './theme';

export function App() {
  const { session, loading, signIn, signOut } = useSession();

  return (
    <View style={styles.app}>
      <StatusBar style="dark" />
      {loading ? (
        <ActivityIndicator color={colors.primary} style={styles.loading} />
      ) : session ? (
        <HomeScreen onSignOut={() => void signOut()} username={session.username} />
      ) : (
        <LoginScreen onSignIn={signIn} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  app: { backgroundColor: colors.background, flex: 1 },
  loading: { flex: 1 },
});
