/** What a user earned, in your placement's currency. */
export type OfferzyReward = {
  amount: number;
  /** The currency's name, as your placement has it: "Coins". */
  currency: string;
  offerName: string | null;
};

/**
 * Why the wall couldn't open or load. NO_ACTIVITY and WEBVIEW_UNAVAILABLE come only from Android,
 * NO_VIEW_CONTROLLER only from iOS.
 */
export type OfferzyErrorCode =
  | 'NOT_CONFIGURED'
  | 'USER_NOT_SET'
  | 'INVALID_USER_ID'
  | 'INVALID_KEY'
  | 'OFFLINE'
  | 'LOAD_FAILED'
  | 'NO_ACTIVITY'
  | 'WEBVIEW_UNAVAILABLE'
  | 'NO_VIEW_CONTROLLER'
  | 'ALREADY_SHOWING'
  | 'INTERNAL';

export type OfferzyError = {
  code: OfferzyErrorCode;
  /** For you, not for your users. */
  message: string;
  /** Whether trying again later may work. */
  retryable: boolean;
};

export type OfferzyListeners = {
  opened: () => void;
  closed: () => void;
  reward: (reward: OfferzyReward) => void;
  error: (error: OfferzyError) => void;
};

export type OfferzyEventName = keyof OfferzyListeners;

/** What the native module sends: one stream, in order. */
export type WallEvent = {
  type: string;
  amount?: number;
  currency?: string;
  offerName?: string;
  code?: string;
  message?: string;
  retryable?: boolean;
};

type AnyListener = (value?: never) => void;

/** The listeners, by event, and the dispatch of the native stream to them. */
export function createEvents() {
  const listeners: Record<OfferzyEventName, Set<AnyListener>> = {
    opened: new Set(),
    closed: new Set(),
    reward: new Set(),
    error: new Set(),
  };

  /** Calls each listener; one that throws doesn't stop the others, and is reported. */
  function call(event: OfferzyEventName, value?: unknown) {
    for (const listener of [...listeners[event]]) {
      try {
        (listener as (value?: unknown) => void)(value);
      } catch (e) {
        console.error(`[Offerzy] A '${event}' listener threw:`, e);
      }
    }
  }

  return {
    add<K extends OfferzyEventName>(event: K, listener: OfferzyListeners[K]) {
      if (!(event in listeners))
        throw new Error(
          `[Offerzy] There's no '${String(event)}' event: use opened, closed, reward or error.`
        );
      const set = listeners[event];
      set.add(listener as AnyListener);
      return {
        remove() {
          set.delete(listener as AnyListener);
        },
      };
    },

    dispatch(event: WallEvent) {
      switch (event.type) {
        case 'opened':
        case 'closed':
          return call(event.type);
        case 'reward':
          if (
            typeof event.amount !== 'number' ||
            typeof event.currency !== 'string'
          )
            return;
          return call('reward', {
            amount: event.amount,
            currency: event.currency,
            offerName: event.offerName ?? null,
          } satisfies OfferzyReward);
        case 'error':
          return call('error', {
            code: (event.code ?? 'INTERNAL') as OfferzyErrorCode,
            message: event.message ?? '',
            retryable: event.retryable === true,
          } satisfies OfferzyError);
      }
    },
  };
}
