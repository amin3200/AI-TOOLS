/* متن استاندارد QR برای وای‌فای و کارت ویزیت */
const wifiEsc = (s) => String(s).replace(/[\\;,:"]/g, '\\$&');
export const wifiText = ({ ssid, pass, type, hidden }) =>
  `WIFI:T:${type};S:${wifiEsc(ssid)};${type === 'nopass' ? '' : `P:${wifiEsc(pass)};`}${hidden ? 'H:true;' : ''};`;
const cardEsc = (s) =>
  String(s)
    .replace(/[\\;,]/g, '\\$&')
    .replace(/\r?\n/g, '\\n');
export const cardText = ({ name, org, title, phone, email, url }) =>
  [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:${cardEsc(name)};;;;`,
    `FN:${cardEsc(name)}`,
    org && `ORG:${cardEsc(org)}`,
    title && `TITLE:${cardEsc(title)}`,
    phone && `TEL;TYPE=CELL:${cardEsc(phone)}`,
    email && `EMAIL:${cardEsc(email)}`,
    url && `URL:${cardEsc(url)}`,
    'END:VCARD',
  ]
    .filter(Boolean)
    .join('\r\n');
