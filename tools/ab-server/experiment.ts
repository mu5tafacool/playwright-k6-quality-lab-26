/**
 * The A/B test itself: who gets which variant, what counts as an event, and the result.
 * Pure functions, so all of it is tested without a server or a phone. See docs/ab-test.md.
 */
import { createHash } from 'node:crypto';

export type Variant = 'A' | 'B';

export const EVENT_NAMES = ['variant_shown', 'pizza_recommended', 'pizza_rated'] as const;
export type EventName = (typeof EVENT_NAMES)[number];

export interface ExperimentEvent {
  user: string;
  variant: Variant;
  name: EventName;
}

// Part of the hash, so the next experiment splits the same users in another way.
const EXPERIMENT = 'quick-choices';

/** The same name always gives the same variant, without saving it anywhere; about half get B. */
export function variantOf(user: string): Variant {
  const hash = createHash('sha256').update(`${EXPERIMENT}:${user}`).digest();
  return hash.readUInt32BE(0) % 2 === 0 ? 'A' : 'B';
}

/** The event, or undefined when a field is missing or has a value we do not know. */
export function parseEvent(body: unknown): ExperimentEvent | undefined {
  if (typeof body !== 'object' || body === null) return undefined;
  const { user, variant, name } = body as Record<string, unknown>;
  if (typeof user !== 'string' || user === '') return undefined;
  if (variant !== 'A' && variant !== 'B') return undefined;
  const known = EVENT_NAMES.find((eventName) => eventName === name);
  return known && { user, variant, name: known };
}

export interface VariantResult {
  /** Users who got at least one pizza. */
  recommended: number;
  /** Those of them who rated at least one. */
  rated: number;
  /** rated / recommended, or null while nobody got a pizza. */
  rate: number | null;
}

/** Counts users, not events: someone who rates five pizzas is still one user who rated. */
export function resultsOf(events: readonly ExperimentEvent[]): Record<Variant, VariantResult> {
  const usersWith = (variant: Variant, name: EventName) =>
    new Set(events.filter((e) => e.variant === variant && e.name === name).map((e) => e.user));

  const resultOf = (variant: Variant): VariantResult => {
    const recommended = usersWith(variant, 'pizza_recommended');
    const rated = [...usersWith(variant, 'pizza_rated')].filter((user) => recommended.has(user));
    return {
      recommended: recommended.size,
      rated: rated.length,
      rate: recommended.size === 0 ? null : rated.length / recommended.size,
    };
  };
  return { A: resultOf('A'), B: resultOf('B') };
}
