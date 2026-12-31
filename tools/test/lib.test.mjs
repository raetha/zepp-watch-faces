// The shared helpers in lib/js. Run with the rest of the tests: npm test
import assert from 'node:assert/strict';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const LIB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../lib/js');
async function load(name) {   // Zeus-style imports have no file extension, so bundle them first
  const out = await build({ entryPoints: [path.join(LIB, name)], bundle: true, format: 'esm', write: false });
  return import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`);
}
const sun = await load('sun.js');
const format = await load('format.js');
const { moonPhase } = await load('moon.js');

const at = (text) => { const [hour, minute] = text.split(':').map(Number); return { hour, minute }; };
const weather = (sunrise, sunset) => ({
  getForecast: () => ({ tideData: { count: 1, data: [{ sunrise: sunrise && at(sunrise), sunset: sunset && at(sunset) }] } }),
});

test('night runs from sunset to sunrise', () => {
  const w = weather('7:21', '18:21');
  assert.deepEqual(['0:00', '7:20', '7:21', '12:00', '18:20', '18:21', '23:59'].map((t) => sun.isNight(w, at(t))),
    [true, true, false, false, false, true, true]);
  assert.deepEqual(sun.nextSunEvent(w, at('12:00')), { type: 'sunset', hour: 18, minute: 21 });
  assert.deepEqual(sun.nextSunEvent(w, at('20:00')), { type: 'sunrise', hour: 7, minute: 21 });
});

test('a sunset after midnight leaves the day a day', () => {
  const w = weather('2:55', '0:04');   // Reykjavik in June
  assert.deepEqual(['0:03', '0:04', '2:54', '2:55', '12:00', '23:59'].map((t) => sun.isNight(w, at(t))),
    [false, true, true, false, false, false]);
  assert.deepEqual(sun.nextSunEvent(w, at('12:00')), { type: 'sunset', hour: 0, minute: 4 });
  assert.deepEqual(sun.nextSunEvent(w, at('1:00')), { type: 'sunrise', hour: 2, minute: 55 });
});

test('without usable sun times, night is 19:00 to 7:00', () => {
  const broken = { getForecast: () => { throw new Error('no data'); } };
  for (const w of [null, broken, weather(null, null), weather('0:00', '0:00'), weather('x:y', '18:00')]) {
    assert.deepEqual(['6:59', '7:00', '18:59', '19:00'].map((t) => sun.isNight(w, at(t))), [true, false, false, true]);
  }
  assert.equal(sun.nextSunEvent(weather('0:00', '0:00'), at('12:00')), null);
});

test('formatting', () => {
  assert.deepEqual([7, 999, 1000, 12486, 1234567].map(format.formatThousands), ['7', '999', '1,000', '12,486', '1,234,567']);
  assert.deepEqual([0, 5860, 9994, 9996, 42195].map((m) => format.formatDistance(m, false).text), ['0.00', '5.86', '9.99', '10.0', '42.2']);
  assert.deepEqual(format.formatDistance(1609.344, true), { text: '1.00', unit: 'mi' });
  assert.deepEqual([[0, 5, true], [12, 0, true], [13, 7, true], [7, 5, false]].map((a) => format.formatClock(...a)),
    ['12:05', '12:00', '1:07', '07:05']);
});

test('moon phases', () => {
  // 2026: full moon 2026-10-26, new moon 2026-11-09
  assert.equal(moonPhase(Date.UTC(2026, 9, 26, 4)).index, 4);
  assert.ok(moonPhase(Date.UTC(2026, 9, 26, 4)).lit >= 98);
  assert.equal(moonPhase(Date.UTC(2026, 10, 9, 7)).index, 0);
  assert.ok(moonPhase(Date.UTC(2026, 10, 9, 7)).lit <= 2);
});
