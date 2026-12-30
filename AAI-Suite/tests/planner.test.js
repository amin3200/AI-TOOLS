import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { hoursIn, planDepartures, planRoute, rank, seaAspect } from '../src/js/marine/planner.js';

const lim = { hs: [1.5, 2.5], ws: [22, 30], gu: [30, 40] };
const H = 36e5;
const t0 = new Date(2026, 11, 29).getTime();
/* ارتفاع موج بر حسب ساعت حرکت؛ null یعنی داده نیست */
const evaluator = (hsAt) => (t) => {
  const hs = hsAt((t - t0) / H);
  const lv = hs == null ? -1 : hs >= 2.5 ? 2 : hs >= 1.5 ? 1 : 0;
  return { rows: [{ hs, ws: 10, gu: 15 }], lv, miss: hs == null };
};
const plan = (hsAt, now = t0) =>
  planDepartures({ times: hoursIn(t0, t0, 0, 23), evaluate: evaluator(hsAt), lim, hours: 5, now });

describe('departure planner', () => {
  it('picks the calmest and the roughest hour', () => {
    const r = plan((h) => (h === 7 ? 0.4 : h === 15 ? 3.2 : 1));
    assert.equal(new Date(r.best.t).getHours(), 7);
    assert.equal(new Date(r.worst.t).getHours(), 15);
    assert.equal(r.best.eta - r.best.t, 5 * H);
  });

  it('never ranks an hour with missing data, and ignores past hours', () => {
    const r = plan((h) => (h > 20 ? null : h / 10), t0 + 10 * H);
    assert.equal(r.list.length, 14);
    assert.equal(r.missing, 3);
    assert.equal(new Date(r.best.t).getHours(), 10);
    assert.equal(new Date(r.worst.t).getHours(), 20);
  });

  it('groups consecutive hours within limits into windows', () => {
    const r = plan((h) => (h >= 4 && h <= 6) || h === 9 ? 1 : 2);
    assert.deepEqual(r.runs.map((x) => [new Date(x.s).getHours(), new Date(x.e).getHours()]), [[4, 6], [9, 9]]);
    assert.equal(r.days[0].ok, 4);
  });

  it('returns nothing when there is no complete forecast', () => {
    const r = plan(() => null);
    assert.equal(r.best, null);
    assert.equal(r.worst, null);
  });

  it('orders by level before load', () => {
    assert.ok(rank({ lv: 0, peak: 0.59, mean: 0.5, t: 0 }, { lv: 1, peak: 0.1, mean: 0.1, t: 0 }) < 0);
  });

  it('builds the outbound and return routes', () => {
    const f = { n: 'F', lat: 26.7, lon: 52.07 };
    const a = { n: 'A', lat: 26.56, lon: 54.02 };
    const b = { n: 'B', lat: 26.8, lon: 53.36 };
    assert.deepEqual(planRoute([a, b], f, false).map((p) => p.n), ['A', 'F']);
    assert.deepEqual(planRoute([a, b, f], f, true).map((p) => p.n), ['F', 'B', 'A']);
    assert.deepEqual(planRoute([f, b, a], f, false).map((p) => p.n), ['A', 'B', 'F']);
  });

  it('names the sea relative to the course', () => {
    assert.equal(seaAspect(270, 280), 'از سینه');
    assert.equal(seaAspect(270, 0), 'از پهلو');
    assert.equal(seaAspect(270, 90), 'از پاشنه');
    assert.equal(seaAspect(10, 350), 'از سینه');
  });
});
