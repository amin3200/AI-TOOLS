import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findShift, textured } from '../src/js/tools/shift.js';

test('finds how far a picture moved', () => {
  const w = 80,
    h = 80;
  let seed = 1;
  const noise = Array.from({ length: 200 * 200 }, () => (seed = (seed * 48271) % 2147483647) % 256);
  const frame = (ox, oy) =>
    Uint8Array.from({ length: w * h }, (_, i) => noise[(Math.floor(i / w) + oy) * 200 + (i % w) + ox]);
  const s = findShift(frame(50, 50), frame(45, 53), w, h);
  assert.ok(s.ok);
  assert.ok(Math.abs(s.dx - 5) < 0.5 && Math.abs(s.dy + 3) < 0.5);
  assert.equal(textured(new Uint8Array(100).fill(90)), false);
});
