package ir.amin.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.icu.text.SimpleDateFormat
import android.icu.util.ULocale
import android.net.Uri
import android.widget.RemoteViews
import org.json.JSONArray
import java.util.Date
import java.util.Locale

class CalendarWidget : AppWidgetProvider() {
    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        if (intent.action == Intent.ACTION_TIME_CHANGED || intent.action == Intent.ACTION_TIMEZONE_CHANGED) {
            val manager = AppWidgetManager.getInstance(context)
            onUpdate(context, manager, manager.getAppWidgetIds(ComponentName(context, CalendarWidget::class.java)))
        }
    }

    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
        val now = Date()
        fun persian(pattern: String) = SimpleDateFormat(pattern, ULocale("fa_IR@calendar=persian")).format(now)
        val today = java.text.SimpleDateFormat("yyyy-MM-dd", Locale.US).format(now)
        val stored = context.getSharedPreferences("calendar", Context.MODE_PRIVATE).getString("items", "[]")
        val saved = JSONArray(stored)
        val upcoming = (0 until saved.length())
            .map { saved.getJSONArray(it) }
            .filter { it.getString(0) >= today }
            .take(3)
            .joinToString("\n") {
                val date = java.text.SimpleDateFormat("yyyy-MM-dd", Locale.US).parse(it.getString(0))!!
                SimpleDateFormat("d MMMM", ULocale("fa_IR@calendar=persian")).format(date) + ": " + it.getString(1)
            }
        val open = PendingIntent.getActivity(
            context, 1,
            Intent(Intent.ACTION_VIEW, Uri.parse("https://amin3200.github.io/AI-TOOLS/#calendar")),
            PendingIntent.FLAG_IMMUTABLE,
        )
        val views = RemoteViews(context.packageName, R.layout.calendar).apply {
            setTextViewText(R.id.weekday, persian("EEEE"))
            setTextViewText(R.id.day, persian("d"))
            setTextViewText(R.id.month, persian("MMMM y"))
            setTextViewText(R.id.gregorian, java.text.SimpleDateFormat("d MMMM y", Locale.US).format(now))
            setTextViewText(R.id.items, upcoming)
            setOnClickPendingIntent(R.id.root, open)
        }
        manager.updateAppWidget(ids, views)
    }
}
