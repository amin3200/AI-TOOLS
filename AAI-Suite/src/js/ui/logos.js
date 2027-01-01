/* لوگوی دسته‌های صفحه‌ی اصلی: هر نشان «از چه، به چه» را نشان می‌دهد */
const logo = (body) =>
  `<svg class="logo" viewBox="0 0 100 100" fill="none" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const INK = '#1F2A3D';

export const LOGO = {
  sea: logo(
    `<g stroke="#E89B00"><path d="M30 46a20 20 0 0 1 40 0"/><path stroke-width="5" d="M50 14v5M24 25l4 4M76 25l-4 4"/></g><path stroke="#1288C9" d="M20 61q10-9 20 0t20 0t20 0"/><path stroke="${INK}" d="M20 77q10-9 20 0t20 0t20 0"/>`,
  ),
  nav: logo(
    `<path stroke="${INK}" stroke-dasharray="1 12" d="M28 76C60 78 20 52 46 48"/><circle cx="26" cy="76" r="6" fill="${INK}"/><path fill="#1E9E57" d="M66 62C52 46 48 40 48 32a18 18 0 0 1 36 0c0 8-4 14-18 30z"/><circle cx="66" cy="32" r="7" fill="#fff"/>`,
  ),
  doc: logo(
    `<path stroke="#7C4DDB" d="M22 36V22H36M64 22H78V36M78 64V78H64M36 78H22V64"/><path stroke="${INK}" d="M36 40H64M36 52H64M36 64H52"/>`,
  ),
  voice: logo(
    `<path stroke="#D6336C" d="M22 42v16M34 30v40M46 40v20"/><path stroke="${INK}" d="M60 38H78M60 50H78M60 62H70"/>`,
  ),
  dl: logo(
    `<path stroke="${INK}" d="M30 24L78 50L30 76Z"/><path stroke="#E03131" d="M47 38V60M38 52L47 61L56 52"/>`,
  ),
  tool: logo(
    `<rect x="22" y="22" width="32" height="32" rx="7" stroke="${INK}"/><g stroke="#0C8F7F"><circle cx="64" cy="64" r="16"/><path stroke-width="5" d="M66 24q12 2 12 16m-6-4l6 5l5-6M34 76q-12-2-12-16m-5 6l5-7l7 5"/></g>`,
  ),
};
