package ir.aai.v2d

import android.app.Activity
import android.os.Bundle
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.RippleDrawable
import android.text.TextUtils
import org.json.JSONArray
import java.net.URL
import java.util.TimeZone
import android.content.*
import android.graphics.Color
import android.content.res.ColorStateList
import android.provider.MediaStore
import android.text.InputType
import android.view.*
import android.widget.*
import com.yausername.ffmpeg.FFmpeg
import com.yausername.youtubedl_android.YoutubeDL
import com.yausername.youtubedl_android.YoutubeDLRequest
import java.io.File
import java.net.URI
import java.util.UUID

class MainActivity : Activity() {
    private val cookieFile by lazy { File(filesDir, "cookies.txt") }
    private val pickCookies = 1
    private var status: TextView? = null

    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        fun dp(n: Int) = (n * resources.displayMetrics.density).toInt()
        val green = Color.rgb(39,112,77)
        val ink = Color.rgb(32,33,36)
        val muted = Color.rgb(95,99,104)
        fun shape(fill: Int, line: Int = fill) = GradientDrawable().apply { setColor(fill); cornerRadius = dp(16).toFloat(); setStroke(dp(1),line) }
        window.statusBarColor = Color.rgb(248,249,250); window.navigationBarColor = Color.rgb(248,249,250)
        window.decorView.systemUiVisibility = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR or View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR
        val panel = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; layoutDirection = View.LAYOUT_DIRECTION_RTL; setPadding(dp(16),dp(16),dp(16),dp(16)) }
        setContentView(ScrollView(this).apply { setBackgroundColor(Color.rgb(248,249,250)); isFillViewport = true; addView(panel) })
        var box = panel
        fun tile() { box = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; background = shape(Color.WHITE,Color.rgb(218,220,224)); setPadding(dp(16),dp(10),dp(16),dp(14)); panel.addView(this,LinearLayout.LayoutParams(-1,-2).apply { bottomMargin = dp(12) }) } }
        fun label(s: String, size: Float = 16f) = TextView(this).apply { text = s; textSize = size; setTextColor(ink); setPadding(0,dp(6),0,dp(6)); box.addView(this) }
        fun button(s: String, primary: Boolean = false) = Button(this).apply {
            text = s; isAllCaps = false; textSize = 15f; stateListAnimator = null
            setTextColor(if (primary) Color.WHITE else green)
            background = RippleDrawable(ColorStateList.valueOf(Color.argb(40,0,0,0)), if (primary) shape(green) else shape(Color.rgb(232,245,237)), null)
            box.addView(this,LinearLayout.LayoutParams(-1,dp(50)).apply { topMargin = dp(8) })
        }
        fun spinner(items: List<String>) = Spinner(this).apply { adapter = ArrayAdapter(this@MainActivity,android.R.layout.simple_spinner_dropdown_item,items); box.addView(this,LinearLayout.LayoutParams(-1,dp(48))) }
        label("V2D | دانلودر یوتیوب",24f).apply { setTextColor(green); typeface = Typeface.DEFAULT_BOLD }
        tile()
        val link = EditText(this).apply { hint = "لینک ویدیو"; textDirection = View.TEXT_DIRECTION_LTR; inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_URI; setSingleLine(); box.addView(this) }
        button("چسباندن لینک").setOnClickListener {
            val clip = (getSystemService(CLIPBOARD_SERVICE) as ClipboardManager).primaryClip
            if (clip != null && clip.itemCount > 0) link.setText(clip.getItemAt(0).coerceToText(this).toString().trim())
            else Toast.makeText(this,"کلیپ‌بورد خالی است.",Toast.LENGTH_SHORT).show()
        }
        tile()
        label("نوع خروجی")
        val mode = spinner(listOf("ویدیو (MP4)","فقط صدا (MP3)"))
        label("کیفیت ویدیو")
        val quality = spinner(listOf("بهترین کیفیت موجود","تا 2160p (4K)","تا 1440p","تا 1080p","تا 720p","تا 480p","تا 360p"))
        mode.onItemSelectedListener = object : AdapterView.OnItemSelectedListener {
            override fun onNothingSelected(parent: AdapterView<*>?) {}
            override fun onItemSelected(parent: AdapterView<*>?, view: View?, pos: Int, id: Long) { quality.isEnabled = pos == 0; quality.alpha = if (pos == 0) 1f else .45f }
        }
        tile()
        label("بازهٔ زمانی (اختیاری)")
        fun timeField(prompt: String) = EditText(this).apply {
            hint = prompt; textDirection = View.TEXT_DIRECTION_LTR; setSingleLine(); box.addView(this)
        }
        val from = timeField("شروع؛ مثال: 01:25")
        val to = timeField("پایان؛ مثال: 02:10")
        label("هر دو را خالی بگذارید تا کل ویدیو دانلود شود. قالب: ثانیه، دقیقه:ثانیه یا ساعت:دقیقه:ثانیه.",13f).apply { setTextColor(muted) }
        label("پوشهٔ ذخیره: Downloads/V2D",13f).apply { setTextColor(muted) }
        tile()
        val start = button("شروع دانلود", true)
        val progress = ProgressBar(this,null,android.R.attr.progressBarStyleHorizontal).apply { progressTintList = ColorStateList.valueOf(green); box.addView(this,LinearLayout.LayoutParams(-1,dp(8)).apply { topMargin = dp(10) }) }
        val status = label("آمادهٔ دانلود").apply { gravity = Gravity.CENTER; setTextColor(green); background = shape(Color.rgb(229,246,235)) }
        this.status = status
        tile()
        label("کوکی یوتیوب و به‌روزرسانی",15f).apply { typeface = Typeface.DEFAULT_BOLD }
        val update = button("آپدیت yt-dlp")
        button("انتخاب فایل کوکی (cookies.txt)").setOnClickListener {
            startActivityForResult(Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), pickCookies)
        }
        button("حذف کوکی").setOnClickListener {
            cookieFile.delete(); status?.text = "کوکی حذف شد."
        }
        button("راهنمای کوکی").setOnClickListener {
            android.app.AlertDialog.Builder(this).setTitle("راهنمای کوکی").setMessage("فقط وقتی لازم است که خطای «not a bot» ببینید و عوض کردن سرور VPN کمکی نکند.\n\n۱. در کروم کامپیوتر افزونهٔ Get cookies.txt LOCALLY را نصب و اجرای آن در حالت ناشناس را فعال کنید.\n۲. در پنجرهٔ ناشناس با یک اکانت فرعی وارد یوتیوب شوید.\n۳. در همان تب youtube.com/robots.txt را باز کنید.\n۴. در افزونه Export را بزنید (قالب Netscape) و پنجره را ببندید. Logout نکنید.\n۵. فایل را به گوشی ببرید و «انتخاب فایل کوکی» را بزنید، سپس فایل را از گوشی و کامپیوتر پاک کنید.\n\nکوکی مثل رمز عبور است؛ به کسی ندهید. ممکن است اکانت محدود شود.").setPositiveButton("باشه",null).show()
        }
        box = panel
        val quote = label("تأملات",14f).apply {
            setTextColor(muted); gravity = Gravity.CENTER; maxLines = 6; ellipsize = TextUtils.TruncateAt.END
            setLineSpacing(0f,1.3f); setPadding(dp(12),dp(14),dp(12),dp(8))
            setOnClickListener { runCatching { startActivity(Intent(Intent.ACTION_VIEW,android.net.Uri.parse("https://amin3200.github.io/AI-TOOLS/#daily"))) } }
        }
        loadPassage(quote)
        update.setOnClickListener {
            start.isEnabled = false; update.isEnabled = false; status.text = "در حال بررسی به‌روزرسانی yt-dlp…"
            val ctx = applicationContext
            Thread {
                val message = try {
                    YoutubeDL.init(ctx)
                    val result = YoutubeDL.getInstance().updateYoutubeDL(ctx, YoutubeDL.UpdateChannel.NIGHTLY)
                    if (result == YoutubeDL.UpdateStatus.ALREADY_UP_TO_DATE) "yt-dlp به‌روز است." else "yt-dlp به‌روز شد."
                } catch (e: Exception) { "به‌روزرسانی ناموفق بود: ${e.message ?: "خطای نامشخص"}" }
                runOnUiThread { status.text = message; start.isEnabled = true; update.isEnabled = true }
            }.start()
        }
        start.setOnClickListener {
            val url = videoUrl(link.text.toString())
            if (url == null) { status.text = "لینک یک ویدیوی یوتیوب وارد کنید."; return@setOnClickListener }
            val fromText = from.text.toString().trim()
            val toText = to.text.toString().trim()
            val section = if (fromText.isEmpty() && toText.isEmpty()) null else {
                val a = if (fromText.isEmpty()) 0L else parseSeconds(fromText)
                val b = if (toText.isEmpty()) null else parseSeconds(toText)
                if (a == null || (toText.isNotEmpty() && (b == null || b <= a))) {
                    status.text = "زمان‌ها را درست وارد کنید؛ پایان باید بعد از شروع باشد."
                    return@setOnClickListener
                }
                "*$a-${b?.toString() ?: "inf"}"
            }
            start.isEnabled = false; update.isEnabled = false; progress.progress = 0; status.text = "در حال آماده‌سازی…"
            val audio = mode.selectedItemPosition == 1
            val cap = intArrayOf(0,2160,1440,1080,720,480,360)[quality.selectedItemPosition.coerceAtLeast(0)]
            val dir = File(cacheDir,"download-" + UUID.randomUUID())
            val ctx = applicationContext
            Thread {
                try {
                    check(dir.mkdirs())
                    YoutubeDL.init(ctx); FFmpeg.init(ctx)
                    val ext = if (audio) "mp3" else "mp4"
                    val request = YoutubeDLRequest(url).apply {
                        addOption("--ignore-config"); addOption("--no-playlist"); addOption("--newline")
                        if (cookieFile.exists()) addOption("--cookies", cookieFile.absolutePath)
                        if (section != null) addOption("--download-sections", section)
                        val suffix = section?.removePrefix("*")?.let { " [$it]" } ?: ""
                        addOption("-o", File(dir,"%(title).100B [%(id)s]$suffix.%(ext)s").absolutePath)
                        if (audio) { addOption("-f","bestaudio/best"); addOption("-x"); addOption("--audio-format","mp3"); addOption("--audio-quality","0") }
                        else {
                            val f = if (cap == 0) "" else "[height<=$cap]"
                            addOption("-f","bv[ext=mp4]$f+ba[ext=m4a]/b[ext=mp4]$f"); addOption("--merge-output-format","mp4")
                        }
                    }
                    YoutubeDL.execute(request) { p, _, _ -> if (p >= 0) runOnUiThread { progress.progress = p.toInt().coerceIn(0,100); status.text = "در حال دانلود و پردازش — ${progress.progress}٪" } }
                    val file = dir.listFiles()?.singleOrNull { it.isFile && it.extension == ext } ?: error("فایل نهایی پیدا نشد.")
                    val values = ContentValues().apply {
                        put(MediaStore.MediaColumns.DISPLAY_NAME,file.name); put(MediaStore.MediaColumns.MIME_TYPE,if (audio) "audio/mpeg" else "video/mp4")
                        put(MediaStore.MediaColumns.RELATIVE_PATH,"Download/V2D/"); put(MediaStore.MediaColumns.IS_PENDING,1)
                    }
                    val uri = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI,values) ?: error("ساخت فایل خروجی ناموفق بود.")
                    try {
                        val out = contentResolver.openOutputStream(uri) ?: error("باز کردن فایل خروجی ناموفق بود.")
                        out.use { output -> file.inputStream().use { it.copyTo(output) } }
                        values.clear(); values.put(MediaStore.MediaColumns.IS_PENDING,0); contentResolver.update(uri,values,null,null)
                    } catch (e: Exception) { contentResolver.delete(uri,null,null); throw e }
                    runOnUiThread { progress.progress = 100; status.text = "دانلود کامل شد." }
                } catch (e: Exception) {
                    runOnUiThread {
                        status.text = "دانلود ناموفق بود."
                        if (!isFinishing && !isDestroyed) android.app.AlertDialog.Builder(this).setTitle("خطای دانلود").setMessage(errorText(e.message)).setPositiveButton("باشه",null).show()
                    }
                } finally { dir.deleteRecursively(); runOnUiThread { start.isEnabled = true; update.isEnabled = true } }
            }.start()
        }
    }

    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        val uri = data?.data
        if (requestCode != pickCookies || resultCode != RESULT_OK || uri == null) return
        status?.text = try {
            val text = contentResolver.openInputStream(uri)?.bufferedReader()?.use { it.readText() } ?: error("فایل باز نشد.")
            val valid = text.lineSequence().any { val f = it.split('\t'); f.size == 7 && f[0].contains("youtube.com") }
            if (valid) { cookieFile.writeText(text); "کوکی ذخیره شد." }
            else "این فایل کوکی یوتیوب با قالب Netscape نیست."
        } catch (e: Exception) { "خواندن کوکی ناموفق بود: ${e.message}" }
    }

    private fun loadPassage(view: TextView) {
        val cache = File(filesDir, "book.json")
        fun show() = runCatching {
            val list = JSONArray(cache.readText())
            val now = System.currentTimeMillis()
            val day = (now + TimeZone.getDefault().getOffset(now)) / 86_400_000L
            val text = list.getJSONObject((day % list.length()).toInt()).getString("text")
            runOnUiThread { view.text = "$text\n— تأملات ←" }
        }
        Thread {
            if (show().isFailure) view.post { view.text = "تأملات ←" }
            runCatching {
                val c = URL("https://amin3200.github.io/AI-TOOLS/book.json").openConnection()
                c.connectTimeout = 10_000; c.readTimeout = 10_000
                val body = c.getInputStream().bufferedReader().use { it.readText() }
                JSONArray(body); cache.writeText(body); show()
            }
        }.start()
    }

    private fun errorText(message: String?): String {
        val m = message ?: return "خطای نامشخص"
        if (!m.contains("not a bot")) return m
        return "یوتیوب این اتصال را ربات تشخیص داده است. سرور VPN را عوض کنید، یا فایل کوکی را انتخاب (یا تازه) کنید.\n\n$m"
    }

    private fun parseSeconds(input: String): Long? {
        val normalized = input.map { c -> c.digitToIntOrNull()?.let { ('0'.code + it).toChar() } ?: c }.joinToString("")
        if (!Regex("[0-9]{1,9}(:[0-9]{1,2}){0,2}").matches(normalized)) return null
        val parts = normalized.split(':').map { it.toLong() }
        if (parts.drop(1).any { it >= 60 }) return null
        return parts.fold(0L) { total, n -> total * 60 + n }
    }

    private fun videoUrl(input: String): String? {
        val uri = runCatching { URI(input.trim()) }.getOrNull() ?: return null
        if (uri.scheme !in listOf("https","http")) return null
        val host = uri.host?.lowercase() ?: return null
        val path = uri.path ?: return null
        val id = when {
            host == "youtu.be" -> path.trim('/')
            host == "youtube.com" || host.endsWith(".youtube.com") -> if (path == "/watch") uri.rawQuery?.split('&')?.firstOrNull { it.startsWith("v=") }?.substring(2) else Regex("^/(?:shorts|live|embed)/([^/]+)/?$").matchEntire(path)?.groupValues?.get(1)
            else -> null
        }
        return id?.takeIf { Regex("[A-Za-z0-9_-]{11}").matches(it) }?.let { "https://www.youtube.com/watch?v=$it" }
    }
}
