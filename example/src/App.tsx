import { useEffect, useState } from 'react';
import {
  Button,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useColorScheme,
  View,
} from 'react-native';
import { Offerzy, type OfferzyError } from '@offerzy/react-native';

/** Your placement's public key, from the Offerzy dashboard. It can also be typed in the app. */
const PLACEMENT_KEY = '';
/** Your own id for the signed-in user. */
const USER_ID = 'example-user-1';

/**
 * While working on the package: a helper on this computer (port 8765, `adb reverse` on Android)
 * hands out a test placement and runs the checks below, then gets their results.
 */
const HELPER = 'http://127.0.0.1:8765';

type TestConfig = {
  key: string;
  user: string;
  selfTest: boolean;
  autoShow?: boolean;
};

export default function App() {
  const [lines, setLines] = useState<string[]>([]);
  const [status, setStatus] = useState('');
  const [key, setKey] = useState(PLACEMENT_KEY);
  // Optional: an offer to open the wall at (ofzy_offer_…), as Offerzy.show({ offerId }) does.
  const [offerId, setOfferId] = useState('');
  const ink = useColorScheme() === 'dark' ? DARK : LIGHT;
  const log = (line: string) => setLines((all) => [...all, line]);

  useEffect(() => {
    const subscriptions = [
      Offerzy.addListener('opened', () => log('opened')),
      Offerzy.addListener('closed', () => log('closed')),
      Offerzy.addListener('reward', (r) =>
        log(`reward ${r.amount} ${r.currency}`)
      ),
      Offerzy.addListener('error', (e: OfferzyError) => log(`error ${e.code}`)),
    ];
    Offerzy.setLogLevel('debug');
    Offerzy.setUser(USER_ID);

    if (__DEV__) {
      testConfig().then((config) => {
        if (!config) return;
        setKey(config.key);
        Offerzy.configure({ placementKey: config.key });
        Offerzy.setUser(config.user);
        setStatus('Test placement from the helper');
        if (config.selfTest) selfTest(config, setStatus);
        else if (config.autoShow) Offerzy.show({ sub1: 'example' });
      });
    }
    return () => subscriptions.forEach((s) => s.remove());
  }, []);

  return (
    <View style={[styles.container, { backgroundColor: ink.background }]}>
      <Text style={[styles.title, { color: ink.text }]}>
        Offerzy React Native
      </Text>
      <Text style={styles.muted}>
        package {Offerzy.version} · {Platform.OS} SDK {Offerzy.nativeVersion}
      </Text>
      {status ? <Text style={styles.muted}>{status}</Text> : null}
      <TextInput
        style={[styles.input, { color: ink.text, borderColor: ink.border }]}
        placeholderTextColor={ink.muted}
        value={key}
        onChangeText={(text) => setKey(text.trim())}
        placeholder="Your placement's public key"
        autoCapitalize="none"
        autoCorrect={false}
      />
      <TextInput
        style={[styles.input, { color: ink.text, borderColor: ink.border }]}
        placeholderTextColor={ink.muted}
        value={offerId}
        onChangeText={(text) => setOfferId(text.trim())}
        placeholder="Offer ID (optional): ofzy_offer_…"
        autoCapitalize="none"
        autoCorrect={false}
      />
      <Text style={styles.muted}>User: {USER_ID}</Text>
      <Button
        title="Show offerwall"
        onPress={() =>
          Offerzy.open({
            placementKey: key,
            userId: USER_ID,
            offerId: offerId || undefined,
            sub1: 'example',
          })
        }
      />
      <Button title="Sign out" onPress={() => Offerzy.setUser(null)} />
      <Button title="Sign in" onPress={() => Offerzy.setUser(USER_ID)} />
      <ScrollView style={styles.log}>
        <Text style={[styles.mono, { color: ink.text }]} testID="events">
          {lines.length ? lines.join('\n') : 'No events yet'}
        </Text>
      </ScrollView>
    </View>
  );
}

async function testConfig(): Promise<TestConfig | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1500);
    const response = await fetch(`${HELPER}/config`, {
      signal: controller.signal,
    });
    clearTimeout(timer);
    return response.ok ? ((await response.json()) as TestConfig) : null;
  } catch {
    return null;
  }
}

type Seen = { type: string; code?: string };

/**
 * The package's own checks: JavaScript → native → events back, on a real device or simulator.
 * Event-driven only: Android pauses JavaScript timers while the wall's screen is on top.
 */
async function selfTest(config: TestConfig, setStatus: (s: string) => void) {
  const seen: Seen[] = [];
  const waiters: Array<() => void> = [];
  const note = (event: Seen) => {
    seen.push(event);
    waiters.splice(0).forEach((wake) => wake());
  };
  const subscriptions = [
    Offerzy.addListener('opened', () => note({ type: 'opened' })),
    Offerzy.addListener('closed', () => note({ type: 'closed' })),
    Offerzy.addListener('error', (e) => note({ type: 'error', code: e.code })),
  ];
  /** Resolves once `count` events have been seen in all, or after `ms` (only counted while the app is in front). */
  const until = (count: number, ms = 30000) =>
    new Promise<void>((resolve) => {
      const check = () =>
        seen.length >= count ? resolve() : waiters.push(check);
      setTimeout(resolve, ms);
      check();
    });
  const results: Array<{ name: string; ok: boolean; detail: string }> = [];
  const check = (name: string, ok: boolean, detail: unknown) =>
    results.push({ name, ok, detail: JSON.stringify(detail) });
  const since = (from: number) =>
    seen.slice(from).map((e) => (e.code ? `${e.type} ${e.code}` : e.type));

  setStatus('Self-test running');
  check(
    'native version',
    /^\d+\.\d+\.\d+$/.test(Offerzy.nativeVersion),
    Offerzy.nativeVersion
  );

  // 1. Opens; closing from the app as soon as it's up gives exactly one closed.
  let from = seen.length;
  const close = Offerzy.addListener('opened', () => Offerzy.close());
  const opened = await Offerzy.show({ sub1: 'rn-self-test' });
  await until(from + 2);
  close.remove();
  check('show resolves true', opened === true, opened);
  check(
    'opened then closed',
    since(from).join(',') === 'opened,closed',
    since(from)
  );
  check(
    'isShowing after close',
    Offerzy.isShowing() === false,
    Offerzy.isShowing()
  );

  // 2. A placeholder user id: refused before anything opens.
  from = seen.length;
  Offerzy.setUser('{USER_ID}');
  const refused = await Offerzy.show();
  await until(from + 1, 5000);
  check(
    'placeholder user refused',
    refused === false && since(from).join(',') === 'error INVALID_USER_ID',
    { refused, events: since(from) }
  );

  // 3. No user.
  from = seen.length;
  Offerzy.setUser(null);
  const noUser = await Offerzy.show();
  await until(from + 1, 5000);
  check(
    'no user refused',
    noUser === false && since(from).join(',') === 'error USER_NOT_SET',
    { noUser, events: since(from) }
  );

  // 4. Signing out while it's up closes it.
  from = seen.length;
  Offerzy.setUser(config.user);
  const signOut = Offerzy.addListener('opened', () => Offerzy.setUser(null));
  await Offerzy.show();
  await until(from + 2);
  signOut.remove();
  check(
    'sign out closes it',
    since(from).join(',') === 'opened,closed',
    since(from)
  );

  // 5. A second show while one is up is refused.
  from = seen.length;
  Offerzy.setUser(config.user);
  let second: boolean | null = null;
  const twice = Offerzy.addListener('opened', async () => {
    second = await Offerzy.show();
    Offerzy.close();
  });
  await Offerzy.show();
  await until(from + 3);
  twice.remove();
  check(
    'second show refused',
    second === false &&
      since(from).join(',') === 'opened,error ALREADY_SHOWING,closed',
    { second, events: since(from) }
  );

  // 6. An unknown key: the wall itself loads and says so; then the app closes it.
  from = seen.length;
  Offerzy.configure({
    placementKey: 'ofzy_live_00000000000000000000000000000000',
  });
  const unknown = Offerzy.addListener('error', (e) => {
    if (e.code === 'INVALID_KEY') Offerzy.close();
  });
  await Offerzy.show();
  await until(from + 3, 45000);
  unknown.remove();
  check(
    'unknown key reported by the wall',
    since(from).join(',') === 'opened,error INVALID_KEY,closed',
    since(from)
  );
  Offerzy.configure({ placementKey: config.key });

  subscriptions.forEach((s) => s.remove());
  const passed = results.filter((r) => r.ok).length;
  setStatus(`Self-test: ${passed}/${results.length} passed`);
  await fetch(`${HELPER}/report`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      platform: Platform.OS,
      nativeVersion: Offerzy.nativeVersion,
      results,
      events: seen,
    }),
  }).catch(() => {});
}

/** The demo's own colours, light and dark (the wall paints itself). */
const LIGHT = {
  background: '#F3F4F7',
  text: '#15151C',
  muted: '#6B6B78',
  border: '#C9CAD3',
};
const DARK = {
  background: '#0E1015',
  text: '#F1F2F6',
  muted: '#9A9DAF',
  border: '#3A3D4A',
};

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, paddingTop: 72, gap: 8 },
  title: { fontSize: 22, fontWeight: '700' },
  muted: { color: '#6B6B78' },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }),
    fontSize: 13,
  },
  log: { marginTop: 16, flex: 1 },
  mono: {
    fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }),
    fontSize: 13,
  },
});
