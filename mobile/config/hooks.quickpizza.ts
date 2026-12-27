import { quickPizzaApp } from '../src/quickpizza/app.ts';
import { freshAppHooks } from './mocha-hooks.ts';
import { quickPizzaSuite } from './wdio.shared.conf.ts';

export const mochaHooks = freshAppHooks(quickPizzaApp, quickPizzaSuite);
