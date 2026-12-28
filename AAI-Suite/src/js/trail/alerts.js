// Decides what to announce while a track is being followed. Pure: no DOM, no audio.
const REPEAT_MS = 30000;
const side = (xt) => (xt > 0 ? 'راست' : 'چپ'); // same convention as the on-screen banner

export const spokenDistance = (m) =>
  m < 1000 ? `${Math.round(m)} متر` : `${(m / 1000).toFixed(1)} کیلومتر`;

// F is the follow state (cross-track xt, limit lim, progress s, marks with s).
export function followAlerts(F, now, speed = 0) {
  const st = (F.al ??= { off: false, saidAt: 0, arrived: false, warned: new Set() });
  const out = [];
  const away = Math.abs(F.xt);

  if (F.off >= 2 && (!st.off || now - st.saidAt >= REPEAT_MS)) {
    out.push(`از مسیر خارج شده‌اید. ${spokenDistance(away)} سمت ${side(F.xt)} مسیر.`);
    st.off = true;
    st.saidAt = now;
  } else if (st.off && away < F.lim * 0.8) {
    out.push('به مسیر برگشتید.');
    st.off = false;
  }

  const reach = Math.max(F.lim * 2, speed * 30);
  F.marks.forEach((m) => {
    const ahead = m.s - F.s;
    if (m.type !== 'hazard' || st.warned.has(m) || ahead <= 0 || ahead > reach) return;
    st.warned.add(m);
    out.push(`هشدار. خطر در ${spokenDistance(ahead)}. ${m.note || ''}`.trim());
  });

  if (F.arrived && !st.arrived) {
    out.push('به مقصد رسیدید.');
    st.arrived = true;
  }
  return out;
}
