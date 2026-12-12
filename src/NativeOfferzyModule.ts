import {
  TurboModuleRegistry,
  type CodegenTypes,
  type TurboModule,
} from 'react-native';

/** What `show` passes to the native SDK. */
export type NativeShowOptions = {
  offerId?: string;
  sub1?: string;
  sub2?: string;
  sub3?: string;
  sub4?: string;
  sub5?: string;
};

/**
 * One thing the wall did, in order: `opened`, `closed`, `reward` (with amount, currency and
 * offerName) or `error` (with code, message and retryable).
 */
export type NativeWallEvent = {
  type: string;
  amount?: number;
  currency?: string;
  offerName?: string;
  code?: string;
  message?: string;
  retryable?: boolean;
};

export interface Spec extends TurboModule {
  configure(placementKey: string): void;
  setUser(userId: string | null): void;
  show(options: NativeShowOptions): Promise<boolean>;
  close(): void;
  isShowing(): boolean;
  setLogLevel(level: string): void;
  /** The native SDK's version: Android's or iOS's. */
  nativeVersion(): string;

  readonly onEvent: CodegenTypes.EventEmitter<NativeWallEvent>;
}

// `get`, not `getEnforcing`: an app on the old architecture has no TurboModules, and must still start.
export default TurboModuleRegistry.get<Spec>('OfferzyModule');
