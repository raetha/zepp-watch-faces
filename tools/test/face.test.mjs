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

  test(`${face}: lactate threshold is offered from API level 4.4`, async () => {
    const edit = ['steps', 'pai', 'stand', 'lthr', 'heart', 'weather', 'color', 'off'];
    const slots = (r) => r.widgets.filter((w) => w.type === 'WATCHFACE_EDIT_GROUP' && w.props.edit_id < 120);
    const offered = (w) => Array.from(w.props.optional_types, (t) => t.data.id);
    const bound = (r) => r.widgets.filter((w) => w.type === 'TEXT_FONT').map((w) => w.props.type);

    const now = await run(face, scenario(face, 'day', edit));
    for (const w of slots(now)) {
      // only the firmware knows the value, so a turned corner can't show it
      const can = face === 'sextant' || w.props.edit_id === 104;
      for (const id of ['lthr', 'ltpace']) assert.equal(offered(w).includes(id), can, `${w.props.edit_id} ${id}`);
    }
    assert.equal(now.watchface.settings.slots[3], 'lthr');
    assert.ok(bound(now).includes('LTHR'));
    now.taps[3]();
    assert.deepEqual(now.launched, [now.apps.SYSTEM_APP_SPORT_STATUS]);

    const old = await run(face, scenario(face, 'day', edit, { api: 4.2 }));
    for (const [i, w] of slots(old).entries()) {
      assert.deepEqual(offered(w), offered(slots(now)[i]).filter((id) => id !== 'lthr' && id !== 'ltpace'));
      assert.equal(w.props.count, offered(w).length);
      assert.ok(w.props.optional_types.some((t) => t.type === w.props.default_type));
    }
    assert.equal(old.watchface.settings.slots[3], 'steps');   // the slot's default
    assert.ok(!bound(old).includes('LTHR'));
  });

  test(`${face}: its words follow the watch's language, and only the words`, async () => {
    const s = scenario(face, 'day', null, { language: 2 });
    const r = await run(face, s);
    const shown = () => r.live().filter((w) => w.type === 'TEXT').map((w) => w.props.text);
    const words = () => shown().filter((t) => /[A-Z]{3}|[\u4e00-\u9fff]/.test(t));
    const places = () => r.live().filter((w) => w.type === 'TEXT')
      .map(({ props: p }) => [p.x, p.y, p.w, p.h, p.text_size]);
    const condition = () => r.live().find((w) => w.type === 'IMG_LEVEL' && /^desc/.test(w.props.image_array[0])).props.image_array;
    const before = places();
    assert.deepEqual(words(), ['THU', 'OCT', 'THU', 'OCT']);
    for (const [language, date, image] of [[0, ['周四', '10月'], 'sc_5'], [1, ['週四', '10月'], 'tc_5'], [3, ['THU', 'OCT'], '5']]) {
      s.language = language;                 // changed while the face runs: the next minute shows it
      r.fire('TIME', 'onPerMinute');
      assert.deepEqual(words(), [...date, ...date]);
      assert.equal(condition()[5], `desc/color/${image}.png`);
      assert.equal(condition().length, 29);
      assert.deepEqual(places(), before);
    }
    assert.deepEqual(r.errors, []);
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
