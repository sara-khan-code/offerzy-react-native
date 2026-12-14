import type { NativeWallEvent, Spec } from './NativeOfferzyModule';
import { createEvents, type OfferzyListeners } from './events';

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

/** This package's version. */
export const VERSION = '0.2.0';

const MISSING_MODULE =
  "Offerzy's native module is missing. Rebuild and relaunch the app after installing the package. On iOS run pod install first. For Expo use a development build. Check that React Native's new architecture is enabled.";

/**
 * The native module, if it's the TurboModule this package needs. On React Native 0.80 and 0.81 with the
 * new architecture off, Android registers it on the old bridge instead: `TurboModuleRegistry.get` then
 * hands back that copy, which has the methods but no `onEvent` (codegen events exist only on
 * TurboModules). Treated as missing, so the app starts and `show` says why.
 */
export function usableNative(native: Spec | null | undefined): Spec | null {
  return native &&
    typeof (native as { onEvent?: unknown }).onEvent === 'function'
    ? native
    : null;
}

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

/** Keep the app usable when the native module is missing from this build. */
export function createOfferzy(native: Spec | null) {
  const events = createEvents();
  // From the start, so nothing the wall says is missed. Listeners come and go on the JS side.
  native?.onEvent((event: NativeWallEvent) => events.dispatch(event));

  let warned = false;
  const missing = () => {
    if (!warned) console.error(`[Offerzy] ${MISSING_MODULE}`);
    warned = true;
  };

  const show = (options: ShowOptions): Promise<boolean> => {
    if (native) return native.show(clean(options));
    missing();
    events.dispatch({
      type: 'error',
      code: 'INTERNAL',
      message: MISSING_MODULE,
      retryable: false,
    });
    return Promise.resolve(false);
  };

  return {
    /** This package's version. */
    version: VERSION,

    /** The native SDK's version underneath; empty when the native module is missing. */
    get nativeVersion(): string {
      return native ? native.nativeVersion() : '';
    },

    /**
     * Opens the wall for `userId`, full screen, in one call: `configure`, `setUser`, then `show`. The same
     * key works on Android, iOS and the web. Resolves `false` when nothing opened; an `error` event says why.
     */
    open({
      placementKey,
      userId,
      ...options
    }: {
      placementKey: string;
      userId: string;
    } & ShowOptions): Promise<boolean> {
      if (native) {
        native.configure(placementKey);
        native.setUser(userId);
      }
      return show(options);
    },

    /** Sets the placement. Quick, never uses the network, and fine to call again. */
    configure({ placementKey }: { placementKey: string }) {
      if (native) native.configure(placementKey);
      else missing();
    },

    /** Your own id for the user: it comes back in postbacks. `null` when they sign out, which closes the wall. */
    setUser(userId: string | null) {
      if (native) native.setUser(userId);
      else missing();
    },

    /** Opens the wall, full screen. Resolves `false` when nothing opened; an `error` event says why. */
    show(options: ShowOptions = {}): Promise<boolean> {
      return show(options);
    },

    /** Closes the wall if it's open. */
    close() {
      native?.close();
    },

    /** Whether the wall is open. */
    isShowing(): boolean {
      return native ? native.isShowing() : false;
    },

    /** How much the native SDK logs (Logcat or the Xcode console, under "Offerzy"). `error` at first. */
    setLogLevel(level: OfferzyLogLevel) {
      native?.setLogLevel(level);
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
}
