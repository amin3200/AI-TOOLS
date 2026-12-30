import { $ } from '../core/dom.js';

const BTC = '18qeZvUEN6uQsqWv44Ap77tkJCE7T9M2VN';

export const donateCard =
  () => `<details class="donate"><summary><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M12 20S4 14.5 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 5.5-8 11-8 11z"/></svg> حمایت از AAI Suite</summary>
  <p>بیت‌کوین (فقط شبکه‌ی Bitcoin)</p><code dir="ltr">${BTC}</code>
  <p><button type="button" class="btn" id="btccopy">کپی آدرس</button> <a class="btn" href="bitcoin:${BTC}">باز کردن کیف پول</a></p></details>`;

export function bindDonate() {
  const button = $('#btccopy');
  if (!button) return;
  button.onclick = async () => {
    try {
      await navigator.clipboard.writeText(BTC);
      button.textContent = 'کپی شد';
    } catch {
      button.textContent = 'آدرس را دستی کپی کنید';
    }
  };
}
