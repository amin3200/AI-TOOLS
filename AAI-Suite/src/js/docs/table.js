import { $ } from '../core/dom.js';

/* ---------- جدول (به‌زودی) ---------- */
export function table() {
  $('#view').innerHTML = `<h1>PDF به جدول</h1><p class="lead">در حال ساخت</p>
    <div class="msg">این ابزار جدول‌های PDF اسکن‌شده را تشخیص می‌دهد، با OCR می‌خواند و برای اصلاح نشان می‌دهد. خروجی اکسل می‌گیرید. نسخه‌ی اول به‌زودی اضافه می‌شود.</div>
    <p><a class="btn" href="#home">بازگشت</a></p>`;
}
