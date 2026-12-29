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
