/* ---------- آیکن‌های هوا ---------- */
export const SUN = 'var(--sunf)',
  CLOUD = 'var(--cloud)',
  DARK = 'var(--cloudd)';
export const sunSvg = (cx, cy, r) => {
  let rays = '';
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4,
      c = Math.cos(a),
      s = Math.sin(a);
    rays += `<line x1="${cx + c * r * 1.4}" y1="${cy + s * r * 1.4}" x2="${cx + c * r * 1.85}" y2="${cy + s * r * 1.85}"/>`;
  }
  return `<g style="stroke:${SUN}" stroke-width="4.5" stroke-linecap="round">${rays}</g><circle cx="${cx}" cy="${cy}" r="${r}" style="fill:${SUN}"/>`;
};
export const cloudSvg = (x, y, w, col) =>
  `<g style="fill:${col}"><rect x="${x}" y="${y + 0.28 * w}" width="${w}" height="${0.34 * w}" rx="${0.17 * w}"/><circle cx="${x + 0.31 * w}" cy="${y + 0.32 * w}" r="${0.19 * w}"/><circle cx="${x + 0.57 * w}" cy="${y + 0.25 * w}" r="${0.25 * w}"/></g>`;
const ICONS = {
  sun: () => sunSvg(50, 50, 19),
  fair: () => sunSvg(36, 36, 14) + cloudSvg(20, 36, 72, CLOUD),
  partly: () => sunSvg(36, 36, 14) + cloudSvg(20, 36, 72, CLOUD),
  cloud: () => cloudSvg(4, 12, 62, DARK) + cloudSvg(20, 30, 74, CLOUD),
  fog: () =>
    cloudSvg(12, 6, 76, DARK) +
    [
      [15, 85, 64],
      [25, 90, 76],
      [15, 70, 88],
    ]
      .map(
        ([a, b, y]) =>
          `<line x1="${a}" y1="${y}" x2="${b}" y2="${y}" style="stroke:var(--cloudd)" stroke-width="5" stroke-linecap="round"/>`,
      )
      .join(''),
  rain: () =>
    cloudSvg(12, 8, 76, DARK) +
    [32, 50, 68]
      .map(
        (x) =>
          `<line x1="${x + 5}" y1="62" x2="${x}" y2="84" stroke="#4285f4" stroke-width="4.5" stroke-linecap="round"/>`,
      )
      .join(''),
  snow: () =>
    cloudSvg(12, 8, 76, DARK) +
    [
      [30, 70],
      [50, 83],
      [70, 70],
    ]
      .map(([x, y]) =>
        [0, 60, 120]
          .map((a) => {
            const r = 5,
              c = Math.cos((a * Math.PI) / 180) * r,
              s = Math.sin((a * Math.PI) / 180) * r;
            return `<line x1="${x - c}" y1="${y - s}" x2="${x + c}" y2="${y + s}" stroke="#4285f4" stroke-width="2.5" stroke-linecap="round"/>`;
          })
          .join(''),
      )
      .join(''),
  moon: () => `<path d="M60 12A38 38 0 1 0 90 68A30 30 0 0 1 60 12Z" style="fill:var(--sunf)"/>`,
  moonc: () =>
    `<g transform="translate(0 -2) scale(.5)"><path d="M60 12A38 38 0 1 0 90 68A30 30 0 0 1 60 12Z" style="fill:var(--sunf)"/></g>` +
    cloudSvg(20, 36, 72, CLOUD),
  thunder: () =>
    cloudSvg(12, 8, 76, DARK) +
    `<polygon points="52,55 40,78 50,78 44,96 66,68 54,68 61,55" fill="#fbbc04"/>`,
};
export const icon = (k) =>
  `<svg class="ic" viewBox="0 0 100 100" aria-hidden="true">${(ICONS[k] || ICONS.cloud)()}</svg>`;
export function wmo(c) {
  if (c === 0) return ['sun', 'آفتابی'];
  if (c === 1) return ['fair', 'کم‌ابر'];
  if (c === 2) return ['partly', 'نیمه‌ابری'];
  if (c === 3) return ['cloud', 'ابری'];
  if (c === 45 || c === 48) return ['fog', 'مه‌آلود'];
  if (c >= 51 && c <= 57) return ['rain', 'نم‌نم باران'];
  if ((c >= 61 && c <= 67) || (c >= 80 && c <= 82)) return ['rain', 'بارانی'];
  if ((c >= 71 && c <= 77) || c === 85 || c === 86) return ['snow', 'برفی'];
  if (c >= 95) return ['thunder', 'رعد و برق'];
  return ['cloud', 'ابری'];
}
