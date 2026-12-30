import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { nextAnnual, workdays } from '../src/js/calendar/count.js';
import { greg, gregDay, jalali, jalaliDay, span, weekday } from '../src/js/calendar/dates.js';
import { hijri, holiday } from '../src/js/calendar/holidays.js';
import { parseRanges } from '../src/js/tools/pages.js';
import { wifiText } from '../src/js/tools/qr-text.js';
import { convertUnit } from '../src/js/tools/unit-data.js';

describe('calendar', () => {
  it('converts between Shamsi and Gregorian', () => {
    assert.deepEqual(greg(jalaliDay(1405, 1, 1)), { y: 2026, m: 3, d: 21 });
    assert.deepEqual(jalali(gregDay(2026, 12, 30)), { y: 1405, m: 10, d: 9 });
    assert.equal(weekday(gregDay(2026, 12, 30)), 4); // چهارشنبه
    assert.equal(jalaliDay(1404, 12, 30), null);
    assert.ok(jalaliDay(1403, 12, 30));
  });
  it('matches the lunar date of every listed holiday', () => {
    assert.deepEqual(hijri(jalaliDay(1405, 1, 1)).d, 1);
    assert.equal(hijri(jalaliDay(1405, 4, 4)).d, 10);
    assert.equal(hijri(jalaliDay(1406, 3, 4)).d, 18);
  });
  it('counts working days without Fridays, or Thursdays and Fridays, and holidays', () => {
    // ۱ تا ۷ فروردین ۱۴۰۵: شنبه ۱ فروردین؛ چهار روز نخست تعطیل رسمی
    const r = workdays(jalaliDay(1405, 1, 1), jalaliDay(1405, 1, 7));
    assert.equal(r.total, 7);
    assert.equal(r.holidays.length, 4);
    assert.equal(r.noFri, 7 - r.holidays.length - (r.fridays - r.holidays.filter((h) => weekday(h.day) === 6).length));
    assert.ok(r.noThuFri <= r.noFri);
    const added = workdays(jalaliDay(1405, 1, 7), jalaliDay(1405, 1, 7), [jalaliDay(1405, 1, 7)]);
    assert.equal(added.noFri, 0);
    assert.equal(holiday(jalaliDay(1405, 11, 22)), 'پیروزی انقلاب اسلامی');
    assert.match(holiday(jalaliDay(1408, 1, 13)), /روز طبیعت/);
  });
  it('handles ages and yearly dates', () => {
    assert.deepEqual(span(jalaliDay(1370, 1, 1), jalaliDay(1405, 1, 1)), { years: 35, months: 0, days: 0 });
    assert.deepEqual(jalali(nextAnnual(12, 30, jalaliDay(1404, 12, 1))), { y: 1404, m: 12, d: 29 });
  });
});

describe('tools', () => {
  it('converts units', () => {
    assert.equal(convertUnit('temp', 100, '°C', '°F'), 212);
    assert.ok(Math.abs(convertUnit('pressure', 1, 'bar', 'psi') - 14.5038) < 1e-3);
  });
  it('parses page ranges and builds Wi-Fi text', () => {
    assert.deepEqual(parseRanges('۱-۳، 5', 6), [[1, 2, 3], [5]]);
    assert.equal(parseRanges('4-2', 6), null);
    assert.equal(parseRanges('7', 6), null);
    assert.equal(wifiText({ ssid: 'a;b', pass: 'p:q', type: 'WPA' }), 'WIFI:T:WPA;S:a\\;b;P:p\\:q;;');
  });
});
