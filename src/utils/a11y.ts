import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';

/** WCAG 2.2 levels A and AA. axe's extra "best practice" advice is left out on purpose. */
const WCAG_A_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

export interface A11yScope {
  /** Check only these axe rules, e.g. ['color-contrast']. Default: every WCAG A and AA rule. */
  only?: string[];
  /** Leave out these rules. Only for a rule that has its own known-issue test. */
  except?: string[];
}

/** Scans the page as it is now and returns one readable line per broken rule and element. */
export async function findA11yViolations(
  page: Page,
  { only, except = [] }: A11yScope = {},
): Promise<string[]> {
  const axe = new AxeBuilder({ page });
  if (only) axe.withRules(only);
  else axe.withTags(WCAG_A_AA).disableRules(except);

  const { violations } = await axe.analyze();
  return violations.flatMap(({ id, impact, help, nodes }) => [
    `${id} (${impact}): ${help}`,
    ...nodes.map((node) => `  ${node.target.join(' ')}  ${node.any[0]?.message ?? ''}`.trimEnd()),
  ]);
}
