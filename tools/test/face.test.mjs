// How the faces' code behaves over time: what it listens to, redraws and opens.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { runFace } from '../harness/harness.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const FACES = ['sextant', 'twisted-sextant'];
const scenario = (face, name, edit, extra = {}) => {
  const s = JSON.parse(fs.readFileSync(path.join(REPO, 'faces', face, 'scenarios', `${name}.json`), 'utf8'));
  // Twisted Sextant's top slot isn't editable, so its editor has one group fewer
  if (edit) s.edit = face === 'sextant' ? edit : edit.filter((_, i) => i !== 5);
  return { ...s, ...extra };
};
const run = async (face, s) => {
  const r = await runFace(`faces/${face}`, s);
  assert.deepEqual(r.errors, []);
  return r;
};
const events = (r) => r.listeners.map((l) => `${l.name}.${l.ev}`).sort();

for (const face of FACES) {
  test(`${face}: heart rate updates as it's measured, wherever its slot is`, async () => {
    for (const edit of [['heart', 'resting'], ['resting', 'heart']]) {
      const r = await run(face, scenario(face, 'new1', [...edit, 'steps', 'pai', 'stand', 'weather', 'color', 'off']));
      assert.ok(events(r).includes('HEART.onLastChange'), edit.join(' then '));
    }
  });

  test(`${face}: a refresh with nothing new redraws nothing`, async () => {
    const r = await run(face, scenario(face, 'day'));
    r.calls.setProperty = 0;
    r.clock.now += 60000;
    assert.ok(r.fire('STEP', 'onChange') > 0);
    r.fire('TIME', 'onPerMinute');
    assert.equal(r.calls.setProperty, 0);
  });

  test(`${face}: at most one refresh a second`, async () => {
    const s = scenario(face, 'day');
    const r = await run(face, s);
    r.clock.now += 5000;
    s.sensors.STEP.current = 12487;
    r.fire('STEP', 'onChange');
    const first = r.calls.setProperty;
    s.sensors.STEP.current = 12488;
    r.clock.now += 999;
    r.fire('STEP', 'onChange');
    assert.equal(r.calls.setProperty, first);
    r.clock.now += 1;
    r.fire('STEP', 'onChange');
    assert.ok(r.calls.setProperty > first);
  });

  test(`${face}: the always-on screen only follows the clock`, async () => {
    const r = await run(face, scenario(face, 'aod', ['compass', 'heart', 'altitude', 'steps', 'stand', 'weather', 'color', 'off']));
    assert.deepEqual(events(r), ['TIME.onPerMinute']);
    r.watchface.onDestroy();
    assert.equal(r.compass.running, 0);   // it neither starts the compass nor stops the normal screen's
  });

  test(`${face}: the compass runs only while the face is on screen`, async () => {
    const r = await run(face, scenario(face, 'new2', ['compass', 'heart', 'altitude', 'steps', 'stand', 'weather', 'color', 'off']));
    assert.equal(r.compass.running, 1);
    r.delegate.pause_call();
    assert.equal(r.compass.running, 0);
    r.delegate.resume_call();
    assert.equal(r.compass.running, 1);
  });

  test(`${face}: leaving the face stops listening`, async () => {
    const r = await run(face, scenario(face, 'day'));
    assert.ok(r.listeners.length > 3);
    r.watchface.onDestroy();
    assert.deepEqual(events(r), ['TIME.onPerMinute']);   // the clock's can't be unregistered
  });

  test(`${face}: a quick, still tap opens the complication's app`, async () => {
    const r = await run(face, scenario(face, 'day'));
    const [topLeft, topRight] = r.taps;
    topLeft();
    topRight();
    assert.deepEqual(r.launched, [r.apps.SYSTEM_APP_STATUS, r.apps.SYSTEM_APP_HR]);
    topLeft({ x: 100, y: 100 }, 700);   // a long press
    assert.equal(r.launched.length, 2);
  });

  test(`${face}: blood oxygen and body temperature show, and open their apps`, async () => {
    const s = scenario(face, 'day', ['spo2', 'bodytemp', 'steps', 'pai', 'stand', 'weather', 'color', 'off']);
    s.sensors.SPO2 = { value: 96, time: 1, history: [{ spo2: 93, time: 2 }] };
    s.sensors.BODY_TEMP = { value: 3640 };
    const r = await run(face, s);
    assert.deepEqual([0, 1].map((i) => r.watchface.dyn.slots[i].shown), ['93%|', '36.4°|']);
    r.taps[0]();
    r.taps[1]();
    assert.deepEqual(r.launched, [r.apps.SYSTEM_APP_SPO2, r.apps.SYSTEM_APP_THERMOMETER]);
  });

  test(`${face}: sunset switches to night, once`, async () => {
    const s = scenario(face, 'day');
    const r = await run(face, s);
    Object.assign(s.sensors.TIME, { hour: 18, minute: 21 });
    r.fire('TIME', 'onPerMinute');
    assert.equal(r.watchface.theme, 'night');
    const after = r.calls.setProperty;
    r.fire('TIME', 'onPerMinute');
    assert.equal(r.calls.setProperty, after);
    assert.deepEqual(r.errors, []);
  });
}
