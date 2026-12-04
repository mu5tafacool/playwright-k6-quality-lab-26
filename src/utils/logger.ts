import { redact } from './redact';

/** Tiny logger that never prints secrets. Silent unless DEBUG=qa is set. */
export const log = {
  debug(message: string, data?: unknown): void {
    if (process.env.DEBUG !== 'qa') return;
    const suffix = data === undefined ? '' : ` ${JSON.stringify(redact(data))}`;
    console.log(`[qa] ${message}${suffix}`);
  },
};
