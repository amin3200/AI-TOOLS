package ir.amin.widget

import android.app.Activity
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.os.Bundle
import android.widget.Toast
import org.json.JSONArray

// Receives notes and reminders sent from the calendar page.
class SyncActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val saved = runCatching {
            val text = intent.data!!.getQueryParameter("d")!!
            require(text.length <= 4000)
            val items = JSONArray(text)
            for (i in 0 until items.length()) {
                items.getJSONArray(i).getString(0)
                items.getJSONArray(i).getString(1)
            }
            getSharedPreferences("calendar", Context.MODE_PRIVATE).edit().putString("items", text).apply()
        }.isSuccess
        if (saved) {
            val manager = AppWidgetManager.getInstance(this)
            val ids = manager.getAppWidgetIds(ComponentName(this, CalendarWidget::class.java))
            CalendarWidget().onUpdate(this, manager, ids)
        }
        Toast.makeText(this, if (saved) "به ویجت فرستاده شد" else "دریافت نشد", Toast.LENGTH_SHORT).show()
        finish()
    }
}
