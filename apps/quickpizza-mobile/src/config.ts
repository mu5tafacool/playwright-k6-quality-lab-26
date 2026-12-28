import { Platform } from 'react-native';

/**
 * The computer that runs the servers. An Android emulator reaches it at 10.0.2.2, an iOS simulator
 * shares its network.
 */
const COMPUTER = Platform.select({ android: 'http://10.0.2.2', default: 'http://localhost' });

/** Where QuickPizza runs. EXPO_PUBLIC_API_URL replaces it at build time. */
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? `${COMPUTER}:3333`;

/** The A/B test server (tools/ab-server). EXPO_PUBLIC_AB_URL replaces it at build time. */
export const AB_URL = process.env.EXPO_PUBLIC_AB_URL ?? `${COMPUTER}:3334`;

/** After this time a request counts as "server not reachable". */
export const REQUEST_TIMEOUT_MS = 10_000;

/** Short, because the user waits for the variant before the home screen opens. */
export const AB_TIMEOUT_MS = 2_000;
