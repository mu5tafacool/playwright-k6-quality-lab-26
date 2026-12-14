// Test tags for the mobile suite, built from the shared list in tags.json at the repo root.
// Mocha has no tag API, so tags go at the end of the title, where `--mochaOpts.grep` finds them
// (the same way Playwright matches its tags). `tag.smok` is a compile error.
import vocabulary from '../../tags.json';

export type TagName = keyof typeof vocabulary.tags;
export type Tag = `@${TagName}`;

export const tag = Object.fromEntries(
  Object.keys(vocabulary.tags).map((name) => [name, `@${name}`]),
) as { readonly [N in TagName]: `@${N}` };

/** A describe or it title with tags: tagged('Cart', tag.cart) → "Cart @cart". */
export const tagged = (title: string, ...tags: Tag[]): string => [title, ...tags].join(' ');
