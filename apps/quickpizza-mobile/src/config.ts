import { Platform } from 'react-native';

/**
 * Where QuickPizza runs. An Android emulator reaches the computer it runs on at 10.0.2.2, an iOS
 * simulator shares the computer's network. EXPO_PUBLIC_API_URL replaces both at build time.
 */
export const API_URL =
  process.env.EXPO_PUBLIC_API_URL ??
  Platform.select({ android: 'http://10.0.2.2:3333', default: 'http://localhost:3333' });

/** After this time a request counts as "server not reachable". */
export const REQUEST_TIMEOUT_MS = 10_000;
