/* یادآوری‌ها: اعلان (تا وقتی برنامه باز است) و خروجی برای تقویم گوشی */
import { store } from '../core/dom.js';

export const reminders = () => {
  const v = store.get('reminders', []);
  return Array.isArray(v) ? v : [];
};

export const permission = () => ('Notification' in window ? Notification.permission : 'none');

async function notify(r) {
  const options = { body: r.name, tag: r.id, dir: 'rtl', lang: 'fa' };
  const worker = await navigator.serviceWorker?.getRegistration();
  if (worker) await worker.showNotification('یادآوری', options);
  else new Notification('یادآوری', options);
}

async function check() {
  if (permission() !== 'granted') return;
  const due = reminders().filter((r) => !r.done && r.at <= Date.now());
  if (!due.length) return;
  const ids = new Set(due.map((r) => r.id));
  store.set(
    'reminders',
    reminders().map((r) => (ids.has(r.id) ? { ...r, done: true } : r)),
  );
  for (const r of due) await notify(r).catch(() => {});
}

export function watchReminders() {
  check();
  setInterval(check, 20000);
  document.addEventListener('visibilitychange', check);
}

const stamp = (ms) => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
const escape = (s) => s.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');

export const ics = (r) =>
  [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//AAI Suite//FA',
    'BEGIN:VEVENT',
    `UID:${r.id}@aai-suite`,
    `DTSTAMP:${stamp(Date.now())}`,
    `DTSTART:${stamp(r.at)}`,
    `SUMMARY:${escape(r.name)}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'TRIGGER:PT0M',
    `DESCRIPTION:${escape(r.name)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
