/* تصویر استوری (۱۰۸۰×۱۹۲۰) از بند، برای اشتراک یا ذخیره */
import { EN_FONT, family, loadFonts, prefs } from './daily-prefs.js';

const W = 1080,
  H = 1920;

function wrap(ctx, text, width) {
  const lines = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > width) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  return [...lines, line];
}

export async function storyImage(passage, { number, stamp, english }) {
  const FONT = family(),
    style = prefs();
  loadFonts();
  // اگر فونت بارگذاری نشد، با فونت دستگاه ادامه می‌دهد
  try {
    await Promise.all(
      [400, 800].map((w) => document.fonts.load(`${w} 60px ${FONT}`, passage.text)),
    );
  } catch {
    /* فونت جایگزین */
  }
  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = style.bg;
  ctx.fillRect(0, 0, W, H);
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const write = (text, y, size, weight = 400) => {
    ctx.fillStyle = '#141414';
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.fillText(text, W / 2, y);
  };
  write('تأملات', 300, 72, 800);
  if (stamp) {
    // [روز و تاریخ شمسی، تاریخ میلادی و ساعت]
    write(stamp[0], 420, 46, 800);
    write(`\u2066${stamp[1]}\u2069`, 490, 34);
  }
  ctx.font = `400 58px ${FONT}`;
  const lines = wrap(ctx, passage.text, 860);
  const step = 122;
  let y = H / 2 - ((lines.length - 1) * step) / 2;
  for (const line of lines) {
    const width = ctx.measureText(line).width + 48;
    ctx.fillStyle = style.hl;
    ctx.fillRect((W - width) / 2, y - 52, width, 104);
    write(line, y, 58);
    y += step;
  }
  if (english) {
    // متن انگلیسی زیر فارسی
    await document.fonts.load(`italic 500 44px ${EN_FONT}`).catch(() => {});
    ctx.font = `italic 500 44px ${EN_FONT}`;
    ctx.direction = 'ltr';
    const rows = wrap(ctx, passage.en, 920),
      room = Math.floor((1500 - y) / 54);
    if (rows.length > room) rows.splice(room - 1, rows.length, `${rows[room - 1]}…`);
    rows.forEach((row, i) => ctx.fillText(row, W / 2, y + 20 + i * 54));
    ctx.direction = 'rtl';
  }
  write(`مارکوس اورلیوس، ${passage.ref}`, 1570, 40);
  write(`\u2067${number}\u2069  •  \u2066AAI Suite\u2069`, 1650, 32, 800);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('image'))), 'image/png'),
  );
}

function save(blob) {
  const url = URL.createObjectURL(blob);
  Object.assign(document.createElement('a'), { href: url, download: 'taamolat.png' }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export async function sendStory(passage, mode, info) {
  const blob = await storyImage(passage, info);
  const file = new File([blob], 'taamolat.png', { type: 'image/png' });
  if (mode === 'share' && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (e) {
      if (e.name === 'AbortError') return;
    }
  }
  save(blob);
}
