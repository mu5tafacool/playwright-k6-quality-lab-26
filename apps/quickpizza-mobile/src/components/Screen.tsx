import type { ReactNode } from 'react';
import { ScrollView, StyleSheet } from 'react-native';

interface ScreenProps {
  testID: string;
  children: ReactNode;
}

/** Scrolls when the content is longer than a small phone. */
export function Screen({ testID, children }: ScreenProps) {
  return (
    <ScrollView
      contentContainerStyle={styles.content}
      // Without this, the first tap on a button only closes the keyboard.
      keyboardShouldPersistTaps="handled"
      testID={testID}
    >
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // Content starts at the top, so the keyboard never covers a field or its button.
  content: { gap: 14, paddingBottom: 48, paddingHorizontal: 24, paddingTop: 96 },
});
