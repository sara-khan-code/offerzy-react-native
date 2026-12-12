package io.offerzy.reactnative

import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReadableMap
import com.facebook.react.bridge.UiThreadUtil
import io.offerzy.LogLevel
import io.offerzy.Offerzy
import io.offerzy.OfferzyError
import io.offerzy.OfferzyListener
import io.offerzy.OfferzyReward
import io.offerzy.ShowOptions

/** The Offerzy Android SDK (io.offerzy:offerwall), for JavaScript. */
class OfferzyModule(reactContext: ReactApplicationContext) : NativeOfferzyModuleSpec(reactContext) {
  /** Everything the wall does, to JavaScript as one stream, in order. */
  private val listener = object : OfferzyListener {
    override fun onOpened() = emit("opened")

    override fun onClosed() = emit("closed")

    override fun onReward(reward: OfferzyReward) = emit("reward") {
      putDouble("amount", reward.amount)
      putString("currency", reward.currency)
      reward.offerName?.let { putString("offerName", it) }
    }

    override fun onError(error: OfferzyError) = emit("error") {
      putString("code", error.code.name)
      putString("message", error.message)
      putBoolean("retryable", error.isRetryable)
    }
  }

  init {
    Offerzy.setListener(listener)
  }

  override fun configure(placementKey: String) {
    Offerzy.configure(reactApplicationContext.applicationContext, placementKey)
  }

  override fun setUser(userId: String?) {
    Offerzy.setUser(userId)
  }

  override fun show(options: ReadableMap, promise: Promise) {
    val showOptions = ShowOptions(
      offerId = options.text("offerId"),
      sub1 = options.text("sub1"),
      sub2 = options.text("sub2"),
      sub3 = options.text("sub3"),
      sub4 = options.text("sub4"),
      sub5 = options.text("sub5"),
    )
    UiThreadUtil.runOnUiThread {
      val activity = reactApplicationContext.currentActivity
      if (activity == null) {
        // The SDK can't say this itself: it needs an activity to be asked at all.
        emit("error") {
          putString("code", "NO_ACTIVITY")
          putString("message", "No activity is on screen to show the wall from.")
          putBoolean("retryable", true)
        }
        promise.resolve(false)
      } else {
        promise.resolve(Offerzy.show(activity, showOptions))
      }
    }
  }

  override fun close() {
    Offerzy.close()
  }

  override fun isShowing(): Boolean = Offerzy.isShowing

  override fun setLogLevel(level: String) {
    Offerzy.setLogLevel(
      when (level) {
        "none" -> LogLevel.NONE
        "info" -> LogLevel.INFO
        "debug" -> LogLevel.DEBUG
        else -> LogLevel.ERROR
      },
    )
  }

  override fun nativeVersion(): String = Offerzy.VERSION

  override fun invalidate() {
    // The app is reloading or closing. Only this module's own listener goes: after a reload the new
    // module may have set its listener already, and it must keep it.
    Offerzy.removeListener(listener)
    super.invalidate()
  }

  private fun emit(type: String, fill: com.facebook.react.bridge.WritableMap.() -> Unit = {}) {
    val event = Arguments.createMap().apply {
      putString("type", type)
      fill()
    }
    try {
      emitOnEvent(event)
    } catch (e: RuntimeException) {
      // Events need the new architecture: on the old bridge there's nothing to deliver them to.
      android.util.Log.w("Offerzy", "An event couldn't reach JavaScript: ${e.message}")
    }
  }

  private fun ReadableMap.text(key: String): String? = if (hasKey(key) && !isNull(key)) getString(key)?.takeIf { it.isNotEmpty() } else null

  companion object {
    const val NAME = NativeOfferzyModuleSpec.NAME
  }
}
