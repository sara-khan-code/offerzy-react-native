#!/usr/bin/env bash
# Copies the Offerzy iOS SDK's sources (github.com/sara-khan-code/offerzy-ios) at a tag into
# ios/OfferzySDK, where the pod compiles them: React Native installs iOS code with CocoaPods,
# and the SDK itself is a Swift package.
#
#   scripts/vendor-ios-sdk.sh 0.1.0
set -euo pipefail
TAG=${1:?usage: scripts/vendor-ios-sdk.sh <tag>}
ROOT=$(cd "$(dirname "$0")/.." && pwd)
WORK=$(mktemp -d)
trap 'rm -rf "$WORK"' EXIT
git -c advice.detachedHead=false clone -q --depth 1 --branch "$TAG" https://github.com/sara-khan-code/offerzy-ios "$WORK/sdk"
rm -rf "$ROOT/ios/OfferzySDK"
mkdir -p "$ROOT/ios/OfferzySDK"
cp -R "$WORK/sdk/Sources/Offerzy/." "$ROOT/ios/OfferzySDK/"
cp "$WORK/sdk/LICENSE" "$ROOT/ios/OfferzySDK/LICENSE"
echo "$TAG" > "$ROOT/ios/OfferzySDK/VERSION"
echo "ios/OfferzySDK now holds offerzy-ios $TAG ($(git -C "$WORK/sdk" rev-parse --short HEAD))"
