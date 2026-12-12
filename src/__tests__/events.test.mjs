// The JavaScript side of the package: the native stream to listeners. `node --test`.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createEvents } from '../events.ts';

test('each event reaches its own listeners, in order', () => {
  const events = createEvents();
  const heard = [];
  events.add('opened', () => heard.push('opened'));
  events.add('reward', (r) => heard.push(['reward', r]));
  events.add('error', (e) => heard.push(['error', e]));
  events.add('closed', () => heard.push('closed'));
  events.dispatch({ type: 'opened' });
  events.dispatch({ type: 'reward', amount: 12.5, currency: 'Coins', offerName: 'Royal Match' });
  events.dispatch({ type: 'reward', amount: 3, currency: 'Coin' });
  events.dispatch({ type: 'error', code: 'LOAD_FAILED', message: 'No.', retryable: true });
  events.dispatch({ type: 'closed' });
  assert.deepEqual(heard, [
    'opened',
    ['reward', { amount: 12.5, currency: 'Coins', offerName: 'Royal Match' }],
    ['reward', { amount: 3, currency: 'Coin', offerName: null }],
    ['error', { code: 'LOAD_FAILED', message: 'No.', retryable: true }],
    'closed',
  ]);
});

test('what the native side never sends is ignored, and a bare error is still an error', () => {
  const events = createEvents();
  const heard = [];
  events.add('reward', (r) => heard.push(r));
  events.add('error', (e) => heard.push(e));
  events.dispatch({ type: 'dance' });
  events.dispatch({ type: 'reward', currency: 'Coins' });
  events.dispatch({ type: 'reward', amount: 5 });
  events.dispatch({ type: 'error' });
  assert.deepEqual(heard, [{ code: 'INTERNAL', message: '', retryable: false }]);
});

test('remove stops one listener; one that throws stops no other', () => {
  const events = createEvents();
  const heard = [];
  const quiet = console.error;
  console.error = () => {};
  try {
    events.add('opened', () => {
      throw new Error('boom');
    });
    const first = events.add('opened', () => heard.push('first'));
    events.add('opened', () => heard.push('second'));
    events.dispatch({ type: 'opened' });
    first.remove();
    first.remove();
    events.dispatch({ type: 'opened' });
  } finally {
    console.error = quiet;
  }
  assert.deepEqual(heard, ['first', 'second', 'second']);
});

test('an event that does not exist is refused', () => {
  assert.throws(() => createEvents().add('rewarded', () => {}), /no 'rewarded' event/);
});

test('Offerzy.version is the package version', () => {
  const pkg = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));
  const source = readFileSync(new URL('../index.tsx', import.meta.url), 'utf8');
  assert.equal(source.match(/version: '([^']+)'/)?.[1], pkg.version);
});
