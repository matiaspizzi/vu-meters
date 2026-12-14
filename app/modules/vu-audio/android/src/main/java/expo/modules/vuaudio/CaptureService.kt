package expo.modules.vuaudio

import android.app.Activity
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.projection.MediaProjection
import android.media.projection.MediaProjectionManager
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.util.Log
import androidx.annotation.RequiresApi
import androidx.core.content.ContextCompat

/** Android only allows playback capture while a foreground service with a visible notification is running. */
@RequiresApi(Build.VERSION_CODES.Q)
class CaptureService : Service() {
  private var projection: MediaProjection? = null

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    try {
      startForeground(1, notification(), ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION)
      @Suppress("DEPRECATION")
      val grant = requireNotNull(intent?.getParcelableExtra<Intent>(EXTRA_GRANT))
      val manager = getSystemService(Context.MEDIA_PROJECTION_SERVICE) as MediaProjectionManager
      val granted = requireNotNull(manager.getMediaProjection(Activity.RESULT_OK, grant))
      granted.registerCallback(object : MediaProjection.Callback() {
        override fun onStop() { stopSelf() }      // the person ended the capture from the system controls
      }, Handler(Looper.getMainLooper()))
      projection = granted
      Meter.startPlayback(granted)
      finished(null)
    } catch (e: Exception) {
      Log.w("VuAudio", "Playback capture unavailable", e)
      finished(e)
      stopSelf()
    }
    return START_NOT_STICKY
  }

  override fun onTaskRemoved(rootIntent: Intent?) { stopSelf() }

  override fun onDestroy() {
    Meter.stopPlayback()
    runCatching { projection?.stop() }
    projection = null
    super.onDestroy()
  }

  private fun notification(): Notification {
    val channel = NotificationChannel(CHANNEL, "Audio measurement", NotificationManager.IMPORTANCE_LOW)
    getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
    val open = packageManager.getLaunchIntentForPackage(packageName)?.let {
      PendingIntent.getActivity(this, 0, it, PendingIntent.FLAG_IMMUTABLE)
    }
    return Notification.Builder(this, CHANNEL)
      .setContentTitle("VU Meters")
      .setContentText("Measuring the audio playing on this device. Nothing is recorded.")
      .setSmallIcon(android.R.drawable.ic_lock_silent_mode_off)
      .setContentIntent(open)
      .setOngoing(true)
      .build()
  }

  companion object {
    private const val CHANNEL = "measurement"
    private const val EXTRA_GRANT = "grant"
    private var callback: ((Exception?) -> Unit)? = null

    private fun finished(error: Exception?) { callback?.invoke(error); callback = null }

    fun start(context: Context, grant: Intent, done: (Exception?) -> Unit) {
      callback = done
      ContextCompat.startForegroundService(context, Intent(context, CaptureService::class.java).putExtra(EXTRA_GRANT, grant))
    }

    fun stop(context: Context) { context.stopService(Intent(context, CaptureService::class.java)) }
  }
}
