"""Private Bale bot: YouTube link in, media and Persian / English subtitles out."""
import json, math, re, shutil, subprocess, sys, tempfile, time, urllib.error, urllib.request, uuid
from pathlib import Path

HERE = Path(__file__).resolve().parent
CONFIG = HERE / "config.json"
LIMIT = 49 * 1024 * 1024  # Bale bots send at most 50 MB per file
LINK = re.compile(r"https://(?:www\.|m\.|music\.)?(?:youtube\.com/(?:watch\?|shorts/|live/)|youtu\.be/)\S+")
MEDIA = [("🎵 صدا MP3", "mp3"), ("🎬 ۳۶۰p", "360"), ("🎬 ۷۲۰p", "720"), ("فقط زیرنویس", "none")]
SUBS = [("فارسی", "fa"), ("انگلیسی", "en"), ("دوزبانه", "dual"), ("متن TXT", "txt"), ("بدون زیرنویس", "no")]
cfg, jobs = {}, {}
SITE = "https://amin3200.github.io/AI-TOOLS/"
MENU = """جعبه‌ابزار AAI 🧰
همه‌ی ابزارها با دکمه‌ی «ابزارها» پایین صفحه باز می‌شوند.
برای راهنمای هر بخش، یکی را بزنید:"""
# key: (button, help text, [(link title, path)])
SECTIONS = {
    "yt": ("📥 دانلود یوتیوب", "لینک یوتیوب را همین‌جا بفرستید، نوع فایل و بعد زیرنویس (فارسی، انگلیسی، دوزبانه یا متن) را انتخاب کنید.\n"
           "زیرنویس فایل جداست؛ هر دو را ذخیره و با VLC یا MX Player باز کنید. فایل بزرگ‌تر از ۵۰ مگابایت تکه‌تکه می‌رسد.\n"
           "دانلود فقط برای کاربران مجاز است.", []),
    "v2t": ("🎙 ویس به متن", "صدا ضبط کنید یا فایل صوتی بدهید و متن فارسی بگیرید. متن قابل ویرایش است و به صورت TXT یا Word ذخیره می‌شود. "
            "برای فایل گنگ، «تقویت صدای ضعیف» را پیش از انتخاب فایل بزنید. بار اول مدل دانلود می‌شود.", [("ویس به متن", "v2t/")]),
    "cal": ("📅 تقویم", "تقویم شمسی، میلادی و قمری، تولدها، تبدیل تاریخ و روز کاری.", [("تقویم", "#calendar")]),
    "sea": ("🌊 هوا و دریا", "پیش‌بینی هوا و دریا، پنجره‌ی عملیات و مقایسه‌ی مدل‌ها. برای تصمیم عملیاتی، پیش‌بینی رسمی را هم ببینید.",
            [("هواشناسی", "#weather"), ("دریا", "#marine"), ("پنجره‌ی عملیات", "#window")]),
    "doc": ("📄 اسناد و OCR", "متن‌خوانی از عکس و PDF (روی دستگاه خودتان)، متن‌سبک و ساخت پست.", [("OCR", "#ocr"), ("متن‌سبک", "#litetext")]),
    "tool": ("🧮 ابزار روزمره", "کم‌حجم‌کردن عکس، ساخت و ادغام PDF، تبدیل واحد و QR.", [("عکس", "#photo"), ("PDF", "#pdf"), ("تبدیل واحد", "#units"), ("QR", "#qr")]),
    "nav": ("🧭 ناوبری", "ثبت مسیر با GPS و بازگشت روی همان ردپا.", [("ردپا", "#trail")]),
}
ADMIN = """مدیر بازو
• خطای Sign in to confirm: با حساب فرعی در پنجره‌ی خصوصی وارد یوتیوب شوید، در همان تب youtube.com/robots.txt را باز کنید، با افزونه cookies.txt بگیرید، پنجره را ببندید و فایل را کنار bot.py بگذارید. کوکی را در چت نفرستید.
• خطای دیگر دانلود: yt-dlp.exe را به‌روز کنید (yt-dlp.exe -U).
• کاربر جدید: آیدی او را در config.json به allowed اضافه کنید (آیدی شما اول بماند) و بازو را دوباره اجرا کنید."""
# Bale is reached directly, not through the system (VPN) proxy.
net = urllib.request.build_opener(urllib.request.ProxyHandler({}))


def api(method, data=None, file=None, timeout=60):
    url = f"https://tapi.bale.ai/bot{cfg['token']}/{method}"
    if file:
        field, path = file
        mark = uuid.uuid4().hex
        body = b""
        for key, value in data.items():
            body += f'--{mark}\r\nContent-Disposition: form-data; name="{key}"\r\n\r\n{value}\r\n'.encode()
        body += f'--{mark}\r\nContent-Disposition: form-data; name="{field}"; filename="{path.name}"\r\n\r\n'.encode()
        body += path.read_bytes() + f"\r\n--{mark}--\r\n".encode()
        kind = f"multipart/form-data; boundary={mark}"
    else:
        body, kind = json.dumps(data or {}).encode(), "application/json"
    try:
        with net.open(urllib.request.Request(url, body, {"Content-Type": kind}), timeout=timeout) as r:
            return json.load(r)["result"]
    except urllib.error.HTTPError as error:
        detail = error.read().decode("utf-8", "replace")[:300]
        raise RuntimeError(f"{method}: HTTP {error.code} {detail}") from None


def say(chat, text, buttons=None, action=None, job=None, columns=2):
    data = {"chat_id": chat, "text": text}
    if buttons:
        keys = [{"text": t, "callback_data": f"{action}|{v}|{job}"} for t, v in buttons]
        data["reply_markup"] = {"inline_keyboard": [keys[i:i + columns] for i in range(0, len(keys), columns)]}
    api("sendMessage", data)


def keyboard(chat, text, rows):
    api("sendMessage", {"chat_id": chat, "text": text, "reply_markup": {"inline_keyboard": rows}})


def answer(call):
    """Stops the button spinner. Old buttons (pressed before a restart) are refused; that is harmless."""
    try:
        api("answerCallbackQuery", {"callback_query_id": call["id"]})
    except Exception as error:
        print("note:", error)


def menu(chat):
    keys = [{"text": v[0], "callback_data": f"h|{k}|x"} for k, v in SECTIONS.items()]
    keyboard(chat, MENU, [keys[i:i + 2] for i in range(0, len(keys), 2)])


def section(chat, key):
    _, text, links = SECTIONS.get(key, SECTIONS["yt"])
    rows = [[{"text": "🔗 " + title, "web_app": {"url": SITE + path}}] for title, path in links]
    # A link in the text opens a new tab; a url button in Bale web also moves Bale's own tab there.
    if links:
        text += "\n\nباز کردن در مرورگر:" + "".join(f"\n{title}:\n{SITE + path}" for title, path in links)
    back = [[{"text": "↩️ منو", "callback_data": "h|menu|x"}]]
    try:
        keyboard(chat, text, rows + back)
    except RuntimeError as error:  # the text already holds the links, so send it without the app buttons
        print("note:", error)
        keyboard(chat, text, back)


def tool(name):
    local = HERE / (name + ".exe")
    return str(local) if local.exists() else shutil.which(name)


def ytdlp(url, *args):
    exe = tool("yt-dlp")
    cmd = [exe] if exe else [sys.executable, "-m", "yt_dlp"]
    cmd += ["--no-playlist", "--no-warnings", "--encoding", "utf-8"]
    if cfg.get("proxy"):
        cmd += ["--proxy", cfg["proxy"]]
    if (HERE / "cookies.txt").exists():
        cmd += ["--cookies", str(HERE / "cookies.txt")]
    if tool("ffmpeg"):
        cmd += ["--ffmpeg-location", tool("ffmpeg")]
    run = subprocess.run(cmd + list(args) + ["--", url], capture_output=True, text=True,
                         encoding="utf-8", errors="replace", timeout=3600)
    if run.returncode:
        raise RuntimeError(run.stderr.strip()[-600:] or "yt-dlp failed")
    return run.stdout


def seconds(stamp):
    h, m, s = stamp.strip().replace(",", ".").split(":")
    return int(h) * 3600 + int(m) * 60 + float(s)


def read_srt(path):
    """Cues as [start, end, text]; drops the repeated rolling lines of automatic captions."""
    cues, before = [], []
    for block in re.split(r"\n\s*\n", path.read_text("utf-8-sig").replace("\r", "")):
        lines = block.split("\n")
        at = next((i for i, x in enumerate(lines) if "-->" in x), None)
        if at is None:
            continue
        text = [t for t in (re.sub(r"<[^>]+>", "", x).strip() for x in lines[at + 1:]) if t]
        new = [t for t in text if t not in before]
        before = text or before
        if new:
            start, end = lines[at].split("-->")
            cues.append([seconds(start), seconds(end.split()[0]), " ".join(new)])
    for a, b in zip(cues, cues[1:]):
        a[1] = min(a[1], b[0]) if b[0] > a[0] else a[1]
    return cues


def write_srt(path, cues):
    def stamp(x):
        ms = round(x * 1000)
        return f"{ms // 3600000:02}:{ms // 60000 % 60:02}:{ms // 1000 % 60:02},{ms % 1000:03}"
    path.write_text("".join(f"{i}\n{stamp(a)} --> {stamp(b)}\n{t}\n\n" for i, (a, b, t) in enumerate(cues, 1)),
                    "utf-8-sig")


def dual(fa, en):
    """Each Persian cue goes with the English cue it overlaps most."""
    texts = [[] for _ in en]
    for a, b, t in fa:
        if en:
            best = max(range(len(en)), key=lambda i: min(b, en[i][1]) - max(a, en[i][0]))
            texts[best].append(t)
    return [[a, b, (" ".join(texts[i]) + "\n" if texts[i] else "") + t] for i, (a, b, t) in enumerate(en)]


def subtitles(url, want, folder):
    cues, missing = {}, []
    for lang in (["fa", "en"] if want in ("dual", "txt") else [want]):
        try:
            ytdlp(url, "--skip-download", "--write-subs", "--write-auto-subs", "--sub-langs", lang,
                  "--convert-subs", "srt", "-o", str(folder / "sub.%(ext)s"))
            cues[lang] = read_srt(folder / f"sub.{lang}.srt")
        except Exception as error:
            print(lang, "subtitle:", error)
            missing.append({"fa": "فارسی", "en": "انگلیسی"}[lang])
    files = []
    if want == "dual" and len(cues) == 2:
        files.append(folder / "fa-en.srt")
        write_srt(files[-1], dual(cues["fa"], cues["en"]))
    for lang, items in cues.items():
        if want == "txt":
            files.append(folder / f"{lang}.txt")
            files[-1].write_text("\n".join(c[2] for c in items), "utf-8-sig")
        elif want != "dual":
            files.append(folder / f"{lang}.srt")
            write_srt(files[-1], items)
    return files, missing


def media(url, kind, folder, duration):
    out = ["-o", str(folder / "%(title).60B [%(id)s].%(ext)s")]
    if kind == "mp3":
        ytdlp(url, "-x", "--audio-format", "mp3", "--audio-quality", "5", *out)
    else:
        ytdlp(url, "-f", f"bv*[height<={kind}][ext=mp4]+ba[ext=m4a]/b[height<={kind}][ext=mp4]/b[height<={kind}]",
              "--merge-output-format", "mp4", *out)
    path = next(p for p in folder.iterdir() if p.suffix in (".mp3", ".mp4", ".webm", ".mkv"))
    size = path.stat().st_size
    if size <= LIMIT:
        return [path]
    if not tool("ffmpeg") or not duration:
        raise RuntimeError("فایل بزرگ‌تر از ۵۰ مگابایت است و ffmpeg برای تکه‌کردن پیدا نشد.")
    length = int(duration / math.ceil(size / (LIMIT * 0.85)))
    subprocess.run([tool("ffmpeg"), "-loglevel", "error", "-i", str(path), "-c", "copy", "-f", "segment",
                    "-segment_time", str(length), "-reset_timestamps", "1", str(folder / f"part%02d{path.suffix}")],
                   check=True)
    return sorted(folder.glob("part*"))


def work(chat, url, kind, want, duration):
    with tempfile.TemporaryDirectory() as tmp:
        folder = Path(tmp)
        files, missing = [], []
        if kind != "none":
            say(chat, "در حال دانلود…")
            files += media(url, kind, folder, duration)
        if want != "no":
            say(chat, "در حال دریافت زیرنویس…")
            subs, missing = subtitles(url, want, folder)
            files += subs
        for path in files:
            if path.stat().st_size > LIMIT:
                say(chat, f"{path.name} از ۵۰ مگابایت بزرگ‌تر است؛ کیفیت پایین‌تر را بزنید.")
            else:
                api("sendDocument", {"chat_id": chat}, ("document", path), timeout=900)
        say(chat, "زیرنویس دریافت نشد: " + "، ".join(missing) if missing else "تمام شد ✅")


def handle(update):
    call = update.get("callback_query")
    message = call["message"] if call else update.get("message")
    if not message:
        return
    user = (call or message)["from"]["id"]
    chat = message["chat"]["id"]
    if message["chat"].get("type") != "private":
        return
    text = "" if call else message.get("text", "").strip()
    # Menu and help are open to everyone; downloading is not.
    if call and call["data"].startswith("h|"):
        answer(call)
        key = call["data"].split("|")[1]
        return menu(chat) if key == "menu" else section(chat, key)
    if text in ("/start", "/help", "راهنما", "منو"):
        return menu(chat)
    if user not in cfg["allowed"]:
        return say(chat, f"دانلود فقط برای کاربران مجاز است. آیدی شما: {user}\nبرای دسترسی، این عدد را برای مدیر بازو بفرستید. کوکی یا رمز لازم نیست.\nراهنمای ابزارها: /help")
    if text == "/admin":
        return say(chat, ADMIN if user == cfg["allowed"][0] else "این بخش فقط برای مدیر بازو است.")
    if not call:
        found = LINK.search(message.get("text", ""))
        if not found:
            return say(chat, "لینک یوتیوب را بفرستید. راهنما: /help")
        say(chat, "در حال بررسی لینک…")
        info = json.loads(ytdlp(found[0], "-J"))
        job = uuid.uuid4().hex[:8]
        jobs[job] = {"url": found[0], "duration": info.get("duration")}
        minutes = int((info.get("duration") or 0) // 60)
        return say(chat, f"{info.get('title')}\nحدود {minutes} دقیقه\nچه چیزی می‌خواهید؟", MEDIA, "m", job)
    answer(call)
    action, value, job = call["data"].split("|")
    if job not in jobs:
        return say(chat, "لینک را دوباره بفرستید.")
    if action == "m":
        jobs[job]["kind"] = value
        return say(chat, "زیرنویس؟", SUBS[:-1] if value == "none" else SUBS, "s", job, columns=1)
    work(chat, jobs[job]["url"], jobs[job]["kind"], value, jobs[job]["duration"])


def main():
    if CONFIG.exists():
        cfg.update(json.loads(CONFIG.read_text("utf-8")))
    else:
        cfg.update(token=input("Bot token: ").strip(), allowed=[], proxy=input(
            "YouTube proxy, e.g. http://127.0.0.1:10808 (empty if VPN covers everything): ").strip())
        CONFIG.write_text(json.dumps(cfg, indent=2), "utf-8")
    offset = 0
    print("Running. Send a link to the bot. Ctrl+C stops.")
    while True:
        try:
            for update in api("getUpdates", {"offset": offset, "timeout": 30}, timeout=45):
                offset = update["update_id"] + 1
                try:
                    if not cfg["allowed"] and update.get("message"):
                        who = update["message"]["from"]
                        print(f"Message from id {who['id']} ({who.get('first_name')})")
                        if input("Allow this account? (y/n): ").lower() == "y":
                            cfg["allowed"] = [who["id"]]
                            CONFIG.write_text(json.dumps(cfg, indent=2), "utf-8")
                    handle(update)
                except Exception as error:
                    print("error:", str(error).replace(cfg["token"], "***"))
                    chat = (update.get("message") or update.get("callback_query", {}).get("message"))["chat"]["id"]
                    say(chat, "انجام نشد:\n" + str(error).replace(cfg["token"], "***")[-500:])
        except Exception as error:
            print("connection:", str(error).replace(cfg["token"], "***"))
            time.sleep(5)


if __name__ == "__main__":
    main()
