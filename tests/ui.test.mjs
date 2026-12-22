import test from 'node:test';
import { checkMenuWork, checkAccountSounds, checkAccountNavigation,checkLeaderboardDrag } from './ui-checks.mjs';
test('menu navigation reuses bitmaps and skips unchanged DOM work',checkMenuWork);
test('account success and logout audio',checkAccountSounds);

test('account toggles and returns to its originating panel without transitions',checkAccountNavigation);
test('leaderboard scrolls only by swiping or grabbing its visible thumb',checkLeaderboardDrag);
