package expo.modules.vuaudio

import android.annotation.SuppressLint
import android.content.Context
import android.media.AudioDeviceInfo
import android.media.AudioFormat
import android.media.AudioManager
import android.media.AudioPlaybackCaptureConfiguration
import android.media.AudioAttributes
import android.media.AudioRecord
import android.media.MediaRecorder
import android.media.audiofx.Visualizer
import android.media.projection.MediaProjection
import android.os.Build
import android.os.SystemClock
import android.util.Log
import androidx.annotation.RequiresApi
import kotlin.math.log10
import kotlin.math.pow

private const val TAG = "VuAudio"
private const val RATE = 48_000
private const val WINDOW = 2048      // same RMS window as the web version
private const val BLOCK = 256

/** Something that reports the current signal power (mean square, full scale = 1) of each channel. */
internal interface Source {
  val left: Double
  val right: Double
  fun close()
}

/** Reads PCM from an AudioRecord and keeps a sliding RMS window per channel. */
internal class RecordSource(private val record: AudioRecord) : Source {
  @Volatile override var left = 0.0
    private set
  @Volatile override var right = 0.0
    private set
  /** Last time a non-zero sample arrived. Apps that forbid capture are delivered as pure silence. */
  @Volatile var lastSignal = 0L
    private set

  @Volatile private var running = true
  private val channels = record.channelCount

  private val worker = Thread({
    val block = ShortArray(BLOCK * channels)
    val ring = Array(2) { DoubleArray(WINDOW / BLOCK) }
    var slot = 0
    try {
      record.startRecording()
      while (running) {
        val n = record.read(block, 0, block.size)
        if (n <= 0) { if (n < 0) break else continue }
        val frames = n / channels
        var l = 0.0
        var r = 0.0
        for (i in 0 until frames) {
          val a = block[i * channels] / 32768.0
          val b = block[i * channels + channels - 1] / 32768.0
          l += a * a
          r += b * b
        }
        ring[0][slot] = l / frames
        ring[1][slot] = r / frames
        slot = (slot + 1) % ring[0].size
        left = ring[0].average()
        right = ring[1].average()
        if (l > 0.0 || r > 0.0) lastSignal = SystemClock.elapsedRealtime()
      }
    } catch (e: Exception) {
      Log.w(TAG, "Recording stopped", e)
    } finally {
      left = 0.0
      right = 0.0
      runCatching { record.stop() }
      record.release()
    }
  }, "vu-record").apply { priority = Thread.MAX_PRIORITY; start() }

  override fun close() {
    running = false
    runCatching { record.stop() }      // unblocks read()
    if (Thread.currentThread() !== worker) worker.join(500)
  }

  companion object {
    private fun format(mask: Int) =
      AudioFormat.Builder().setEncoding(AudioFormat.ENCODING_PCM_16BIT).setSampleRate(RATE).setChannelMask(mask).build()

    private fun bytes(mask: Int) =
      maxOf(AudioRecord.getMinBufferSize(RATE, mask, AudioFormat.ENCODING_PCM_16BIT), WINDOW * 4)

    @SuppressLint("MissingPermission")
    fun microphone(context: Context): RecordSource {
      val audio = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
      val raw = audio.getProperty(AudioManager.PROPERTY_SUPPORT_AUDIO_SOURCE_UNPROCESSED) == "true"
      // Both avoid the automatic gain that would flatten the needles.
      val input = if (raw) MediaRecorder.AudioSource.UNPROCESSED else MediaRecorder.AudioSource.VOICE_RECOGNITION
      for (mask in intArrayOf(AudioFormat.CHANNEL_IN_STEREO, AudioFormat.CHANNEL_IN_MONO)) {
        val record = runCatching {
          AudioRecord.Builder().setAudioSource(input).setAudioFormat(format(mask)).setBufferSizeInBytes(bytes(mask)).build()
        }.getOrNull() ?: continue
        if (record.state == AudioRecord.STATE_INITIALIZED) return RecordSource(record)
        record.release()
      }
      throw IllegalStateException("The microphone could not be opened.")
    }

    @RequiresApi(Build.VERSION_CODES.Q)
    @SuppressLint("MissingPermission")
    fun playback(projection: MediaProjection): RecordSource {
      val capture = AudioPlaybackCaptureConfiguration.Builder(projection)
        .addMatchingUsage(AudioAttributes.USAGE_MEDIA)
        .addMatchingUsage(AudioAttributes.USAGE_GAME)
        .addMatchingUsage(AudioAttributes.USAGE_UNKNOWN)
        .build()
      val mask = AudioFormat.CHANNEL_IN_STEREO
      val record = AudioRecord.Builder().setAudioPlaybackCaptureConfig(capture)
        .setAudioFormat(format(mask)).setBufferSizeInBytes(bytes(mask)).build()
      check(record.state == AudioRecord.STATE_INITIALIZED) { "Playback capture could not be opened." }
      return RecordSource(record)
    }
  }
}

/**
 * How much the media volume attenuates the output, in dB (0 or negative).
 * The output meter reads the mix after the volume, so this is added back to keep the needles independent of it.
 */
private class VolumeGain(context: Context) {
  private val audio = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
  private val media = AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).build()
  private var checked = 0L
  private var value = 0.0

  fun db(): Double {
    val now = SystemClock.elapsedRealtime()
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.P || now - checked < 200) return value
    checked = now
    val device = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      audio.getAudioDevicesForAttributes(media).firstOrNull()?.type
    } else null
    value = when (device) {
      // Bluetooth devices usually apply the volume themselves, after this point.
      AudioDeviceInfo.TYPE_BLUETOOTH_A2DP, AudioDeviceInfo.TYPE_BLE_HEADSET, AudioDeviceInfo.TYPE_BLE_SPEAKER -> 0.0
      else -> runCatching {
        val step = audio.getStreamVolume(AudioManager.STREAM_MUSIC)
        audio.getStreamVolumeDb(AudioManager.STREAM_MUSIC, step, device ?: AudioDeviceInfo.TYPE_BUILTIN_SPEAKER).toDouble().coerceIn(-60.0, 0.0)
      }.getOrDefault(0.0)
    }
    return value
  }
}

/** Level of the global output mix. Mono, but independent of each app's capture policy. */
internal class OutputSource(context: Context) : Source {
  private val volume = VolumeGain(context)
  @Volatile override var left = 0.0
    private set
  override val right get() = left
  @Volatile private var running = true

  private val visualizer = Visualizer(0).apply {
    enabled = false
    captureSize = Visualizer.getCaptureSizeRange()[1].coerceAtMost(1024)
    scalingMode = Visualizer.SCALING_MODE_AS_PLAYED
    measurementMode = Visualizer.MEASUREMENT_MODE_PEAK_RMS
    enabled = true
  }

  private val worker = Thread({
    val measured = Visualizer.MeasurementPeakRms()
    val wave = ByteArray(visualizer.captureSize)
    try {
      while (running) {
        val ok = visualizer.getMeasurementPeakRms(measured) == Visualizer.SUCCESS
        val measuredPower = if (ok && measured.mRms > -9000) {
          10.0.pow(measured.mRms / 1000.0)      // millibels to power
        } else if (visualizer.getWaveForm(wave) == Visualizer.SUCCESS) {
          // Some devices do not implement the RMS measurement: derive it from the 8-bit waveform.
          val p = wave.sumOf { val v = ((it.toInt() and 0xFF) - 128) / 128.0; v * v } / wave.size
          if (p < 1e-4) 0.0 else p
        } else 0.0
        left = (measuredPower * 10.0.pow(-volume.db() / 10)).coerceAtMost(1.0)
        Thread.sleep(16)
      }
    } catch (_: InterruptedException) {
    } catch (e: Exception) {
      Log.w(TAG, "Output meter stopped", e)
    } finally {
      left = 0.0
      runCatching { visualizer.enabled = false }
      visualizer.release()
    }
  }, "vu-output").apply { start() }

  override fun close() {
    running = false
    worker.interrupt()
    worker.join(500)
  }
}

/** Combines the active sources and publishes the level of each channel, in dBFS, about 60 times per second. */
internal object Meter {
  var onLevels: ((Double, Double) -> Unit)? = null
  var onMode: ((String) -> Unit)? = null

  private var mic: Source? = null
  private var output: Source? = null
  private var playback: RecordSource? = null
  private var ticker: Thread? = null
  @Volatile var mode = ""
    private set

  @Synchronized fun startMic(context: Context) { if (mic == null) mic = RecordSource.microphone(context); tick() }

  /** Returns false when the device does not offer the output meter. */
  @Synchronized fun startOutput(context: Context): Boolean {
    if (output == null) output = runCatching { OutputSource(context) }.onFailure { Log.w(TAG, "No output meter", it) }.getOrNull()
    if (output != null) tick()
    return output != null
  }

  @RequiresApi(Build.VERSION_CODES.Q)
  @Synchronized fun startPlayback(projection: MediaProjection) { playback?.close(); playback = RecordSource.playback(projection); tick() }

  @Synchronized fun stopPlayback() { playback?.close(); playback = null }

  @Synchronized fun stop() {
    ticker?.interrupt(); ticker = null
    listOf(mic, output, playback).forEach { it?.close() }
    mic = null; output = null; playback = null; mode = ""
  }

  private fun db(power: Double) = if (power <= 1e-9) -90.0 else 10 * log10(power)

  private fun tick() {
    if (ticker != null) return
    ticker = Thread({
      try {
        while (!Thread.currentThread().isInterrupted) {
          val capture = playback
          // Prefer the stereo capture while it carries signal. If the playing app forbids it, it is silent: use the output meter.
          val stereo = capture != null && (output == null || SystemClock.elapsedRealtime() - capture.lastSignal < 1500)
          val system: Source? = if (stereo) capture else output
          val now = if (stereo) "stereo" else if (output != null) "output" else "mic"
          if (now != mode) { mode = now; onMode?.invoke(now) }
          val m = mic
          onLevels?.invoke(db((system?.left ?: 0.0) + (m?.left ?: 0.0)), db((system?.right ?: 0.0) + (m?.right ?: 0.0)))
          Thread.sleep(16)
        }
      } catch (_: InterruptedException) {
      }
    }, "vu-ticker").apply { start() }
  }
}
