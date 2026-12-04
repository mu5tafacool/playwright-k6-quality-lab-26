import { test } from '@playwright/test';

/**
 * Method decorator: every decorated page-object method becomes a named, boxed step
 * in the HTML report and trace, e.g. "LoginPage.loginAs".
 *
 * Arguments are deliberately NOT part of the title, so passwords and tokens never reach the report.
 * `box: true` makes a failure point at the test line that called the method, not inside the POM.
 */
export function step(title?: string) {
  return function <This extends object, Args extends unknown[], Return>(
    target: (this: This, ...args: Args) => Promise<Return>,
    context: ClassMethodDecoratorContext<This, (this: This, ...args: Args) => Promise<Return>>,
  ) {
    return function (this: This, ...args: Args): Promise<Return> {
      const name = title ?? `${this.constructor.name}.${String(context.name)}`;
      return test.step(name, () => target.call(this, ...args), { box: true });
    };
  };
}
