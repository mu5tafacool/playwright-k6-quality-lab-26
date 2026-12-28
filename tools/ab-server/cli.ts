/** Starts the A/B test server for trying the app by hand: npm run ab:server */
import { AB_PORT, startAbServer } from './server';

startAbServer().then(
  () => {
    const url = `http://localhost:${AB_PORT}`;
    console.log(`A/B test server: ${url} (Ctrl+C stops it; events are kept in memory only)`);
    console.log(`Variant of a user: ${url}/users/<name>/variant`);
    console.log(`Results:           ${url}/results`);
  },
  (error: Error) => {
    console.error(error.message);
    process.exitCode = 1;
  },
);
