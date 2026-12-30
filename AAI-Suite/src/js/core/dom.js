export const $ = (s, r = document) => r.querySelector(s);
export const FA = '۰۱۲۳۴۵۶۷۸۹';
export const fa = (s) => String(s).replace(/\d/g, (d) => FA[d]);
export const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
export const store = {
  get(k, d) {
    try {
      const v = localStorage.getItem('aai:' + k);
      return v == null ? d : JSON.parse(v);
    } catch (e) {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem('aai:' + k, JSON.stringify(v));
    } catch (e) {}
  },
};
const loaded = {};
export const loadScript = (src) =>
  loaded[src] ||
  (loaded[src] = new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = res;
    s.onerror = () => {
      delete loaded[src];
      rej(new Error('بارگذاری کتابخانه ناموفق بود. اینترنت را بررسی کنید.'));
    };
    document.head.appendChild(s);
  }));
