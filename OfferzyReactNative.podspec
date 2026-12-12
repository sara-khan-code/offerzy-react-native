require "json"

package = JSON.parse(File.read(File.join(__dir__, "package.json")))

Pod::Spec.new do |s|
  s.name         = "OfferzyReactNative"
  s.version      = package["version"]
  s.summary      = package["description"]
  s.homepage     = package["homepage"]
  s.license      = package["license"]
  s.authors      = package["author"]

  s.platforms    = { :ios => min_ios_version_supported }
  s.source       = { :git => "https://github.com/sara-khan-code/offerzy-react-native.git", :tag => "v#{s.version}" }

  # The module (Objective-C++) and the Offerzy iOS SDK it wraps (Swift, copied in by scripts/vendor-ios-sdk.sh).
  s.source_files = "ios/**/*.{h,m,mm,swift}"
  s.private_header_files = "ios/**/*.h"
  s.swift_version = "5.9"
  s.frameworks = "UIKit", "WebKit", "SafariServices", "Network"
  # The SDK's privacy manifest, for the app's privacy report.
  s.resource_bundles = { "OfferzyPrivacy" => ["ios/OfferzySDK/PrivacyInfo.xcprivacy"] }

  install_modules_dependencies(s)
end
