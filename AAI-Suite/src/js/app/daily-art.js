/* آیکن‌ها و منظره‌ی پایین تایل تأملات */
const svg = (d) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const ICON = {
  book: svg('<path d="M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zm0 0v14"/>'),
  prev: svg('<path d="M9 5l7 7-7 7"/>'),
  next: svg('<path d="M15 5l-7 7 7 7"/>'),
  gear: svg(
    '<circle cx="12" cy="12" r="3.2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9L7 7M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1"/>',
  ),
  image: svg('<path d="M12 15V3m-4 4l4-4 4 4M5 12v8h14v-8"/>'),
  post: svg(
    '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/>',
  ),
  clock: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  widget: svg(
    '<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><path d="M17 13v8m-3-3l3 3 3-3"/>',
  ),
  down: svg('<path d="M6 9l6 6 6-6"/>'),
};

// برگ‌های آویزان: [جای افقی ٪، بلندی ساقه، رنگ، تأخیر]
const LEAVES = [
  [5, 8, '#2f8f3e', 0],
  [17, 18, '#e8710a', 1.1],
  [29, 6, '#c99700', 2.3],
  [43, 14, '#5c9e31', 0.6],
  [56, 7, '#d9480f', 1.8],
  [69, 19, '#e0a100', 0.2],
  [81, 9, '#3c7d22', 2.7],
  [92, 16, '#f08c00', 1.4],
];
const wave = (y, a) => `M0 ${y}${`q50-${a} 100 0t100 0`.repeat(4)}V48H0Z`;

export const SCENE = `<div class="daily-scene" aria-hidden="true">${LEAVES.map(
  ([x, stem, color, delay]) =>
    `<i style="left:${x}%;--stem:${stem}px;--leaf:${color};animation-delay:-${delay}s"><svg viewBox="0 0 16 22" style="animation-delay:-${delay * 6}s"><path d="M8 0C16 6 16 15 8 22C0 15 0 6 8 0Z"/><path d="M8 3V19" fill="none" stroke="#fff" stroke-opacity=".7"/></svg></i>`,
).join('')}
  <svg class="daily-river" viewBox="0 0 800 48" preserveAspectRatio="none"><path fill="#7cc6f2" d="${wave(22, 14)}"/><path fill="#1c7ed6" opacity=".75" d="${wave(34, 10)}"/></svg></div>`;
