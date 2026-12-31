package ir.aai.v2d

import android.app.Activity
import android.os.Bundle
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
        val panel = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; layoutDirection = View.LAYOUT_DIRECTION_RTL; setPadding(dp(22),dp(22),dp(22),dp(22)); setBackgroundColor(Color.rgb(246,250,247)) }
        setContentView(ScrollView(this).apply { addView(panel) })
        fun label(s: String, size: Float = 16f) = TextView(this).apply { text = s; textSize = size; setPadding(0,dp(10),0,dp(8)); panel.addView(this) }
        fun button(s: String) = Button(this).apply { text = s; isAllCaps = false; panel.addView(this) }
        fun spinner(items: List<String>) = Spinner(this).apply { adapter = ArrayAdapter(this@MainActivity,android.R.layout.simple_spinner_dropdown_item,items); panel.addView(this,LinearLayout.LayoutParams(-1,dp(48))) }
        label("V2D | دانلودر یوتیوب",24f).apply { setTextColor(green) }
        val link = EditText(this).apply { hint = "لینک ویدیو"; textDirection = View.TEXT_DIRECTION_LTR; inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_URI; setSingleLine(); panel.addView(this) }
        button("چسباندن لینک").setOnClickListener {
            val clip = (getSystemService(CLIPBOARD_SERVICE) as ClipboardManager).primaryClip
            if (clip != null && clip.itemCount > 0) link.setText(clip.getItemAt(0).coerceToText(this).toString().trim())
            else Toast.makeText(this,"کلیپ‌بورد خالی است.",Toast.LENGTH_SHORT).show()
        }
        label("نوع خروجی")
        val mode = spinner(listOf("ویدیو (MP4)","فقط صدا (MP3)"))
        label("کیفیت ویدیو")
        val quality = spinner(listOf("بهترین کیفیت موجود","تا 2160p (4K)","تا 1440p","تا 1080p","تا 720p","تا 480p","تا 360p"))
        mode.onItemSelectedListener = object : AdapterView.OnItemSelectedListener {
            override fun onNothingSelected(parent: AdapterView<*>?) {}
            override fun onItemSelected(parent: AdapterView<*>?, view: View?, pos: Int, id: Long) { quality.isEnabled = pos == 0; quality.alpha = if (pos == 0) 1f else .45f }
        }
        label("بازهٔ زمانی (اختیاری)")
        fun timeField(prompt: String) = EditText(this).apply {
            hint = prompt; textDirection = View.TEXT_DIRECTION_LTR; setSingleLine(); panel.addView(this)
        }
        val from = timeField("شروع؛ مثال: 01:25")
        val to = timeField("پایان؛ مثال: 02:10")
        label("هر دو را خالی بگذارید تا کل ویدیو دانلود شود. قالب: ثانیه، دقیقه:ثانیه یا ساعت:دقیقه:ثانیه.",14f)
        label("پوشهٔ ذخیره: Downloads/V2D",14f)
        val start = button("شروع دانلود")
        val update = button("آپدیت yt-dlp")
        button("انتخاب فایل کوکی (cookies.txt)").setOnClickListener {
            startActivityForResult(Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), pickCookies)
        }
        button("حذف کوکی").setOnClickListener {
            cookieFile.delete(); status?.text = "کوکی حذف شد."
        }
        val progress = ProgressBar(this,null,android.R.attr.progressBarStyleHorizontal).apply { progressTintList = ColorStateList.valueOf(green); panel.addView(this,LinearLayout.LayoutParams(-1,dp(8))) }
        val status = label("آمادهٔ دانلود").apply { gravity = Gravity.CENTER; setTextColor(green); setBackgroundColor(Color.rgb(229,246,235)) }
        this.status = status
        button("Stay Hungry. Stay Foolish. — Steve Jobs").setOnClickListener {
            runCatching { startActivity(Intent(Intent.ACTION_VIEW,android.net.Uri.parse("https://www.youtube.com/watch?v=UF8uR6Z6KLc"))) }
        }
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
