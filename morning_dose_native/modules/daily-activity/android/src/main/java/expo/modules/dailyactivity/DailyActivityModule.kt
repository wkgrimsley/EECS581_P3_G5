/*
Native Android side of the Daily Activity card: yesterday's screen time and step count.

Screen time comes from UsageStatsManager (needs "Usage access", granted in Settings).
Steps come from Health Connect (needs the READ_STEPS permission, granted with Health Connect's popup).
The JavaScript side is modules/daily-activity/index.ts.
*/
package expo.modules.dailyactivity

import android.app.AppOpsManager
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Process
import android.provider.Settings
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.PermissionController
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.StepsRecord
import androidx.health.connect.client.request.AggregateRequest
import androidx.health.connect.client.time.TimeRangeFilter
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.time.Instant

private const val STEPS_PERMISSION_REQUEST = 58101
private const val HEALTH_CONNECT_PACKAGE = "com.google.android.apps.healthdata"

class DailyActivityModule : Module() {
  private val stepsPermission = HealthPermission.getReadPermission(StepsRecord::class)
  private val permissionContract = PermissionController.createRequestPermissionResultContract()
  private var pendingPermissionPromise: Promise? = null

  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("DailyActivity")

    // ---- Screen time ----

    Function("hasUsageAccess") { hasUsageAccess() }

    Function("openUsageAccessSettings") {
      val intent = Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      context.startActivity(intent)
    }

    // total time any app (other than the home screen) was on screen between start and end
    AsyncFunction("getScreenTimeMs") { startMs: Double, endMs: Double ->
      screenTimeMs(startMs.toLong(), endMs.toLong()).toDouble()
    }

    // ---- Steps (Health Connect) ----

    // "available", "needs_update" (Health Connect has to be installed/updated) or "unavailable"
    Function("healthConnectStatus") {
      when (HealthConnectClient.getSdkStatus(context, HEALTH_CONNECT_PACKAGE)) {
        HealthConnectClient.SDK_AVAILABLE -> "available"
        HealthConnectClient.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED -> "needs_update"
        else -> "unavailable"
      }
    }

    // opens the Play Store page for Health Connect (only needed on Android 13 and lower)
    Function("openHealthConnectInstall") {
      val uri = Uri.parse("market://details?id=$HEALTH_CONNECT_PACKAGE&url=healthconnect%3A%2F%2Fonboarding")
      val intent = Intent(Intent.ACTION_VIEW, uri)
        .setPackage("com.android.vending")
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      context.startActivity(intent)
    }

    AsyncFunction("hasStepsPermission") Coroutine { ->
      healthClient().permissionController.getGrantedPermissions().contains(stepsPermission)
    }

    // shows Health Connect's permission popup, resolves true if the user allowed step access
    AsyncFunction("requestStepsPermission") { promise: Promise ->
      val activity = appContext.currentActivity ?: throw Exceptions.MissingActivity()
      pendingPermissionPromise?.resolve(false)
      pendingPermissionPromise = promise
      val intent = permissionContract.createIntent(activity, setOf(stepsPermission))
      activity.startActivityForResult(intent, STEPS_PERMISSION_REQUEST)
    }

    OnActivityResult { _, payload ->
      if (payload.requestCode != STEPS_PERMISSION_REQUEST) return@OnActivityResult
      val granted = permissionContract.parseResult(payload.resultCode, payload.data)
      pendingPermissionPromise?.resolve(granted.contains(stepsPermission))
      pendingPermissionPromise = null
    }

    // total steps between start and end. Health Connect removes duplicates when
    // more than one app (phone + watch) recorded the same steps.
    AsyncFunction("getSteps") Coroutine { startMs: Double, endMs: Double ->
      val result = healthClient().aggregate(
        AggregateRequest(
          metrics = setOf(StepsRecord.COUNT_TOTAL),
          timeRangeFilter = TimeRangeFilter.between(
            Instant.ofEpochMilli(startMs.toLong()),
            Instant.ofEpochMilli(endMs.toLong()),
          ),
        ),
      )
      (result[StepsRecord.COUNT_TOTAL] ?: 0L).toDouble()
    }
  }

  private fun healthClient() = HealthConnectClient.getOrCreate(context, HEALTH_CONNECT_PACKAGE)

  private fun hasUsageAccess(): Boolean {
    val appOps = context.getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager
    val mode = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      appOps.unsafeCheckOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), context.packageName)
    } else {
      @Suppress("DEPRECATION")
      appOps.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), context.packageName)
    }
    return mode == AppOpsManager.MODE_ALLOWED
  }

  /*
  Walks through the "app came to the front" / "app went away" events and adds up the
  time something was on screen. Only one app is counted at a time so nothing is counted twice.
  We start reading a few hours before the window so an app that was already open at
  midnight still gets counted, then cut every stretch down to [startMs, endMs].
  */
  private fun screenTimeMs(startMs: Long, endMs: Long): Long {
    if (!hasUsageAccess()) throw UsageAccessException()
    val usage = context.getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager
    val launcher = homeScreenPackage()
    val events = usage.queryEvents(startMs - 3 * 60 * 60 * 1000, endMs)
    val event = UsageEvents.Event()

    var total = 0L
    var currentApp: String? = null
    var currentStart = 0L

    fun closeCurrent(at: Long) {
      if (currentApp != null) {
        total += maxOf(0L, minOf(at, endMs) - maxOf(currentStart, startMs))
        currentApp = null
      }
    }

    while (events.hasNextEvent()) {
      events.getNextEvent(event)
      val t = event.timeStamp
      when (event.eventType) {
        UsageEvents.Event.ACTIVITY_RESUMED -> {
          closeCurrent(t)
          if (event.packageName != launcher) {
            currentApp = event.packageName
            currentStart = t
          }
        }
        UsageEvents.Event.ACTIVITY_PAUSED, UsageEvents.Event.ACTIVITY_STOPPED -> {
          if (event.packageName == currentApp) closeCurrent(t)
        }
        UsageEvents.Event.SCREEN_NON_INTERACTIVE,
        UsageEvents.Event.KEYGUARD_SHOWN,
        UsageEvents.Event.DEVICE_SHUTDOWN -> closeCurrent(t)
      }
    }
    closeCurrent(minOf(System.currentTimeMillis(), endMs))
    return total
  }

  private fun homeScreenPackage(): String? {
    val home = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME)
    return context.packageManager.resolveActivity(home, PackageManager.MATCH_DEFAULT_ONLY)?.activityInfo?.packageName
  }
}

class UsageAccessException :
  expo.modules.kotlin.exception.CodedException("NO_USAGE_ACCESS", "Usage access hasn't been turned on", null)
