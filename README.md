# @offerzy/react-native

The Offerzy offerwall for React Native apps. It opens your placement's hosted
offerwall full screen with Offerzy's own [Android](https://documentation.offerzy.io/sdk/android)
and [iOS](https://documentation.offerzy.io/sdk/ios) SDKs underneath. Your
placement key and your server's postbacks work exactly as they do on the web.

- React Native 0.80 or newer (tested on 0.88), new architecture (the only one since 0.82). On the
  old architecture the app still starts, but `show()` resolves `false` with an `INTERNAL` error
- Android 7.0 (API 24) and iOS 15.1 or newer, as React Native itself
- Expo: works in a [development build](https://docs.expo.dev/develop/development-builds/introduction/), not in Expo Go

Full guide: **https://documentation.offerzy.io/sdk/react-native**

## Install

```sh
npm install @offerzy/react-native
cd ios && pod install
```

Rebuild and relaunch the native app after installation. On iOS install Pods first.
With Expo use a development build. If the native module is missing, check
the build and that React Native’s new architecture is enabled.

Android projects using project repositories get the Offerzy repository automatically.
If you manage repositories in settings, including `PREFER_SETTINGS` and
`FAIL_ON_PROJECT_REPOS`, add this inside the existing
`dependencyResolutionManagement.repositories` block in `android/settings.gradle`.

```groovy
maven {
    url = uri("https://cdn.offerzy.io/maven")
    content { includeGroup("io.offerzy") }
}
```

## Use

Create an Offerwall placement: one works on Android, iOS and the web. Copy its
**Integrations → Public key** and keep private and API keys on your server. The placement must be **Live** to
load offers. If you get `INVALID_KEY`, check its status first. During review,
test delivery to a test account under **Postback → Send a test postback**.

One call opens the wall for the signed-in user:

```tsx
import { useEffect } from 'react';
import { Button } from 'react-native';
import { Offerzy } from '@offerzy/react-native';

// Render on the signed-in screen. Pass your server's user ID.
export function RewardsButton({ userId }: { userId: string }) {
  useEffect(() => {
    const errors = Offerzy.addListener('error', (error) => {
      console.warn(error.code, error.message);
    });
    return () => errors.remove();
  }, []);

  return (
    <Button
      title="Earn rewards"
      onPress={() => Offerzy.open({ placementKey: 'YOUR_PUBLIC_KEY', userId })}
    />
  );
}
```

Call `Offerzy.setUser(null)` when the user signs out: it closes a wall that's
still open. `configure`, `setUser` and `show` are there too, for setting the key
and the user at different times.

To handle rewards and close events, expand the listener setup above.

```ts
useEffect(() => {
  const subscriptions = [
    Offerzy.addListener('closed', refreshBalance),
    Offerzy.addListener('reward', (reward) => toast(`+${reward.amount} ${reward.currency}`)),
    Offerzy.addListener('error', (error) => console.warn(error.code, error.message)),
  ];
  // Remove them all, or each visit to the screen adds more.
  return () => subscriptions.forEach((subscription) => subscription.remove());
}, []);
```

**Credit users from your postback, never from `reward`.** It's a notice for
the screen: it can arrive before your server gets the postback, and only while
the wall is open.

| Call | What it does |
|---|---|
| `open({ placementKey, userId, ...options })` | Opens the wall for that user in one call: `configure`, `setUser`, then `show`. Resolves like `show`. |
| `configure({ placementKey })` | Sets your placement. Never uses the network. |
| `setUser(userId \| null)` | Your id for the user, up to 100 characters; `null` signs out and closes the wall. |
| `show(options?)` | Opens the wall. Resolves `false` when nothing opened; an `error` event says why. Options: `offerId`, `sub1` to `sub5`. |
| `close()` | Closes the wall. |
| `isShowing()` | Whether the wall is open. |
| `setLogLevel(level)` | `'none'`, `'error'`, `'info'` or `'debug'`, to Logcat or the Xcode console under "Offerzy". |
| `addListener(event, listener)` | `'opened'`, `'closed'`, `'reward'` or `'error'`; returns `{ remove() }`. |
| `version`, `nativeVersion` | This package's version, and the native SDK's underneath. |

Error codes: `NOT_CONFIGURED`, `USER_NOT_SET`, `INVALID_USER_ID`,
`INVALID_KEY`, `OFFLINE`, `LOAD_FAILED`, `ALREADY_SHOWING`, `INTERNAL`; on
Android also `NO_ACTIVITY` and `WEBVIEW_UNAVAILABLE`, on iOS
`NO_VIEW_CONTROLLER`. Each error says whether it's `retryable`.

On Android, JavaScript timers are paused while the wall's screen is on top
(React Native pauses them whenever its activity is), so close the wall from an
event, not from a `setTimeout`.

## What's inside

| Platform | Native SDK |
|---|---|
| Android | `io.offerzy:offerwall:0.2.0`, from `https://cdn.offerzy.io/maven` |
| iOS | Offerzy iOS SDK 0.2.1 ([github.com/sara-khan-code/offerzy-ios](https://github.com/sara-khan-code/offerzy-ios)), its sources compiled into this pod, with its privacy manifest |

Don't add the native iOS SDK to the same app as well: this package already
contains it.

## Working on this package

```sh
yarn                     # install
yarn typecheck && yarn lint && yarn test
yarn example ios         # or: yarn example android
scripts/vendor-ios-sdk.sh 0.2.1   # take a newer iOS SDK
```

The example app runs a self-test when a helper on this computer (port 8765)
hands it a test placement; see `example/src/App.tsx`.

## Licence

MIT, © Zyrova Labs (SMC-Private) Limited: see [LICENSE](LICENSE). The licence
covers the code only, not the Offerzy name or logo.
