// The API over the native module, or over nothing (an app on the old architecture). `node --test`.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createOfferzy, usableNative } from '../offerzy.ts';

function fakeNative() {
  const calls = [];
  let emit = () => {};
  return {
    calls,
    emit: (event) => emit(event),
    native: {
      configure: (key) => calls.push(['configure', key]),
      setUser: (id) => calls.push(['setUser', id]),
      show: async (options) => (calls.push(['show', options]), true),
      close: () => calls.push(['close']),
      isShowing: () => true,
      setLogLevel: (level) => calls.push(['setLogLevel', level]),
      nativeVersion: () => '0.1.2',
      onEvent: (listener) => {
        emit = listener;
        return { remove() {} };
      },
    },
  };
}

test('calls reach the native module, and empty options stay behind', async () => {
  const { native, calls, emit } = fakeNative();
  const offerzy = createOfferzy(native);
  const heard = [];
  offerzy.addListener('opened', () => heard.push('opened'));
  offerzy.configure({ placementKey: 'ofzy_live_1' });
  offerzy.setUser('user-1');
  assert.equal(await offerzy.show({ sub1: 'home', sub2: '', offerId: undefined }), true);
  offerzy.setLogLevel('debug');
  offerzy.close();
  emit({ type: 'opened' });
  assert.deepEqual(calls, [
    ['configure', 'ofzy_live_1'],
    ['setUser', 'user-1'],
    ['show', { sub1: 'home' }],
    ['setLogLevel', 'debug'],
    ['close'],
  ]);
  assert.equal(offerzy.isShowing(), true);
  assert.equal(offerzy.nativeVersion, '0.1.2');
  assert.deepEqual(heard, ['opened']);
});

test('a missing module gives rebuild instructions without guessing the architecture', async () => {
  const logged = [];
  const quiet = console.error;
  console.error = (message) => logged.push(message);
  try {
    const offerzy = createOfferzy(null);
    const errors = [];
    offerzy.addListener('error', (error) => errors.push(error));
    offerzy.configure({ placementKey: 'ofzy_live_1' });
    offerzy.setUser('user-1');
    offerzy.setLogLevel('debug');
    offerzy.close();
    assert.equal(await offerzy.show(), false);
    assert.equal(offerzy.isShowing(), false);
    assert.equal(offerzy.nativeVersion, '');
    assert.equal(errors.length, 1);
    assert.equal(errors[0].code, 'INTERNAL');
    assert.equal(errors[0].retryable, false);
    assert.match(errors[0].message, /native module is missing/);
    assert.match(errors[0].message, /rebuild/i);
    assert.match(errors[0].message, /pod install/);
    assert.match(errors[0].message, /development build/);
    assert.match(errors[0].message, /new architecture/);
    assert.equal(logged.length, 1, 'warned once, not on every call');
  } finally {
    console.error = quiet;
  }
});

test("the old bridge's copy of the module (no onEvent) counts as missing, and the app still starts", async () => {
  // What TurboModuleRegistry.get returns on Android with React Native 0.80/0.81 and the new architecture off.
  const bridge = { configure() {}, setUser() {}, show: async () => true, close() {}, isShowing: () => false, setLogLevel() {}, nativeVersion: () => '0.1.3' };
  assert.equal(usableNative(bridge), null);
  assert.equal(usableNative(undefined), null);
  assert.equal(usableNative(null), null);
  const { native } = fakeNative();
  assert.equal(usableNative(native), native);

  const quiet = console.error;
  console.error = () => {};
  try {
    const offerzy = createOfferzy(usableNative(bridge));
    const errors = [];
    offerzy.addListener('error', (error) => errors.push(error.code));
    assert.equal(await offerzy.show(), false);
    assert.deepEqual(errors, ['INTERNAL']);
  } finally {
    console.error = quiet;
  }
});

test('open sets the key and the user, then shows, in one call (also unbound)', async () => {
  const { native, calls } = fakeNative();
  const { open } = createOfferzy(native);
  assert.equal(await open({ placementKey: 'ofzy_live_1', userId: 'user-1', offerId: '', sub1: 'home' }), true);
  assert.deepEqual(calls, [
    ['configure', 'ofzy_live_1'],
    ['setUser', 'user-1'],
    ['show', { sub1: 'home' }],
  ]);
});

test('open without the native module resolves false and says why', async () => {
  const quiet = console.error;
  console.error = () => {};
  try {
    const offerzy = createOfferzy(null);
    const errors = [];
    offerzy.addListener('error', (error) => errors.push(error.code));
    assert.equal(await offerzy.open({ placementKey: 'ofzy_live_1', userId: 'user-1' }), false);
    assert.deepEqual(errors, ['INTERNAL']);
  } finally {
    console.error = quiet;
  }
});
