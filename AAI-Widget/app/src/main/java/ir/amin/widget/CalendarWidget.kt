package ir.amin.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.icu.text.SimpleDateFormat
import android.icu.util.Calendar
import android.icu.util.ULocale
import android.net.Uri
import android.os.Bundle
import android.view.View
import android.widget.RemoteViews
import org.json.JSONArray
import java.util.Date
import java.util.Locale

private val PERSIAN = ULocale("fa_IR@calendar=persian")
private val HIJRI_MONTHS = arrayOf(
    "محرم", "صفر", "ربیع‌الاول", "ربیع‌الثانی", "جمادی‌الاول", "جمادی‌الثانی",
    "رجب", "شعبان", "رمضان", "شوال", "ذی‌القعده", "ذی‌الحجه",
)

// تعطیلات رسمی (ماه×۱۰۰+روز)، برابر با src/js/calendar/holidays.js
private val HOLIDAYS = mapOf(
    1405 to setOf(101, 102, 103, 104, 112, 113, 125, 306, 314, 315, 403, 404, 513, 521, 522, 530, 608, 822, 1002, 1016, 1104, 1122, 1209, 1219, 1220, 1229),
    1406 to setOf(101, 102, 103, 104, 112, 113, 114, 227, 304, 314, 315, 324, 325, 503, 511, 512, 520, 529, 812, 921, 1005, 1023, 1122, 1128, 1208, 1209, 1229),
)
private val FIXED_HOLIDAYS = setOf(101, 102, 103, 104, 112, 113, 314, 315, 1122, 1229)

// اختلاف رؤیت هلال با ام‌القرا؛ از هر تاریخ میلادی به بعد (محاسبه‌شده از همان جدول سایت)
private val SHIFTS = listOf(
    20260321 to -1, 20260506 to 0, 20260716 to -1, 20260818 to 0, 20261204 to -1, 20270211 to 0,
    20270306 to -1, 20270605 to 0, 20270706 to -1, 20280131 to 0, 20280223 to -1,
)

private fun fa(n: Int) = n.toString().map { '۰' + (it - '0') }.joinToString("")

private fun hijri(time: Long): Calendar {
    val key = java.text.SimpleDateFormat("yyyyMMdd", Locale.US).format(Date(time)).toInt()
    val shift = SHIFTS.lastOrNull { it.first <= key }?.second ?: SHIFTS.first().second
    return Calendar.getInstance(ULocale("en_US@calendar=islamic-umalqura")).apply {
        timeInMillis = time
        add(Calendar.DATE, shift)
    }
}

class CalendarWidget : AppWidgetProvider() {
    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        if (intent.action == Intent.ACTION_TIME_CHANGED || intent.action == Intent.ACTION_TIMEZONE_CHANGED) {
            val manager = AppWidgetManager.getInstance(context)
            onUpdate(context, manager, manager.getAppWidgetIds(ComponentName(context, CalendarWidget::class.java)))
        }
    }

    // با تغییر اندازه‌ی ویجت، بین نمای کوچک و جدول ماه جابه‌جا می‌شود
    override fun onAppWidgetOptionsChanged(context: Context, manager: AppWidgetManager, id: Int, options: Bundle) {
        onUpdate(context, manager, intArrayOf(id))
    }

    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
        for (id in ids) {
            val options = manager.getAppWidgetOptions(id)
            // در حالت عمودی: پهنای کمینه و بلندی بیشینه
            val full = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH) >= 220 &&
                options.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT) >= 320
            manager.updateAppWidget(id, build(context, full))
        }
    }

    private fun build(context: Context, full: Boolean): RemoteViews {
        val now = Date()
        fun persian(pattern: String) = SimpleDateFormat(pattern, PERSIAN).format(now)
        val iso = java.text.SimpleDateFormat("yyyy-MM-dd", Locale.US)
        val today = iso.format(now)
        val stored = context.getSharedPreferences("calendar", Context.MODE_PRIVATE).getString("items", "[]")
        val saved = JSONArray(stored)
        val all = (0 until saved.length()).map { saved.getJSONArray(it) }
        val marked = all.map { it.getString(0) }.toSet()
        val upcoming = all
            .filter { it.getString(0) >= today }
            .take(3)
            .joinToString("\n") {
                val date = iso.parse(it.getString(0))!!
                SimpleDateFormat("d MMMM", PERSIAN).format(date) + ": " + it.getString(1)
            }
        val open = PendingIntent.getActivity(
            context, 1,
            Intent(Intent.ACTION_VIEW, Uri.parse("https://amin3200.github.io/AI-TOOLS/#calendar")),
            PendingIntent.FLAG_IMMUTABLE,
        )
        val gregorian = java.text.SimpleDateFormat("d MMMM y", Locale.US).format(now)
        val h = hijri(now.time)
        val hijriText = "${fa(h.get(Calendar.DAY_OF_MONTH))} ${HIJRI_MONTHS[h.get(Calendar.MONTH)]} ${fa(h.get(Calendar.YEAR))}"

        return RemoteViews(context.packageName, R.layout.calendar).apply {
            setTextViewText(R.id.weekday, persian("EEEE"))
            setTextViewText(R.id.day, persian("d"))
            setTextViewText(R.id.month, persian("MMMM y"))
            setTextViewText(R.id.gregorian, gregorian)
            setTextViewText(R.id.hijri, hijriText)
            setTextViewText(R.id.items, upcoming)
            setViewVisibility(R.id.items, if (upcoming.isEmpty()) View.GONE else View.VISIBLE)
            setViewVisibility(R.id.full, if (full) View.VISIBLE else View.GONE)
            // در نمای کامل، سربرگ فشرده می‌شود
            setViewVisibility(R.id.day, if (full) View.GONE else View.VISIBLE)
            setViewVisibility(R.id.month, if (full) View.GONE else View.VISIBLE)
            if (full) {
                setTextViewText(R.id.weekday, persian("EEEE d MMMM y"))
                setTextViewText(R.id.title, persian("MMMM y"))
                addMonth(context, this, now, marked)
            }
            setOnClickPendingIntent(R.id.root, open)
        }
    }

    private fun addMonth(context: Context, views: RemoteViews, now: Date, marked: Set<String>) {
        val cursor = Calendar.getInstance(PERSIAN).apply {
            time = now
            set(Calendar.HOUR_OF_DAY, 12)
        }
        val todayNumber = cursor.get(Calendar.DAY_OF_MONTH)
        val year = cursor.get(Calendar.YEAR)
        val month = cursor.get(Calendar.MONTH) + 1
        val length = cursor.getActualMaximum(Calendar.DAY_OF_MONTH)
        cursor.set(Calendar.DAY_OF_MONTH, 1)
        val lead = cursor.get(Calendar.DAY_OF_WEEK) % 7 // شنبه = ۰
        val iso = java.text.SimpleDateFormat("yyyy-MM-dd", Locale.US)
        val gregorianDay = java.text.SimpleDateFormat("d", Locale.US)

        views.removeAllViews(R.id.grid)
        for (week in 0 until (lead + length + 6) / 7) {
            val row = RemoteViews(context.packageName, R.layout.week)
            for (column in 0 until 7) {
                val number = week * 7 + column - lead + 1
                val cell = RemoteViews(context.packageName, R.layout.cell)
                if (number in 1..length) {
                    val off = column == 6 || month * 100 + number in (HOLIDAYS[year] ?: FIXED_HOLIDAYS)
                    val dot = if (iso.format(cursor.time) in marked) "•" else ""
                    cell.setTextViewText(R.id.num, fa(number) + dot)
                    cell.setTextColor(R.id.num, if (off) 0xFFE5383B.toInt() else 0xFF1D1B26.toInt())
                    cell.setTextViewText(
                        R.id.sub,
                        gregorianDay.format(cursor.time) + "  " + fa(hijri(cursor.timeInMillis).get(Calendar.DAY_OF_MONTH)),
                    )
                    cell.setInt(R.id.cell, "setBackgroundResource", if (number == todayNumber) R.drawable.cell_today else R.drawable.cell)
                    cursor.add(Calendar.DATE, 1)
                }
                row.addView(R.id.cell_row, cell)
            }
            views.addView(R.id.grid, row)
        }
    }
}
