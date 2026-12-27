import { sauceLabsApp } from '../src/flows/sauceLabsApp.ts';
import { freshAppHooks } from './mocha-hooks.ts';
import { sauceLabsSuite } from './wdio.shared.conf.ts';

export const mochaHooks = freshAppHooks(sauceLabsApp, sauceLabsSuite);
