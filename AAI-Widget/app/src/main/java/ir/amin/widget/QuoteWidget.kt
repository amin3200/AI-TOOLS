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
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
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
        render(context, manager, ids)
        // متن تازه از سایت؛ بدون نصب دوباره‌ی برنامه
        val pending = goAsync()
        Thread {
            try {
                if (refresh(context)) render(context, manager, ids)
            } catch (_: Exception) {
                // بدون اینترنت: همان متن قبلی می‌ماند
            } finally {
                pending.finish()
            }
        }.start()
    }

    private fun parse(text: String): JSONArray {
        val book = JSONArray(text)
        require(book.length() > 0)
        for (i in 0 until book.length()) {
            val item = book.getJSONObject(i)
            item.getString("text")
            item.getString("ref")
        }
        return book
    }

    // نسخه‌ی دریافتی، مگر آنکه نباشد، خراب باشد یا از نسخه‌ی داخل APK کوتاه‌تر باشد
    private fun load(context: Context): JSONArray {
        val bundled = parse(context.assets.open("book.json").bufferedReader().use { it.readText() })
        val cached = runCatching { parse(File(context.filesDir, "book.json").readText()) }.getOrNull()
        return if (cached != null && cached.length() >= bundled.length()) cached else bundled
    }

    // اگر فایل سایت تغییر نکرده باشد (ETag) چیزی دانلود نمی‌شود
    private fun refresh(context: Context): Boolean {
        val store = context.getSharedPreferences("book", Context.MODE_PRIVATE)
        val cache = File(context.filesDir, "book.json")
        val connection = URL(BOOK_URL).openConnection() as HttpURLConnection
        try {
            connection.connectTimeout = 4000
            connection.readTimeout = 4000
            if (cache.exists()) {
                store.getString("etag", null)?.let { connection.setRequestProperty("If-None-Match", it) }
            }
            if (connection.responseCode != HttpURLConnection.HTTP_OK) return false
            val text = connection.inputStream.bufferedReader().use { it.readText() }
            parse(text)
            val temp = File(context.filesDir, "book.tmp")
            temp.writeText(text)
            if (!temp.renameTo(cache)) return false
            store.edit().putString("etag", connection.getHeaderField("ETag")).apply()
            return true
        } finally {
            connection.disconnect()
        }
    }

    private fun render(context: Context, manager: AppWidgetManager, ids: IntArray) {
        val now = System.currentTimeMillis()
        val local = now + TimeZone.getDefault().getOffset(now)
        val book = load(context)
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

    private companion object {
        const val BOOK_URL = "https://amin3200.github.io/AI-TOOLS/book.json"
    }
}
