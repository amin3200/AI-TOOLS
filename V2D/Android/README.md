# V2D — نسخه‌ی اندروید

[بازگشت به صفحه‌ی اصلی](../README.md)

## نصب
فایل [V2D.apk](https://github.com/amin3200/AI-TOOLS/releases/download/v2d/V2D.apk) را دانلود و نصب کنید (اندروید ۱۰ به بالا، arm64).
اگر نسخه‌ی قبلی با امضای دیگری نصب است، یک بار آن را حذف کنید.

## استفاده
1. بار اول «آپدیت yt-dlp» را بزنید.
2. لینک را بچسبانید، خروجی و کیفیت را انتخاب کنید و «شروع دانلود» را بزنید.
3. فایل در `Downloads/V2D` ذخیره می‌شود.

تا پایان دانلود در برنامه بمانید؛ دانلود پس‌زمینه ندارد.

## Build
Workflow با نام `Build V2D Android APK`. APK نوع release است و با کلید secretهای `RELEASE_KEYSTORE_BASE64` و `RELEASE_KEYSTORE_PASSWORD` (نام مستعار `v2d`) امضا می‌شود؛ بدون آن‌ها با کلید debug.
