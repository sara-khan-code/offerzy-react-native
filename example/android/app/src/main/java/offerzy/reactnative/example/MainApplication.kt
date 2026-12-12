package offerzy.reactnative.example

import android.app.Application
import com.facebook.react.PackageList
import com.facebook.react.ReactApplication
import com.facebook.react.ReactHost
import com.facebook.react.ReactNativeApplicationEntryPoint.loadReactNative
import com.facebook.react.defaults.DefaultReactHost.getDefaultReactHost

class MainApplication : Application(), ReactApplication {

  override val reactHost: ReactHost by lazy {
    getDefaultReactHost(
      context = applicationContext,
      packageList =
        PackageList(this).packages.apply {
          // Packages that cannot be autolinked yet can be added manually here, for example:
          // add(MyReactNativePackage())
        },
    )
  }

  override fun onCreate() {
    super.onCreate()
    if (BuildConfig.DEBUG && BuildConfig.OFFERZY_WALL.isNotEmpty()) useTestWall(BuildConfig.OFFERZY_WALL)
    loadReactNative(this)
  }

  /** Points the Offerzy SDK at a wall on this computer while working on the package. Debug builds only. */
  private fun useTestWall(origin: String) {
    val wall = Class.forName("io.offerzy.internal.WallUrl")
    wall.getMethod("setOrigin", String::class.java).invoke(wall.getField("INSTANCE").get(null), origin)
  }
}
