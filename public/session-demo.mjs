// Deliberately page-only test data. This module makes no network/storage calls.
// Real accounts will require bcrypt, parameterized SQL and database sessions.
export const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const MONDAY_RESET = Date.UTC(1970, 0, 5, 5); // Monday 05:00 UTC, shared worldwide.
export const weekEnd = now => MONDAY_RESET + (Math.floor((now - MONDAY_RESET) / WEEK_MS) + 1) * WEEK_MS;
export const visibleScore = score => Math.min(9999, Math.max(0, Math.floor(score)));
export const visibleStat = value => Math.min(9999999, Math.max(0, Math.floor(value)));
export function usernameError(name) {
  if (name.length < 5 || name.length > 20) return 'USE 5 TO 20 CHARACTERS';
  if (!/^[A-Za-z0-9_]+$/.test(name)) return 'LETTERS NUMBERS OR UNDERSCORE';
  if ((name.match(/[A-Za-z]/g) || []).length < 5) return 'FIVE LETTERS REQUIRED';
  if ((name.match(/_/g) || []).length > 1) return 'ONE UNDERSCORE ONLY';
  return '';
}
export function compareEntries(a, b) {
  const left = a.username.toUpperCase(), right = b.username.toUpperCase();
  return b.score - a.score || (left < right ? -1 : left > right ? 1 : 0);
}
export function countdown(end, now) {
  let seconds = Math.max(0, Math.ceil((end - now) / 1000));
  const days = Math.floor(seconds / 86400); seconds %= 86400;
  const hours = Math.floor(seconds / 3600); seconds %= 3600;
  const minutes = Math.floor(seconds / 60); seconds %= 60;
  return `${days}:${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
async function verifier(password) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(password));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}
export class SessionDemo {
  constructor({ random = Math.random, now = () => Date.now(), demoCount } = {}) {
    this.now = now; this.accounts = new Map(); this.current = null;
    this.entries = new Map(); this.endsAt = weekEnd(now()); this.runOwner = null;
    const first = ['Cloud', 'Pixel', 'Flappy', 'Wing', 'Sky', 'Golden', 'Tiny', 'Night', 'Breezy', 'Feather'];
    const last = ['Pilot', 'Runner', 'Bird', 'Flyer', 'Comet', 'Rider', 'Finch', 'Falcon', 'Robin', 'Swift'];
    const count = demoCount ?? 20 + Math.floor(random() * 11);
    for (let i = 0; i < count; i++) {
      const username = first[Math.floor(random() * first.length)] + last[Math.floor(random() * last.length)] + String(i + 1);
      const score = Math.max(1, Math.floor(random() ** 2 * 4500));
      this.entries.set(username.toLowerCase(), { username, score, flights: 1 + Math.floor(random() * 200) });
    }
  }
  async register(username, password, confirmation) {
    const error = usernameError(username);
    if (error) return error;
    if (!password) return 'ENTER A PASSWORD';
    if (password !== confirmation) return 'PASSWORDS DO NOT MATCH';
    const key = username.toLowerCase();
    if (this.accounts.has(key)) return 'USERNAME TAKEN!';
    const passwordHash = await verifier(password);
    // Check again after the asynchronous digest; simultaneous submits cannot win.
    if (this.accounts.has(key)) return 'USERNAME TAKEN!';
    const account = { username, passwordHash, flights: 0, highScore: 0, top10: 0, top5: 0, top1: 0 };
    // Display-only demo names do not reserve usernames or grant their fake score
    // to a new account. The real test user must complete their own first run.
    this.entries.delete(key);
    this.accounts.set(key, account); this.current = account;
    return '';
  }
  async login(username, password) {
    const account = this.accounts.get(username.toLowerCase());
    if (!account || account.passwordHash !== await verifier(password)) return 'INCORRECT USER OR PASSWORD';
    this.current = account; return '';
  }
  logout() { this.current = null; }
  startFlight() {
    this.rollover(); this.runOwner = this.current;
    if (this.runOwner) this.runOwner.flights++;
  }
  finishFlight(score) {
    this.rollover();
    const owner = this.runOwner; this.runOwner = null;
    if (!owner || owner !== this.current) return;
    owner.highScore = Math.max(owner.highScore, score);
    const key = owner.username.toLowerCase(), previous = this.entries.get(key);
    this.entries.set(key, { username: owner.username, score: Math.max(previous?.score ?? 0, score), flights: (previous?.flights ?? 0) + 1 });
  }
  ranked() { this.rollover(); return [...this.entries.values()].filter(entry => entry.flights > 0).sort(compareEntries).slice(0, 50); }
  get eligible() { this.rollover(); return [...this.entries.values()].filter(entry => entry.flights > 0).length >= 10; }
  rollover() {
    const now = this.now();
    if (now < this.endsAt) return;
    const ranked = [...this.entries.values()].filter(entry => entry.flights > 0).sort(compareEntries);
    if (ranked.length >= 10) ranked.slice(0, 10).forEach((entry, index) => {
      const account = this.accounts.get(entry.username.toLowerCase());
      if (account) { account.top10++; if (index < 5) account.top5++; if (index === 0) account.top1++; }
    });
    this.entries.clear(); this.endsAt = weekEnd(now);
  }
}
