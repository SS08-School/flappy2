import test from 'node:test';
import { checkMenuWork, checkAccountSounds } from './ui-checks.mjs';
test('menu navigation reuses bitmaps and skips unchanged DOM work',checkMenuWork);
test('account success and logout audio',checkAccountSounds);
