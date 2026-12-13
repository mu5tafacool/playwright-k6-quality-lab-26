// Demo accounts that the app itself lists on its login screen. They exist only inside the demo
// app, so they are safe to keep in the repo (no real service, no real person).
export interface Credentials {
  username: string;
  password: string;
}

export const users = {
  standard: { username: 'bod@example.com', password: '10203040' },
  lockedOut: { username: 'alice@example.com', password: '10203040' },
} satisfies Record<string, Credentials>;
