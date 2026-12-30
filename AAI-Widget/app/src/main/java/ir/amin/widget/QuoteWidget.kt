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
import java.util.TimeZone

class QuoteWidget : AppWidgetProvider() {
    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        if (intent.action == Intent.ACTION_TIME_CHANGED || intent.action == Intent.ACTION_TIMEZONE_CHANGED) {
            val manager = AppWidgetManager.getInstance(context)
            onUpdate(context, manager, manager.getAppWidgetIds(ComponentName(context, QuoteWidget::class.java)))
        }
    }

    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
        val now = System.currentTimeMillis()
        val local = now + TimeZone.getDefault().getOffset(now)
        val book = JSONArray(context.assets.open("book.json").bufferedReader().use { it.readText() })
        // هر ۳۰ دقیقه بند بعدی
        val day = local / 86_400_000L
        val slot = (local % 86_400_000L) / 1_800_000L
        val passage = book.getJSONObject(((day + slot) % book.length()).toInt())
        val date = SimpleDateFormat("EEEE d MMMM y", ULocale("fa_IR@calendar=persian")).format(Date(now))

        val open = PendingIntent.getActivity(
            context, 0,
            Intent(Intent.ACTION_VIEW, Uri.parse("https://amin3200.github.io/AI-TOOLS/#clock")),
            PendingIntent.FLAG_IMMUTABLE,
        )
        val views = RemoteViews(context.packageName, R.layout.widget).apply {
            setTextViewText(R.id.date, date)
            setTextViewText(R.id.quote, passage.getString("text"))
            setTextViewText(R.id.ref, "مارکوس اورلیوس، " + passage.getString("ref"))
            setOnClickPendingIntent(R.id.root, open)
        }
        manager.updateAppWidget(ids, views)
    }
}
