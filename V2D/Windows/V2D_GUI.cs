using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Text;
using System.Text.RegularExpressions;
using System.Windows.Forms;

class V2D : Form {
    TextBox link = new TextBox(), folder = new TextBox(), from = new TextBox(), to = new TextBox();
    bool queueRunning, scheduledRun, lastSuccess;
    CheckBox fa = new CheckBox { Text = "فارسی", AutoSize = true }, en = new CheckBox { Text = "انگلیسی", AutoSize = true };
    CheckBox txt = new CheckBox { Text = "TXT", AutoSize = true }, dual = new CheckBox { Text = "SRT دوزبانه", AutoSize = true };
    string finishedFile;
    Label status = new Label();
    string downloadError;
    ComboBox mode = new ComboBox(), quality = new ComboBox();
    ProgressBar progress = new ProgressBar();
    Button start = new Button(), cancel = new Button();
    Process job;
    bool cancelled;
    string tools = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "V2D", "tools-__BUILD_ID__");

    [STAThread] static void Main(string[] args) {
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        var form = new V2D();
        if (Array.IndexOf(args,"--run-queue") >= 0) form.Shown += async delegate {
            form.scheduledRun = true;
            await form.RunQueue();
            try { File.AppendAllText(Path.Combine(form.QueueDir,"scheduled.log"),DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss") + " | " + form.status.Text + Environment.NewLine,Encoding.UTF8); } catch (IOException) {} catch (UnauthorizedAccessException) {}
            form.Close();
        };
        Application.Run(form);
    }
    V2D() {
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        Text = "V2D"; ClientSize = new Size(760, 650); MinimumSize = new Size(730, 670);
        StartPosition = FormStartPosition.CenterScreen; Font = new Font("Segoe UI", 10);
        BackColor = Color.FromArgb(248,249,250); RightToLeft = RightToLeft.Yes; RightToLeftLayout = true;
        var panel = new TableLayoutPanel { Dock = DockStyle.Fill, Padding = new Padding(20), ColumnCount = 1, RowCount = 14 };
        panel.ColumnStyles.Add(new ColumnStyle(SizeType.Percent,100));
        foreach (int h in new[] {52,46,42,42,42,42,42,46,46,46,24}) panel.RowStyles.Add(new RowStyle(SizeType.Absolute,h));
        panel.RowStyles.Add(new RowStyle(SizeType.Absolute,34));
        panel.RowStyles.Add(new RowStyle(SizeType.Percent,100));
        panel.RowStyles.Add(new RowStyle(SizeType.Absolute,43));
        Controls.Add(panel);
        panel.Controls.Add(new Label { Text = "V2D | دانلودر یوتیوب", Dock = DockStyle.Fill, Font = new Font("Segoe UI",18,FontStyle.Bold), ForeColor = Color.FromArgb(39,112,77) });
        link.RightToLeft = RightToLeft.No;
        link.KeyDown += delegate(object sender, KeyEventArgs e) {
            if ((e.Control && e.KeyCode == Keys.V) || (e.Shift && e.KeyCode == Keys.Insert)) {
                e.SuppressKeyPress = true;
                PasteLink();
            }
        };
        var linkMenu = new ContextMenuStrip();
        linkMenu.Items.Add("چسباندن لینک", null, delegate { PasteLink(); });
        link.ContextMenuStrip = linkMenu;
        panel.Controls.Add(Row("لینک یوتیوب", link, ActionButton("چسباندن", PasteLink)));
        mode.DropDownStyle = quality.DropDownStyle = ComboBoxStyle.DropDownList;
        mode.Items.AddRange(new object[] { "ویدیو (MP4)", "فقط صدا (MP3)", "فقط زیرنویس (SRT)" });
        quality.Items.AddRange(new object[] { "بهترین کیفیت", "تا 2160p (4K)", "تا 1440p", "تا 1080p", "تا 720p", "تا 480p", "تا 360p" });
        mode.SelectedIndex = quality.SelectedIndex = 0;
        mode.SelectedIndexChanged += delegate { quality.Enabled = mode.SelectedIndex == 0; };
        panel.Controls.Add(Row("نوع خروجی", mode), 0, 2);
        panel.Controls.Add(Row("کیفیت ویدیو", quality), 0, 3);
        from.RightToLeft = to.RightToLeft = RightToLeft.No;
        panel.Controls.Add(Row("شروع (اختیاری)", from), 0, 4);
        panel.Controls.Add(Row("پایان (اختیاری)", to), 0, 5);
        var subs = new FlowLayoutPanel { Dock = DockStyle.Fill, WrapContents = false };
        subs.Controls.Add(fa); subs.Controls.Add(en); subs.Controls.Add(txt); subs.Controls.Add(dual);
        dual.CheckedChanged += delegate { if (dual.Checked) fa.Checked = en.Checked = true; };
        panel.Controls.Add(Row("زیرنویس SRT", subs), 0, 6);
        var hint = new ToolTip();
        hint.SetToolTip(from, "ثانیه یا دقیقه:ثانیه؛ مثال 01:25. خالی یعنی از ابتدا.");
        hint.SetToolTip(to, "ثانیه یا دقیقه:ثانیه؛ مثال 02:10. خالی یعنی تا آخر.");
        folder.RightToLeft = RightToLeft.No;
        folder.Text = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), "Downloads", "V2D");
        panel.Controls.Add(Row("مسیر ذخیره", folder, ActionButton("انتخاب پوشه", ChooseFolder)));
        var buttons = new FlowLayoutPanel { Dock = DockStyle.Fill, WrapContents = false };
        start = ActionButton("شروع دانلود", async delegate { if (!queueRunning) await Download(); }); start.BackColor = Color.FromArgb(39,112,77); start.ForeColor = Color.White;
        cancel = ActionButton("لغو", CancelJob); cancel.Enabled = false;
        buttons.Controls.Add(start); buttons.Controls.Add(cancel); buttons.Controls.Add(ActionButton("باز کردن پوشه", OpenFolder)); buttons.Controls.Add(ActionButton("پیش‌نمایش", async delegate { await PreviewVideo(); })); panel.Controls.Add(buttons);
        var queueButtons = new FlowLayoutPanel { Dock = DockStyle.Fill, WrapContents = false };
        queueButtons.Controls.Add(ActionButton("افزودن به صف", AddQueue));
        queueButtons.Controls.Add(ActionButton("مدیریت صف", ManageQueue));
        queueButtons.Controls.Add(ActionButton("اجرای صف", async delegate { await RunQueue(); }));
        queueButtons.Controls.Add(ActionButton("زمان‌بندی صف", ScheduleQueue));
        queueButtons.Controls.Add(ActionButton("آپدیت yt-dlp", async delegate { await UpdateEngine(); }));
        var cookieMenu = new ContextMenuStrip();
        cookieMenu.Items.Add("انتخاب فایل کوکی (cookies.txt)", null, delegate { ChooseCookies(); });
        cookieMenu.Items.Add("حذف کوکی", null, delegate { RemoveCookies(); });
        cookieMenu.Items.Add("راهنمای کوکی", null, delegate { CookieHelp(); });
        queueButtons.Controls.Add(ActionButton("کوکی یوتیوب", delegate { cookieMenu.Show(Cursor.Position); }));
        panel.Controls.Add(queueButtons);
        progress.Dock = DockStyle.Fill; panel.Controls.Add(progress);
        status.Dock = DockStyle.Fill; status.TextAlign = ContentAlignment.MiddleCenter;
        status.BackColor = Color.FromArgb(232,246,238); status.ForeColor = Color.FromArgb(33,100,67);
        status.AutoEllipsis = true; status.Text = "آمادهٔ دانلود";
        panel.Controls.Add(status); panel.Controls.Add(new Label());
        var quote = new LinkLabel { Text = "تأملات ←", Dock = DockStyle.Fill, TextAlign = ContentAlignment.MiddleCenter, AutoEllipsis = true, LinkColor = Color.FromArgb(95,99,104), LinkBehavior = LinkBehavior.HoverUnderline };
        quote.LinkClicked += delegate {
            try { Process.Start(new ProcessStartInfo("https://amin3200.github.io/AI-TOOLS/#daily") { UseShellExecute = true }); }
            catch (Exception ex) { MessageBox.Show(ex.Message, Text); }
        };
        var tip = new ToolTip { AutoPopDelay = 30000 };
        Shown += async delegate {
            try {
                System.Net.ServicePointManager.SecurityProtocol |= System.Net.SecurityProtocolType.Tls12;
                using (var web = new System.Net.WebClient { Encoding = System.Text.Encoding.UTF8 }) {
                    var json = await web.DownloadStringTaskAsync("https://amin3200.github.io/AI-TOOLS/book.json");
                    var all = System.Text.RegularExpressions.Regex.Matches(json, "\"text\"\\s*:\\s*\"((?:[^\"\\\\]|\\\\.)*)\"");
                    if (all.Count == 0) return;
                    var day = (long)(DateTime.Today - new DateTime(1970,1,1)).TotalDays;
                    var text = System.Text.RegularExpressions.Regex.Unescape(all[(int)(day % all.Count)].Groups[1].Value);
                    quote.Text = text + " — تأملات ←"; tip.SetToolTip(quote, text);
                }
            } catch (Exception) { }
        };
        panel.Controls.Add(quote);
        FormClosing += delegate(object sender, FormClosingEventArgs e) {
            if (!start.Enabled || queueRunning) { e.Cancel = true; MessageBox.Show("اول دانلود را لغو کنید یا منتظر پایان آن بمانید.", Text); }
        };
    }
    static Control Row(string title, Control input, Button button = null) {
        var row = new TableLayoutPanel { Dock = DockStyle.Fill, ColumnCount = button == null ? 2 : 3, RowCount = 1, BackColor = Color.White, Margin = new Padding(3,1,3,1), Padding = new Padding(8,0,8,0) };
        row.RowStyles.Add(new RowStyle(SizeType.Percent,100));
        row.ColumnStyles.Add(new ColumnStyle(SizeType.Absolute,104)); row.ColumnStyles.Add(new ColumnStyle(SizeType.Percent,100));
        row.Controls.Add(new Label { Text = title, Dock = DockStyle.Fill, TextAlign = ContentAlignment.MiddleLeft });
        input.Anchor = AnchorStyles.Left | AnchorStyles.Right; row.Controls.Add(input);
        if (button != null) { row.ColumnStyles.Add(new ColumnStyle(SizeType.Absolute,110)); row.Controls.Add(button); }
        return row;
    }
    static Button ActionButton(string title, Action action) {
        var b = new Button { Text = title, Width = 104, Height = 32, Anchor = AnchorStyles.None, FlatStyle = FlatStyle.Flat, BackColor = Color.FromArgb(232,245,237), ForeColor = Color.FromArgb(39,112,77), Cursor = Cursors.Hand };
        b.FlatAppearance.BorderSize = 0; b.Click += delegate { action(); }; return b;
    }
    void PasteLink() {
        string text = null;
        for (int attempt = 0; attempt < 4; attempt++) {
            try {
                text = Clipboard.GetText(TextDataFormat.UnicodeText);
                if (String.IsNullOrWhiteSpace(text)) text = Clipboard.GetText(TextDataFormat.Text);
                break;
            } catch (System.Runtime.InteropServices.ExternalException) {
                if (attempt == 3) { MessageBox.Show("کلیپ‌بورد در دسترس نیست. لینک را دوباره کپی کنید و امتحان کنید.", Text); return; }
                System.Threading.Thread.Sleep(40);
            }
        }
        if (String.IsNullOrWhiteSpace(text)) { MessageBox.Show("متنی در کلیپ‌بورد نیست. لینک را از نوار آدرس مرورگر کپی کنید.", Text); return; }
        link.Text = text.Trim();
        link.Focus();
        link.SelectionStart = link.TextLength;
    }
    void ChooseFolder() { using (var d = new FolderBrowserDialog()) { if (Directory.Exists(folder.Text)) d.SelectedPath = folder.Text; if (d.ShowDialog(this) == DialogResult.OK) folder.Text = d.SelectedPath; } }
    void OpenFolder() { try { var dir = OutputDir(); Directory.CreateDirectory(dir); Process.Start(dir); } catch (Exception ex) { MessageBox.Show(ex.Message, Text); } }
    string OutputDir() { if (String.IsNullOrWhiteSpace(folder.Text)) throw new ArgumentException("مسیر ذخیره را وارد کنید."); return Path.GetFullPath(folder.Text.Trim()); }
    static string Q(string s) { return "\"" + s + "\""; }
    static string CookieFile { get { return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"V2D","cookies.txt"); } }
    static string CookieArg() { return File.Exists(CookieFile) ? " --cookies " + Q(CookieFile) : ""; }
    void ChooseCookies() {
        if (Busy) return;
        using (var d = new OpenFileDialog { Filter = "cookies.txt|*.txt" }) {
            if (d.ShowDialog(this) != DialogResult.OK) return;
            try {
                string text = File.ReadAllText(d.FileName);
                if (!text.StartsWith("# ") || text.IndexOf("Cookie File",StringComparison.Ordinal) < 0 || text.IndexOf("youtube.com",StringComparison.Ordinal) < 0) { Notify("این فایل کوکی یوتیوب با قالب Netscape نیست."); return; }
                if (text.IndexOf("LOGIN_INFO",StringComparison.Ordinal) < 0) { Notify("این کوکی ورود به حساب ندارد. اول در پنجرهٔ ناشناس وارد یوتیوب شوید و دوباره خروجی بگیرید."); return; }
                Directory.CreateDirectory(Path.GetDirectoryName(CookieFile));
                File.Copy(d.FileName,CookieFile,true);
                status.Text = "کوکی ذخیره شد.";
            } catch (Exception ex) { Notify(ex.Message); }
        }
    }
    void RemoveCookies() {
        if (Busy) return;
        try { File.Delete(CookieFile); status.Text = "کوکی حذف شد."; }
        catch (DirectoryNotFoundException) { status.Text = "کوکی ذخیره نشده است."; }
        catch (Exception ex) { Notify(ex.Message); }
    }
    void CookieHelp() {
        Notify("فقط وقتی لازم است که خطای «not a bot» ببینید و عوض کردن سرور VPN کمکی نکند.\n\n۱. در Chrome افزونهٔ Get cookies.txt LOCALLY را نصب و اجرای آن در حالت ناشناس را فعال کنید.\n۲. در پنجرهٔ ناشناس با یک حساب فرعی وارد یوتیوب شوید.\n۳. در همان تب youtube.com/robots.txt را باز کنید.\n۴. در افزونه Export را بزنید (قالب Netscape) و پنجره را ببندید. Log out نکنید.\n۵. اینجا «انتخاب فایل کوکی» را بزنید و بعد فایل دانلودشده را پاک کنید.\n\nکوکی مثل رمز عبور است؛ به کسی ندهید. ممکن است حساب محدود شود.");
    }
    void PrepareTools() {
        Directory.CreateDirectory(tools);
        using (var stream = Assembly.GetExecutingAssembly().GetManifestResourceStream("Payload"))
        using (var zip = new ZipArchive(stream, ZipArchiveMode.Read)) {
            foreach (var entry in zip.Entries) {
                string path = Path.Combine(tools,entry.Name);
                if (!File.Exists(path) || (!entry.Name.Equals("yt-dlp.exe",StringComparison.OrdinalIgnoreCase) && new FileInfo(path).Length != entry.Length)) entry.ExtractToFile(path,true);
            }
        }
    }
    static long ParseTime(string text, long fallback) {
        text = text.Trim();
        if (text.Length == 0) return fallback;
        const string digits = "۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩";
        for (int i = 0; i < digits.Length; i++) text = text.Replace(digits[i], (char)('0' + i % 10));
        if (!Regex.IsMatch(text, @"\A[0-9]{1,9}(?::[0-9]{1,2}){0,2}\z")) throw new ArgumentException("زمان را به شکل ثانیه، دقیقه:ثانیه یا ساعت:دقیقه:ثانیه وارد کنید.");
        long result = 0; int index = 0;
        foreach (string part in text.Split(':')) {
            long n = Int64.Parse(part, System.Globalization.CultureInfo.InvariantCulture);
            if (index++ > 0 && n >= 60) throw new ArgumentException("عدد بعد از دونقطه باید کمتر از ۶۰ باشد.");
            result = result * 60 + n;
        }
        return result;
    }
    static string SrtTime(long ms) {
        return String.Format(System.Globalization.CultureInfo.InvariantCulture,"{0:00}:{1:00}:{2:00},{3:000}",ms / 3600000,ms / 60000 % 60,ms / 1000 % 60,ms % 1000);
    }
    static long ReadSrtTime(string s) {
        var p = s.Split(':',',');
        return ((Int64.Parse(p[0]) * 60 + Int64.Parse(p[1])) * 60 + Int64.Parse(p[2])) * 1000 + Int64.Parse(p[3]);
    }
    sealed class Cue { public long A, B; public string Text; }
    static System.Collections.Generic.List<Cue> ReadCues(string path) {
        var list = new System.Collections.Generic.List<Cue>();
        foreach (string block in Regex.Split(File.ReadAllText(path,Encoding.UTF8).Replace("\r\n","\n").Trim(),@"\n[ \t]*\n+")) {
            var m = Regex.Match(block,@"\A\d+\n(\d+:\d{2}:\d{2},\d{3})\s+-->\s+(\d+:\d{2}:\d{2},\d{3})[^\n]*\n([\s\S]+)\z");
            if (!m.Success) continue;
            long a = ReadSrtTime(m.Groups[1].Value), b = ReadSrtTime(m.Groups[2].Value);
            if (a < b) list.Add(new Cue { A = a, B = b, Text = m.Groups[3].Value });
        }
        if (list.Count == 0) throw new IOException("زیرنویس زمان‌دار قابل خواندن نیست.");
        return list;
    }
    static void SaveTxt(string input,string output) {
        var text = new StringBuilder(); string previous = null;
        foreach (var cue in ReadCues(input)) {
            string line = System.Net.WebUtility.HtmlDecode(Regex.Replace(cue.Text,@"</?(?:i|b|u|s|font)(?:\s[^<>]*)?>","",RegexOptions.IgnoreCase)).Trim();
            if (line.Length > 0 && line != previous) text.AppendLine(line.Replace("\n",Environment.NewLine));
            previous = line;
        }
        File.WriteAllText(output,text.ToString(),Encoding.UTF8);
    }
    static void SaveDual(string faPath,string enPath,string output) {
        var cues = ReadCues(faPath); int faCount = cues.Count; cues.AddRange(ReadCues(enPath));
        var edges = new System.Collections.Generic.SortedDictionary<long,System.Collections.Generic.List<int>>();
        for (int i = 0; i < cues.Count; i++) foreach (long time in new[] { cues[i].A,cues[i].B }) {
            System.Collections.Generic.List<int> ids;
            if (!edges.TryGetValue(time,out ids)) edges.Add(time,ids = new System.Collections.Generic.List<int>());
            ids.Add(i);
        }
        var active = new System.Collections.Generic.SortedSet<int>();
        var result = new StringBuilder(); int index = 0; long previous = 0;
        foreach (var edge in edges) {
            if (active.Count != 0) {
                result.Append(++index).AppendLine().Append(SrtTime(previous)).Append(" --> ").AppendLine(SrtTime(edge.Key));
                foreach (int i in active) result.Append(i < faCount ? '\u200F' : '\u200E').AppendLine(cues[i].Text.Replace("\n",Environment.NewLine));
                result.AppendLine();
            }
            foreach (int i in edge.Value) { if (cues[i].B == edge.Key) active.Remove(i); else active.Add(i); }
            previous = edge.Key;
        }
        File.WriteAllText(output,result.ToString(),Encoding.UTF8);
    }
    static bool ClipSrt(string path, long begin, long end) {
        string raw = File.ReadAllText(path, Encoding.UTF8).Replace("\r\n", "\n").Trim();
        var output = new StringBuilder(); int index = 0;
        foreach (string block in Regex.Split(raw,@"\n[ \t]*\n+")) {
            var m = Regex.Match(block,@"\A\d+\n(\d+:\d{2}:\d{2},\d{3}) --> (\d+:\d{2}:\d{2},\d{3})[^\n]*\n([\s\S]+)\z");
            if (!m.Success) continue;
            long a = Math.Max(begin,ReadSrtTime(m.Groups[1].Value)), b = Math.Min(end,ReadSrtTime(m.Groups[2].Value));
            if (a >= b) continue;
            output.Append(++index).Append('\n').Append(SrtTime(a-begin)).Append(" --> ").Append(SrtTime(b-begin)).Append('\n').Append(m.Groups[3].Value).Append("\n\n");
        }
        if (index == 0) { File.Delete(path); return false; }
        File.WriteAllText(path,output.ToString(),new UTF8Encoding(true)); return true;
    }
    static bool ValidVideo(string text, out Uri url) {
        return Uri.TryCreate(text.Trim(),UriKind.Absolute,out url) && (url.Scheme == "https" || url.Scheme == "http") &&
            (url.Host == "youtu.be" ? Regex.IsMatch(url.AbsolutePath,@"^/[\w-]{11}/?$") : Regex.IsMatch(url.Host,@"^(?:[a-z0-9-]+\.)*youtube\.com$") &&
             (Regex.IsMatch(url.AbsolutePath,@"^/(?:shorts|live|embed)/[\w-]{11}/?$") || (url.AbsolutePath == "/watch" && Regex.IsMatch(url.Query,@"[?&]v=[\w-]{11}(?:&|$)"))));
    }
    static object Value(System.Collections.Generic.Dictionary<string,object> data,string key) {
        object value; return data != null && data.TryGetValue(key,out value) ? value : null;
    }
    static string SubtitleType(System.Collections.Generic.Dictionary<string,object> data,string lang) {
        if (Value(Value(data,"subtitles") as System.Collections.Generic.Dictionary<string,object>,lang) != null) return "دستی";
        if (Value(Value(data,"automatic_captions") as System.Collections.Generic.Dictionary<string,object>,lang) != null) return "خودکار یا ترجمهٔ خودکار";
        return "در دسترس نیست";
    }
    async System.Threading.Tasks.Task PreviewVideo() {
        if (Busy) return;
        Uri url;
        if (!ValidVideo(link.Text,out url)) { Notify("لینک یک ویدیوی یوتیوب را وارد کنید."); return; }
        start.Enabled = false; status.Text = "در حال دریافت اطلاعات ویدیو…";
        try {
            var result = await System.Threading.Tasks.Task.Run(delegate {
                PrepareTools();
                var info = new ProcessStartInfo(Path.Combine(tools,"yt-dlp.exe"),"--ignore-config --no-playlist --skip-download --dump-json --encoding utf-8 --js-runtimes " + Q("deno:" + Path.Combine(tools,"deno.exe")) + CookieArg() + " -- " + Q(url.AbsoluteUri)) { UseShellExecute = false, CreateNoWindow = true, RedirectStandardOutput = true, RedirectStandardError = true, StandardOutputEncoding = Encoding.UTF8, StandardErrorEncoding = Encoding.UTF8 };
                string json;
                using (var p = Process.Start(info)) {
                    var err = p.StandardError.ReadToEndAsync(); json = p.StandardOutput.ReadToEnd(); p.WaitForExit();
                    if (p.ExitCode != 0) throw new IOException(err.GetAwaiter().GetResult());
                }
                var parser = new System.Web.Script.Serialization.JavaScriptSerializer { MaxJsonLength = Int32.MaxValue };
                var data = parser.Deserialize<System.Collections.Generic.Dictionary<string,object>>(json);
                var formats = Value(data,"formats") as System.Collections.IEnumerable;
                var heights = new System.Collections.Generic.SortedSet<int>();
                if (formats != null) foreach (object item in formats) {
                    var f = item as System.Collections.Generic.Dictionary<string,object>;
                    int height;
                    if (Convert.ToString(Value(f,"ext")) == "mp4" && Convert.ToString(Value(f,"vcodec")) != "none" && Int32.TryParse(Convert.ToString(Value(f,"height")),out height) && height > 0) heights.Add(height);
                }
                string duration = Convert.ToString(Value(data,"duration_string"));
                return Convert.ToString(Value(data,"title")) + "\n\nمدت: " + (String.IsNullOrEmpty(duration) ? "نامشخص" : duration) + "\nارتفاع تصویر MP4: " + (heights.Count == 0 ? "نامشخص" : String.Join("، ",heights)) + "\nزیرنویس فارسی: " + SubtitleType(data,"fa") + "\nزیرنویس انگلیسی: " + SubtitleType(data,"en");
            });
            status.Text = "اطلاعات ویدیو دریافت شد."; Notify(result);
        } catch (Exception ex) { status.Text = "پیش‌نمایش ناموفق بود."; Notify(ex.Message); }
        finally { start.Enabled = true; }
    }
    async System.Threading.Tasks.Task Download() {
        lastSuccess = false; cancelled = false;
        Uri url;
        if (!Uri.TryCreate(link.Text.Trim(),UriKind.Absolute,out url) || (url.Scheme != "https" && url.Scheme != "http") ||
            !(url.Host == "youtu.be" ? Regex.IsMatch(url.AbsolutePath,@"^/[\w-]{11}/?$") : Regex.IsMatch(url.Host,@"^(?:[a-z0-9-]+\.)*youtube\.com$") &&
             (Regex.IsMatch(url.AbsolutePath,@"^/(?:shorts|live|embed)/[\w-]{11}/?$") || (url.AbsolutePath == "/watch" && Regex.IsMatch(url.Query,@"[?&]v=[\w-]{11}(?:&|$)"))))) {
            Notify("لینک یک ویدیوی یوتیوب را وارد کنید."); return;
        }
        long begin, end;
        try {
            begin = ParseTime(from.Text, 0); end = ParseTime(to.Text, Int64.MaxValue);
            if (end <= begin) throw new ArgumentException("زمان پایان باید بعد از شروع باشد.");
        } catch (ArgumentException ex) { Notify(ex.Message); return; }
        bool section = !String.IsNullOrWhiteSpace(from.Text) || !String.IsNullOrWhiteSpace(to.Text);
        bool wantFa = fa.Checked || dual.Checked, wantEn = en.Checked || dual.Checked, wantTxt = txt.Checked, wantDual = dual.Checked, subtitlesOnly = mode.SelectedIndex == 2;
        if ((subtitlesOnly || wantTxt) && !wantFa && !wantEn) {
            Notify("حداقل یک زبان زیرنویس را انتخاب کنید."); return;
        }
        string scratch = Path.Combine(Path.GetTempPath(),"V2D-" + Guid.NewGuid().ToString("N"));
        start.Enabled = false; downloadError = null; finishedFile = null; progress.Value = 0; cancelled = false;
        try {
            var dir = OutputDir(); Directory.CreateDirectory(dir);
            bool audio = mode.SelectedIndex == 1;
            int max = new[] {0,2160,1440,1080,720,480,360}[quality.SelectedIndex];
            string cap = max == 0 ? "" : "[height<=" + max + "]";
            string tag = audio ? "Audio" : (max == 0 ? "Best" : "max" + max + "p");
            string span = begin.ToString(System.Globalization.CultureInfo.InvariantCulture) + "-" + (end == Int64.MaxValue ? "inf" : end.ToString(System.Globalization.CultureInfo.InvariantCulture));
            if (section) tag += "] [" + span;
            string template = Path.Combine(dir.Replace("%","%%"), "%(title).100B [%(id)s] [" + tag + "].%(ext)s");
            string format = audio ? "-f bestaudio/best --extract-audio --audio-format mp3 --audio-quality 0" :
                "-f " + Q("bv[ext=mp4]" + cap + "+ba[ext=m4a]/b[ext=mp4]" + cap) + " --merge-output-format mp4";
            status.Text = "در حال آماده‌سازی…";
            await System.Threading.Tasks.Task.Run((Action)PrepareTools);
            string common = "--ignore-config --no-playlist --windows-filenames --newline --encoding utf-8 --ffmpeg-location " + Q(tools) + " --js-runtimes " + Q("deno:" + Path.Combine(tools,"deno.exe")) + CookieArg();
            string target = " -- " + Q(url.AbsoluteUri);
            string rangeArgs = section ? " --download-sections " + Q("*" + span) : "";
            var info = new ProcessStartInfo(Path.Combine(tools,"yt-dlp.exe"), common + " --no-overwrites --no-simulate --progress --print after_move:V2D_FILE:%(filepath)s " + format + rangeArgs + " --output " + Q(template) + target);
            info.UseShellExecute = false; info.CreateNoWindow = true; info.RedirectStandardOutput = info.RedirectStandardError = true;
            info.StandardOutputEncoding = info.StandardErrorEncoding = Encoding.UTF8;
            if (!subtitlesOnly) using (var p = new Process { StartInfo = info }) {
                job = p; p.OutputDataReceived += Report; p.ErrorDataReceived += Report;
                status.Text = "در حال دریافت اطلاعات ویدیو…";
                p.Start(); p.BeginOutputReadLine(); p.BeginErrorReadLine(); cancel.Enabled = true;
                await System.Threading.Tasks.Task.Run((Action)p.WaitForExit);
                if (cancelled) status.Text = "دانلود لغو شد.";
                else if (p.ExitCode == 0) { lastSuccess = true; progress.Value = 100; status.Text = "دانلود کامل شد."; }
                else { ShowDownloadError(downloadError ?? ("yt-dlp exit code: " + p.ExitCode)); return; }
            }
            job = null;
            if (!cancelled && (wantFa || wantEn)) {
                var missing = new System.Collections.Generic.List<string>();
                try {
                    if (!subtitlesOnly && (String.IsNullOrEmpty(finishedFile) || !File.Exists(finishedFile))) throw new IOException("مسیر فایل نهایی پیدا نشد.");
                    Directory.CreateDirectory(scratch);
                    status.Text = "در حال دریافت زیرنویس…";
                    string langs = wantFa && wantEn ? "fa,en" : (wantFa ? "fa" : "en");
                    string subtitleTemplate = subtitlesOnly ? "%(title).100B [%(id)s]" + (section ? " [" + span + "]" : "") + ".%(ext)s" : "captions.%(ext)s";
                    var subInfo = new ProcessStartInfo(info.FileName, common + " --skip-download --write-subs --write-auto-subs --sub-langs " + langs + " --sub-format " + Q("srt/vtt/best") + " --convert-subs srt --output " + Q(Path.Combine(scratch.Replace("%","%%"),subtitleTemplate)) + target) { UseShellExecute = false, CreateNoWindow = true };
                    using (var p = new Process { StartInfo = subInfo }) {
                        job = p; p.Start(); cancel.Enabled = true;
                        await System.Threading.Tasks.Task.Run((Action)p.WaitForExit);
                    }
                    job = null;
                    if (cancelled) { status.Text = subtitlesOnly ? "دریافت زیرنویس لغو شد." : "رسانه ذخیره شد؛ دریافت زیرنویس لغو شد."; return; }
                    string fp = null, ep = null;
                    foreach (string lang in langs.Split(',')) {
                        var files = Directory.GetFiles(scratch,"*." + lang + ".srt");
                        if (files.Length != 1 || (section && !ClipSrt(files[0],begin * 1000,end == Int64.MaxValue ? end : end * 1000))) missing.Add(lang == "fa" ? "فارسی" : "انگلیسی");
                        else {
                            string srt = subtitlesOnly ? Path.Combine(dir,Path.GetFileName(files[0])) : Path.ChangeExtension(finishedFile,lang + ".srt");
                            File.Copy(files[0],srt,true);
                            if (wantTxt) SaveTxt(files[0],Path.ChangeExtension(srt,"txt"));
                            if (lang == "fa") fp = srt; else ep = srt;
                        }
                    }
                    lastSuccess = false;
                    if (wantDual) {
                        if (fp != null && ep != null) SaveDual(fp,ep,fp.Substring(0,fp.Length-7) + ".fa-en.srt");
                        else missing.Add("SRT دوزبانه");
                    }
                    lastSuccess = missing.Count == 0;
                    if (fp != null || ep != null) progress.Value = 100;
                    status.Text = missing.Count == 0 ? (subtitlesOnly ? "دانلود زیرنویس کامل شد." : "دانلود رسانه و زیرنویس کامل شد.") : (subtitlesOnly ? "زیرنویس دریافت نشد: " : "رسانه ذخیره شد؛ زیرنویس دریافت نشد: ") + String.Join("، ",missing);
                } catch (Exception ex) {
                    status.Text = subtitlesOnly ? "دریافت زیرنویس ناموفق بود." : "رسانه ذخیره شد؛ دریافت زیرنویس کامل نشد.";
                    Notify(ex.Message);
                }
            }
        } catch (Exception ex) { ShowDownloadError(ex.Message); }
        finally { job = null; start.Enabled = true; cancel.Enabled = false; try { if (Directory.Exists(scratch)) Directory.Delete(scratch,true); } catch (IOException) {} catch (UnauthorizedAccessException) {} }
    }
    string QueueDir { get { return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"V2D","Queue"); } }
    bool Busy { get { return queueRunning || !start.Enabled; } }
    void Notify(string message) { if (scheduledRun) status.Text = message; else MessageBox.Show(this,message,Text); }
    string[] QueueFiles() { Directory.CreateDirectory(QueueDir); var files = Directory.GetFiles(QueueDir,"*.item"); Array.Sort(files,StringComparer.Ordinal); return files; }
    static string Pack(string s) { return Convert.ToBase64String(Encoding.UTF8.GetBytes(s)); }
    static string Unpack(string s) { return Encoding.UTF8.GetString(Convert.FromBase64String(s)); }
    void AddQueue() {
        if (Busy) return;
        if (String.IsNullOrWhiteSpace(link.Text)) { Notify("ابتدا لینک را وارد کنید."); return; }
        try {
            Directory.CreateDirectory(QueueDir);
            var path = Path.Combine(QueueDir,DateTime.UtcNow.Ticks.ToString("D19") + "-" + Guid.NewGuid().ToString("N"));
            File.WriteAllLines(path + ".tmp",Array.ConvertAll(new[] {link.Text, OutputDir(), from.Text, to.Text, mode.SelectedIndex.ToString(), quality.SelectedIndex.ToString(), fa.Checked.ToString(), en.Checked.ToString(), txt.Checked.ToString(), dual.Checked.ToString()},Pack));
            File.Move(path + ".tmp",path + ".item");
            status.Text = "به صف اضافه شد.";
        } catch (Exception ex) { Notify(ex.Message); }
    }
    void ManageQueue() {
        if (Busy) return;
        try {
            using (var dialog = new Form { Text = "صف دانلود", Width = 690, Height = 360, StartPosition = FormStartPosition.CenterParent }) {
                var list = new ListBox { Dock = DockStyle.Fill, HorizontalScrollbar = true };
                var remove = new Button { Dock = DockStyle.Bottom, Text = "حذف مورد انتخاب‌شده" };
                var files = new System.Collections.Generic.List<string>(QueueFiles());
                foreach (string file in files) list.Items.Add(Unpack(File.ReadAllLines(file)[0]));
                remove.Click += delegate {
                    int i = list.SelectedIndex; if (i < 0) return;
                    try { File.Delete(files[i]); files.RemoveAt(i); list.Items.RemoveAt(i); } catch (Exception ex) { Notify(ex.Message); }
                };
                dialog.Controls.Add(list); dialog.Controls.Add(remove); dialog.ShowDialog(this);
            }
        } catch (Exception ex) { Notify(ex.Message); }
    }
    async System.Threading.Tasks.Task RunQueue() {
        if (Busy) return;
        queueRunning = true;
        try {
            Directory.CreateDirectory(QueueDir);
            using (var queueLock = new FileStream(Path.Combine(QueueDir,"run.lock"),FileMode.OpenOrCreate,FileAccess.ReadWrite,FileShare.None)) {
                int ok = 0, failed = 0;
                foreach (string file in QueueFiles()) {
                    try {
                        var v = Array.ConvertAll(File.ReadAllLines(file),Unpack);
                        link.Text = v[0]; folder.Text = v[1]; from.Text = v[2]; to.Text = v[3];
                        mode.SelectedIndex = Int32.Parse(v[4]); quality.SelectedIndex = Int32.Parse(v[5]); fa.Checked = Boolean.Parse(v[6]); en.Checked = Boolean.Parse(v[7]);
                        txt.Checked = v.Length > 8 && Boolean.Parse(v[8]); dual.Checked = v.Length > 9 && Boolean.Parse(v[9]);
                        await Download();
                        if (cancelled) { status.Text = "اجرای صف لغو شد؛ موارد باقی‌مانده در صف هستند."; return; }
                        if (lastSuccess) { File.Delete(file); ok++; } else failed++;
                    } catch (Exception ex) { failed++; Notify(ex.Message); }
                }
                status.Text = "صف پایان یافت؛ موفق: " + ok + " | باقی‌مانده برای تلاش دوباره: " + failed;
            }
        } catch (Exception ex) { Notify(ex.Message); }
        finally { queueRunning = false; }
    }
    void ScheduleQueue() {
        if (Busy) return;
        using (var dialog = new Form { Text = "زمان اجرای یک‌بارهٔ صف (ساعت محلی ویندوز)", Width = 510, Height = 140, StartPosition = FormStartPosition.CenterParent, RightToLeft = RightToLeft.Yes, RightToLeftLayout = true }) {
            var when = new DateTimePicker { Dock = DockStyle.Top, Format = DateTimePickerFormat.Custom, CustomFormat = "yyyy-MM-dd HH:mm", Value = DateTime.Now.AddHours(1) };
            var save = new Button { Text = "ثبت یا جایگزینی زمان‌بندی", Dock = DockStyle.Bottom, DialogResult = DialogResult.OK };
            dialog.Controls.Add(when); dialog.Controls.Add(save); dialog.AcceptButton = save;
            if (dialog.ShowDialog(this) != DialogResult.OK) return;
            var chosen = when.Value.AddTicks(-(when.Value.Ticks % TimeSpan.TicksPerMinute));
            if (chosen <= DateTime.Now) { Notify("زمانی در آینده انتخاب کنید."); return; }
            string xml = Path.GetTempFileName();
            try {
                string sid = System.Security.Principal.WindowsIdentity.GetCurrent().User.Value;
                string exe = System.Security.SecurityElement.Escape(Application.ExecutablePath);
                string boundary = chosen.ToString("yyyy-MM-dd'T'HH:mm:ss",System.Globalization.CultureInfo.InvariantCulture);
                File.WriteAllText(xml,"<?xml version=\"1.0\" encoding=\"UTF-16\"?><Task version=\"1.2\" xmlns=\"http://schemas.microsoft.com/windows/2004/02/mit/task\"><Triggers><TimeTrigger><StartBoundary>" + boundary + "</StartBoundary><Enabled>true</Enabled></TimeTrigger></Triggers><Principals><Principal id=\"User\"><UserId>" + sid + "</UserId><LogonType>InteractiveToken</LogonType><RunLevel>LeastPrivilege</RunLevel></Principal></Principals><Settings><MultipleInstancesPolicy>IgnoreNew</MultipleInstancesPolicy><DisallowStartIfOnBatteries>false</DisallowStartIfOnBatteries><StopIfGoingOnBatteries>false</StopIfGoingOnBatteries><StartWhenAvailable>true</StartWhenAvailable></Settings><Actions Context=\"User\"><Exec><Command>" + exe + "</Command><Arguments>--run-queue</Arguments></Exec></Actions></Task>",Encoding.Unicode);
                string log;
                if (RunUtility(Path.Combine(Environment.SystemDirectory,"schtasks.exe"),"/Create /TN " + Q("V2D-Queue-" + sid) + " /XML " + Q(xml) + " /F",out log) != 0) throw new IOException(log);
                status.Text = "زمان‌بندی ثبت شد: " + when.Value.ToString("yyyy-MM-dd HH:mm");
            } catch (Exception ex) { Notify(ex.Message); }
            finally { File.Delete(xml); }
        }
    }
    static int RunUtility(string exe, string args, out string log) {
        var info = new ProcessStartInfo(exe,args) { UseShellExecute = false, CreateNoWindow = true, RedirectStandardOutput = true, RedirectStandardError = true };
        using (var p = Process.Start(info)) {
            var err = p.StandardError.ReadToEndAsync();
            log = p.StandardOutput.ReadToEnd();
            p.WaitForExit(); log += err.GetAwaiter().GetResult(); return p.ExitCode;
        }
    }
    async System.Threading.Tasks.Task UpdateEngine() {
        if (Busy) return;
        start.Enabled = false; status.Text = "در حال بررسی به‌روزرسانی yt-dlp…";
        try {
            string result = await System.Threading.Tasks.Task.Run(delegate {
                PrepareTools(); string log;
                if (RunUtility(Path.Combine(tools,"yt-dlp.exe"),"--ignore-config --update",out log) != 0) throw new IOException(log);
                return log.Trim();
            });
            status.Text = "بررسی به‌روزرسانی تمام شد."; if (result.Length > 0) Notify(result);
        } catch (Exception ex) { status.Text = "به‌روزرسانی ناموفق بود."; Notify(ex.Message); }
        finally { start.Enabled = true; }
    }
    void ShowDownloadError(string message) {
        status.Text = "دانلود ناموفق بود.";
        Notify(message);
    }
    void Report(object sender, DataReceivedEventArgs e) {
        if (e.Data == null || IsDisposed) return;
        string line = e.Data;
        const string marker = "V2D_FILE:";
        if (line.StartsWith(marker,StringComparison.Ordinal)) { finishedFile = line.Substring(marker.Length); return; }
        var match = Regex.Match(line,@"^\[download\]\s+(\d+(?:\.\d+)?)%");
        bool error = line.StartsWith("ERROR:",StringComparison.OrdinalIgnoreCase);
        bool processing = line.StartsWith("[Merger]") || line.StartsWith("[ExtractAudio]");
        if (!match.Success && !error && !processing) return;
        BeginInvoke((Action)delegate {
            if (job != sender || cancelled) return;
            if (error) downloadError = line;
            else if (processing) status.Text = "در حال آماده‌سازی فایل نهایی…";
            else {
                string percent = match.Groups[1].Value;
                progress.Value = Math.Min(100,(int)Double.Parse(percent,System.Globalization.CultureInfo.InvariantCulture));
                status.Text = "در حال دانلود — " + percent + "٪";
            }
        });
    }
    void CancelJob() {
        if (job == null || job.HasExited) return;
        try {
            var info = new ProcessStartInfo(Path.Combine(Environment.SystemDirectory,"taskkill.exe"), "/PID " + job.Id + " /T /F");
            info.CreateNoWindow = true; info.UseShellExecute = false;
            using (var killer = Process.Start(info)) { }
            cancelled = true; cancel.Enabled = false;
        } catch (Exception ex) { MessageBox.Show(ex.Message,Text); }
    }
}
