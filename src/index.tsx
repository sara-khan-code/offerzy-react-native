import Native from './NativeOfferzyModule';
import { createOfferzy, usableNative } from './offerzy';

export type {
  OfferzyError,
  OfferzyErrorCode,
  OfferzyEventName,
  OfferzyListeners,
  OfferzyReward,
} from './events';
export type { OfferzyLogLevel, ShowOptions } from './offerzy';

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
export const Offerzy = createOfferzy(usableNative(Native));

export default Offerzy;
