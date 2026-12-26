/**
 * Every testID in the app. Appium finds them as resource id (Android) and accessibility id (iOS),
 * so renaming one is a breaking change for the mobile tests.
 */
export const testIds = {
  login: {
    screen: 'login-screen',
    username: 'login-username',
    password: 'login-password',
    submit: 'login-submit',
    error: 'login-error',
  },
  home: {
    screen: 'home-screen',
    greeting: 'home-greeting',
    signOut: 'home-sign-out',
  },
} as const;
