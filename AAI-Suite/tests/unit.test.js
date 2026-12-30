import { clean, compare } from '../src/js/marine/track-math.js';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { followAlerts } from '../src/js/trail/alerts.js';
import { bearing, distance } from '../src/js/trail/geo.js';

const follow = (over) => ({ xt: 0, off: 0, lim: 25, s: 0, marks: [], arrived: false, ...over });

describe('distance and bearing', () => {
  it('measures one arc minute of latitude as about a nautical mile', () => {
    assert.ok(Math.abs(distance({ lat: 26, lon: 52 }, { lat: 26 + 1 / 60, lon: 52 }) - 1852) < 3);
  });
  it('gives true bearings', () => {
    const a = { lat: 0, lon: 0 };
    assert.equal(Math.round(bearing(a, { lat: 1, lon: 0 })), 0);
    assert.equal(Math.round(bearing(a, { lat: 0, lon: 1 })), 90);
    assert.equal(Math.round(bearing(a, { lat: 0, lon: -1 })), 270);
  });
});

describe('follow announcements', () => {
  it('announces leaving the track once, repeats after 30 s, then the return', () => {
    const F = follow({ xt: 40, off: 2 });
    assert.match(followAlerts(F, 100000)[0], /40 متر سمت راست/);
    assert.deepEqual(followAlerts(F, 110000), []);
    assert.equal(followAlerts(F, 131000).length, 1);
    Object.assign(F, { xt: 5, off: 0 });
    assert.deepEqual(followAlerts(F, 132000), ['به مسیر برگشتید.']);
  });
  it('warns of a hazard ahead exactly once and ignores one already passed', () => {
    const F = follow({ s: 100, marks: [{ type: 'hazard', s: 140, note: 'صخره' }, { type: 'hazard', s: 50 }, { type: 'water', s: 120 }] });
    const said = followAlerts(F, 0);
    assert.equal(said.length, 1);
    assert.match(said[0], /40 متر\. صخره/);
    assert.deepEqual(followAlerts(F, 1000), []);
  });
  it('announces arrival once', () => {
    const F = follow({ arrived: true });
    assert.equal(followAlerts(F, 0).length, 1);
    assert.equal(followAlerts(F, 1).length, 0);
  });
});

describe('actual track comparison', () => {
  const plan = [{ lat: 26, lon: 53 }, { lat: 27, lon: 53 }];
  const t = (h) => Date.parse('2027-01-03T06:00:00Z') + h * 36e5;

  it('gives distance, speed and the largest offset, and drops a GPS jump', () => {
    const raw = [
      { lat: 26, lon: 53, t: t(0) },
      { lat: 26.5, lon: 53.05, t: t(3) },
      { lat: 29, lon: 53, t: t(3.01) },
      { lat: 27, lon: 53, t: t(6) },
    ];
    const track = clean(raw);
    assert.equal(track.length, 3);
    const r = compare(track, plan);
    assert.ok(Math.abs(r.plannedDist - 60) < 0.2);
    assert.ok(Math.abs(r.speed - 10) < 0.1);
    assert.ok(Math.abs(r.maxOff - 2.7) < 0.1);
    assert.equal(r.hours, 6);
  });
});
