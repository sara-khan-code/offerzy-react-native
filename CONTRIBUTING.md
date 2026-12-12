# Contributing

Issues and pull requests are welcome. For a problem with your Offerzy account,
placement or payouts, write to [Offerzy support](https://offerzy.io/support)
instead.

## Set up

```sh
yarn                  # installs the package and the example app
yarn typecheck && yarn lint && yarn test
```

## Run the example app

```sh
yarn example start    # Metro
yarn example ios      # or: yarn example android
```

Set your placement's public key in `example/src/App.tsx` (`PLACEMENT_KEY`).

## Native SDKs

- Android: the version is in `android/build.gradle` (`io.offerzy:offerwall`).
- iOS: `scripts/vendor-ios-sdk.sh <tag>` copies the iOS SDK's sources from
  github.com/sara-khan-code/offerzy-ios into `ios/OfferzySDK`; don't edit them
  here.
