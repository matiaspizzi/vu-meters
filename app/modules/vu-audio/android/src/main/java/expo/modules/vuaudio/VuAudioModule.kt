package expo.modules.vuaudio

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.media.projection.MediaProjectionConfig
import android.media.projection.MediaProjectionManager
import android.os.Build
import android.view.WindowManager
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

private const val CAPTURE_REQUEST = 7270

/** The RECORD_AUDIO permission must be granted before calling start(). */
class VuAudioModule : Module() {
  private var pending: Promise? = null

  private val context: Context
    get() = requireNotNull(appContext.reactContext) { "The app is not ready." }

  override fun definition() = ModuleDefinition {
    Name("VuAudio")

    Events("onLevels", "onMode", "onStopped")

    OnCreate {
      Meter.onLevels = { l, r -> sendEvent("onLevels", mapOf("l" to l, "r" to r)) }
      Meter.onMode = { sendEvent("onMode", mapOf("mode" to it)) }
    }

    AsyncFunction("start") { kind: String, promise: Promise ->
      try {
        stopAll()
        if (kind != "system") Meter.startMic(context)
        if (kind == "mic") {
          promise.resolve("mic")
        } else {
          Meter.startOutput(context)
          requestCapture(promise)
        }
      } catch (e: Exception) {
        stopAll()
        promise.reject(CodedException("ERR_AUDIO", e.message ?: "The audio input could not be opened.", e))
      }
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("stop") { -> stopAll() }.runOnQueue(Queues.MAIN)

    // Hides the system bars and keeps the screen on.
    AsyncFunction("enterMeterScreen") { ->
      appContext.currentActivity?.window?.let { window ->
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        WindowCompat.setDecorFitsSystemWindows(window, false)
        WindowInsetsControllerCompat(window, window.decorView).apply {
          systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
          hide(WindowInsetsCompat.Type.systemBars())
        }
      }
      Unit
    }.runOnQueue(Queues.MAIN)

    OnActivityResult { _, result ->
      if (result.requestCode == CAPTURE_REQUEST) captureAnswered(result.resultCode, result.data)
    }

    OnDestroy {
      Meter.onLevels = null
      Meter.onMode = null
      stopAll()
    }
  }

  private fun requestCapture(promise: Promise) {
    val activity = appContext.currentActivity
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q || activity == null) return resolveSystem(promise, null)
    pending = promise
    val manager = context.getSystemService(Context.MEDIA_PROJECTION_SERVICE) as MediaProjectionManager
    // On Android 14+ skip the "single app" option: it would only capture the audio of that app.
    val ask = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
      manager.createScreenCaptureIntent(MediaProjectionConfig.createConfigForDefaultDisplay())
    } else {
      manager.createScreenCaptureIntent()
    }
    activity.startActivityForResult(ask, CAPTURE_REQUEST)
  }

  private fun captureAnswered(resultCode: Int, data: Intent?) {
    val promise = pending ?: return
    pending = null
    if (resultCode != Activity.RESULT_OK || data == null || Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
      return resolveSystem(promise, null)      // declined: continue with the output meter
    }
    CaptureService.start(context, data) { error -> if (error == null) promise.resolve("stereo") else resolveSystem(promise, error) }
  }

  /** Without playback capture, the output meter is enough to continue. */
  private fun resolveSystem(promise: Promise, error: Exception?) {
    if (Meter.startOutput(context)) return promise.resolve("output")
    stopAll()
    promise.reject(CodedException("ERR_AUDIO", "This device did not allow its audio to be measured. Use the microphone instead.", error))
  }

  private fun stopAll() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) appContext.reactContext?.let { CaptureService.stop(it) }
    Meter.stop()
  }
}
