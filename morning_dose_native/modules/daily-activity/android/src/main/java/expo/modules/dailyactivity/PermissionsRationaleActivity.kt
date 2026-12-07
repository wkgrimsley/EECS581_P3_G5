/*
Health Connect requires an app to have a screen that explains why it wants health data.
It opens this when the user taps "Read privacy policy" in the permission popup or in
Health Connect's settings. Without it Health Connect won't show the popup at all.
*/
package expo.modules.dailyactivity

import android.app.Activity
import android.graphics.Color
import android.os.Bundle
import android.widget.TextView

class PermissionsRationaleActivity : Activity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    val padding = (24 * resources.displayMetrics.density).toInt()
    setContentView(
      TextView(this).apply {
        setPadding(padding, padding * 2, padding, padding)
        setBackgroundColor(Color.BLACK)
        setTextColor(Color.WHITE)
        textSize = 16f
        text = "Morning Dose reads your step count from Health Connect to show how many steps you took " +
          "yesterday next to your daily step goal.\n\n" +
          "Your step data stays on your phone. It is not sent to our server or shared with anyone, " +
          "and the app never writes or changes any health data.\n\n" +
          "You can turn this off any time in Health Connect's settings."
      },
    )
  }
}
