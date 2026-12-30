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
            setOnClickPendingIntent(R.id.root, open)
        }
        manager.updateAppWidget(ids, views)
    }
}
