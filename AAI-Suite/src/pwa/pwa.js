// Registers the service worker and shows whether the app is ready for offline use.
(() => {
  if (!('serviceWorker' in navigator)) return;
  const status = document.createElement('div');
  status.id = 'offline-status';
  status.setAttribute('role', 'status');
  status.dir = 'rtl';
  document.querySelector('.foot').append(status);
  const show = (text) => { status.textContent = text; };

  navigator.serviceWorker.addEventListener('message', ({ data }) => {
    if (data === 'offline-ready') show('آماده‌ی کار آفلاین ✓');
    if (data === 'offline-failed') show('ذخیره‌ی آفلاین کامل نشد؛ با اتصال اینترنت دوباره باز کنید.');
  });
  const cacheLibs = async () => {
    show('در حال ذخیره برای کار آفلاین…');
    (await navigator.serviceWorker.ready).active.postMessage('cache-libs');
  };

  navigator.serviceWorker.register('sw.js').then(cacheLibs, () => show('کار آفلاین در این مرورگر فعال نشد.'));
  window.addEventListener('online', cacheLibs);
  navigator.serviceWorker.startMessages();
  // Ask the browser not to evict recorded tracks and cached files under storage pressure.
  navigator.storage?.persist?.();
})();
