import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  CswapError,
  needsLogin,
  parseAccountList,
  parseAutoEventLine,
  parseSwitchResult,
  shownUsage,
} from '../src/cswapJson';

// The example from claude-swap's README.
const LIST = JSON.stringify({
  schemaVersion: 1,
  activeAccountNumber: 2,
  accounts: [
    {
      number: 2,
      email: 'you@example.com',
      active: true,
      usageStatus: 'ok',
      usage: {
        fiveHour: { pct: 25.0, resetsAt: '2026-06-22T23:29:59Z' },
        sevenDay: { pct: 16.0, resetsAt: '2026-06-26T17:59:59Z' },
      },
    },
  ],
});

test('parses the account list', () => {
  const list = parseAccountList(LIST);
  assert.equal(list.activeAccountNumber, 2);
  assert.equal(list.accounts[0].usage?.fiveHour?.pct, 25);
});

test('a handled cswap error becomes a CswapError with its message', () => {
  const out = JSON.stringify({ schemaVersion: 1, error: { type: 'X', message: 'no accounts' } });
  assert.throws(() => parseAccountList(out), (e: unknown) => e instanceof CswapError && e.message === 'no accounts');
});

test('rejects an unknown schema version and non-JSON output', () => {
  assert.throws(() => parseAccountList(JSON.stringify({ schemaVersion: 2, accounts: [] })), CswapError);
  assert.throws(() => parseAccountList('Traceback ...'), CswapError);
});

test('parses a switch result', () => {
  const result = parseSwitchResult(JSON.stringify({ schemaVersion: 1, switched: false, reason: 'already active' }));
  assert.deepEqual(result, { switched: false, reason: 'already active' });
});

test('auto event lines: events parse, other lines are skipped', () => {
  assert.equal(parseAutoEventLine('{"schemaVersion":1,"event":"switch","ts":"x"}')?.event, 'switch');
  assert.equal(parseAutoEventLine('not json'), null);
  assert.equal(parseAutoEventLine('{"schemaVersion":1}'), null);
});

test('falls back to last known usage and flags expired logins', () => {
  const account = {
    number: 1,
    email: 'a@example.com',
    active: false,
    usageStatus: 'token_expired',
    usage: null,
    lastGoodUsage: { fiveHour: { pct: 50 } },
  };
  assert.equal(shownUsage(account)?.fiveHour?.pct, 50);
  assert.equal(needsLogin(account), true);
});
