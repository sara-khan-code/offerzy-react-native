import Native, { type NativeWallEvent } from './NativeOfferzyModule';
import { createEvents, type OfferzyListeners } from './events';

export type {
  OfferzyError,
  OfferzyErrorCode,
  OfferzyEventName,
  OfferzyListeners,
  OfferzyReward,
} from './events';

/** An offer to open the wall at, and values of your own that come back in postbacks. */
export type ShowOptions = {
  /** Opens the wall at this offer (ofzy_offer_…). */
  offerId?: string;
  /** Up to 255 characters each. */
  sub1?: string;
  sub2?: string;
  sub3?: string;
  sub4?: string;
  sub5?: string;
};

export type OfferzyLogLevel = 'none' | 'error' | 'info' | 'debug';

const events = createEvents();
// From the start, so nothing the wall says is missed. Listeners come and go on the JS side.
Native.onEvent((event: NativeWallEvent) => events.dispatch(event));

/** Only the options that hold something: the native SDKs skip empty ones too. */
function clean(options: ShowOptions) {
  const keys = ['offerId', 'sub1', 'sub2', 'sub3', 'sub4', 'sub5'] as const;
  const out: ShowOptions = {};
  for (const key of keys) {
    const value = options[key];
    if (typeof value === 'string' && value !== '') out[key] = value;
  }
  return out;
}

/**
 * The Offerzy offerwall, with Offerzy's Android and iOS SDKs underneath.
 *
 * ```ts
 * Offerzy.configure({ placementKey: 'your placement’s public key' }); // once, at launch
 * Offerzy.setUser(account.id);                                         // after the user signs in
 * await Offerzy.show();                                                // on a button
 * ```
 *
 * Users are credited by Offerzy's postbacks to your server, never from the app.
 */
export const Offerzy = {
  /** This package's version. */
  version: '0.1.0',

  /** The native SDK's version underneath. */
  get nativeVersion(): string {
    return Native.nativeVersion();
  },

  /** Sets the placement. Quick, never uses the network, and fine to call again. */
  configure({ placementKey }: { placementKey: string }) {
    Native.configure(placementKey);
  },

  /** Your own id for the user: it comes back in postbacks. `null` when they sign out, which closes the wall. */
  setUser(userId: string | null) {
    Native.setUser(userId);
  },

  /** Opens the wall, full screen. Resolves `false` when nothing opened; an `error` event says why. */
  show(options: ShowOptions = {}): Promise<boolean> {
    return Native.show(clean(options));
  },

  /** Closes the wall if it's open. */
  close() {
    Native.close();
  },

  /** Whether the wall is open. */
  isShowing(): boolean {
    return Native.isShowing();
  },

  /** How much the native SDK logs (Logcat or the Xcode console, under "Offerzy"). `error` at first. */
  setLogLevel(level: OfferzyLogLevel) {
    Native.setLogLevel(level);
  },

  /**
   * Hears what the wall does: `opened` first and `closed` last, exactly once each time it's shown,
   * with any `reward` in between. `error` when it couldn't open or load.
   *
   * **Never credit users from `reward`**: your server's postback does that, and may arrive later.
   */
  addListener<K extends keyof OfferzyListeners>(
    event: K,
    listener: OfferzyListeners[K]
  ): { remove(): void } {
    return events.add(event, listener);
  },
};

export default Offerzy;
