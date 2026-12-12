#import "OfferzyModule.h"

// The Swift SDK, compiled into this pod: its Objective-C interface.
#if __has_include(<OfferzyReactNative/OfferzyReactNative-Swift.h>)
#import <OfferzyReactNative/OfferzyReactNative-Swift.h>
#else
#import "OfferzyReactNative-Swift.h"
#endif

@interface OfferzyModule () <OfferzyDelegate>
@end

@implementation OfferzyModule

- (instancetype)init
{
  if (self = [super init]) {
    // The SDK holds its delegate weakly; React Native keeps this module for as long as the app runs.
    Offerzy.delegate = self;
  }
  return self;
}

+ (NSString *)moduleName
{
  return @"OfferzyModule";
}

+ (BOOL)requiresMainQueueSetup
{
  return NO;
}

- (void)configure:(NSString *)placementKey
{
  [Offerzy configureWithPlacementKey:placementKey];
}

- (void)setUser:(NSString *_Nullable)userId
{
  [Offerzy setUser:userId];
}

- (void)show:(JS::NativeOfferzyModule::NativeShowOptions &)options
     resolve:(RCTPromiseResolveBlock)resolve
      reject:(RCTPromiseRejectBlock)reject
{
  // Copied out now: the options don't outlive this call.
  OfferzyShowOptions *showOptions = [[OfferzyShowOptions alloc] initWithOfferId:options.offerId()
                                                                           sub1:options.sub1()
                                                                           sub2:options.sub2()
                                                                           sub3:options.sub3()
                                                                           sub4:options.sub4()
                                                                           sub5:options.sub5()];
  dispatch_async(dispatch_get_main_queue(), ^{
    resolve(@([Offerzy showFrom:nil options:showOptions]));
  });
}

- (void)close
{
  [Offerzy close];
}

- (NSNumber *)isShowing
{
  return @(Offerzy.isShowing);
}

- (void)setLogLevel:(NSString *)level
{
  OfferzyLogLevel value = OfferzyLogLevelError;
  if ([level isEqualToString:@"none"]) value = OfferzyLogLevelNone;
  if ([level isEqualToString:@"info"]) value = OfferzyLogLevelInfo;
  if ([level isEqualToString:@"debug"]) value = OfferzyLogLevelDebug;
  [Offerzy setLogLevel:value];
}

- (NSString *)nativeVersion
{
  return Offerzy.sdkVersion;
}

#pragma mark - What the wall does, to JavaScript as one stream, in order

- (void)offerzyDidOpen
{
  [self emitOnEvent:@{@"type" : @"opened"}];
}

- (void)offerzyDidClose
{
  [self emitOnEvent:@{@"type" : @"closed"}];
}

- (void)offerzyDidReward:(OfferzyReward *)reward
{
  NSMutableDictionary *event = [@{@"type" : @"reward", @"amount" : @(reward.amount), @"currency" : reward.currency} mutableCopy];
  if (reward.offerName) event[@"offerName"] = reward.offerName;
  [self emitOnEvent:event];
}

- (void)offerzyDidFail:(OfferzyError *)error
{
  [self emitOnEvent:@{@"type" : @"error", @"code" : error.codeName, @"message" : error.message, @"retryable" : @(error.isRetryable)}];
}

- (std::shared_ptr<facebook::react::TurboModule>)getTurboModule:(const facebook::react::ObjCTurboModule::InitParams &)params
{
  return std::make_shared<facebook::react::NativeOfferzyModuleSpecJSI>(params);
}

@end
