#!/usr/bin/env node
/**
 * Offline test harness: runs watchface/index.js against stubbed Zepp OS modules
 * (@zos/ui, @zos/sensor, @zos/settings, @zos/utils and the WatchFace global).
 *
 * It catches runtime errors and missing assets without a watch. runFace() returns the live
 * widget tree, which drives the scenario checks (run_scenarios.mjs), the tests
 * (tools/test/) and tools/preview.py's quick renders. From a shell, it prints the tree:
 *
 *   node tools/harness/harness.mjs faces/<face> faces/<face>/scenarios/day.json > widgets.json
 */
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const enumOf = (names) => Object.fromEntries(names.map((n, i) => [n, i + 1]));
const WIDGET = enumOf(['IMG', 'TEXT', 'TEXT_FONT', 'FILL_RECT', 'ARC_PROGRESS', 'IMG_TIME', 'IMG_STATUS', 'IMG_LEVEL', 'WATCHFACE_EDIT_GROUP', 'WIDGET_DELEGATE', 'GROUP']);
const WIDGET_NAME = Object.fromEntries(Object.entries(WIDGET).map(([k, v]) => [v, k]));
const PROP = enumOf(['TEXT', 'SRC', 'VISIBLE', 'MORE', 'CURRENT_TYPE', 'COLOR', 'ANGLE']);
const DATA_TYPES = ['STEP', 'CAL', 'HEART', 'DISTANCE', 'FLOOR', 'STAND', 'FAT_BURNING', 'SPO2', 'STRESS', 'UVI',
  'HUMIDITY', 'AQI', 'PAI_WEEKLY', 'WEATHER_CURRENT', 'BATTERY', 'LTHR', 'LTPACE'];
const NEWER_TYPES = { LTHR: 4.4, LTPACE: 4.4 };   // the API level a data type came with, above the faces' 4.2

// resolve `import ... from '@zos/<name>'` to the stubs below
const zosPlugin = {
  name: 'zos',
  setup(b) {
    b.onResolve({ filter: /^@zos\// }, (args) => ({ path: args.path.slice(5), namespace: 'zos' }));
    b.onLoad({ filter: /.*/, namespace: 'zos' }, (args) => ({ contents: `module.exports = globalThis.__zos[${JSON.stringify(args.path)}];`, loader: 'js' }));
  },
};

const bundles = {};
function bundle(faceDir) {
  bundles[faceDir] ||= build({
    entryPoints: [path.join(faceDir, 'watchface/index.js')],
    bundle: true, format: 'iife', write: false, target: 'es2019', logLevel: 'silent', plugins: [zosPlugin],
  }).then((out) => out.outputFiles[0].text);
  return bundles[faceDir];
}

/**
 * Build a face in a scenario and run one minute tick. Returns, among others, `widgets` (the
 * live tree as plain data), `errors`, `listeners` (the sensor events it registered for),
 * `fire(sensor, event)` (calls them), `taps` (its tap areas), `launched` (the system apps it
 * opened) and `calls.setProperty` (how many property changes it made).
 */
export async function runFace(face, scenario) {
  const FACE = path.resolve(REPO, face);
  const ASSETS = path.join(FACE, 'assets/common.r');
  const widgets = [];
  const errors = [];
  const launched = [];
  const handlers = new Map();
  const calls = { setProperty: 0 };
  let editCounter = 0;

  function makeWidget(type, props) {
    const w = { id: widgets.length, type: WIDGET_NAME[type], props: { ...props }, alive: true, visible: true };
    widgets.push(w);
    for (const key of ['src']) checkAsset(w.props[key], w);
    for (const key of ['hour_array', 'minute_array', 'image_array']) (w.props[key] || []).forEach((p) => checkAsset(p, w));
    for (const key of ['select_image', 'un_select_image', 'tips_BG']) checkAsset(w.props[key], w);
    (w.props.optional_types || []).forEach((t) => checkAsset(t.preview, w));
    if (w.props.font) checkAsset(w.props.font, w);
    return {
      setProperty(prop, value) {
        calls.setProperty += 1;
        if (!w.alive) errors.push(`setProperty on a deleted ${w.type} #${w.id}`);
        if (prop === PROP.TEXT) w.props.text = value;
        else if (prop === PROP.SRC) { w.props.src = value; checkAsset(value, w); }
        else if (prop === PROP.VISIBLE) w.visible = !!value;
        else if (prop === PROP.MORE) Object.assign(w.props, value);
        else if (prop === PROP.COLOR) w.props.color = value;
        else if (prop === PROP.ANGLE) w.props.angle = value;
        else errors.push(`unknown setProperty ${prop}`);
      },
      addEventListener(ev, fn) { handlers.set(w, { ...handlers.get(w), [ev]: fn }); },
      getProperty(prop) {
        if (prop === PROP.CURRENT_TYPE) {
          const pick = (scenario.edit || [])[editCounter++];
          const types = w.props.optional_types;
          const t = types.find((x) => x.data.id === pick) || types.find((x) => x.type === w.props.default_type);
          return t.type;
        }
        return undefined;
      },
      _w: w,
    };
  }

  function checkAsset(rel, w) {
    if (!rel) return;
    if (!fs.existsSync(path.join(ASSETS, rel))) errors.push(`missing asset "${rel}" (widget ${w.type} #${w.id})`);
  }

  const S = scenario.sensors || {};
  const listeners = [];
  // @zos/sensor: one class per sensor, with the methods and events the real one has
  // (@zeppos/device-types, and the firmware where the two differ), reading the scenario's data
  function sensorClass(name, events, methods) {
    return class {
      constructor() {
        Object.entries(methods(S[name] || {})).forEach(([k, f]) => { this[k] = f; });
        events.forEach((ev) => {
          this[ev] = (fn) => listeners.push({ name, ev, fn });
          if (name === 'TIME') return;   // the clock's events can't be unregistered
          this[ev.replace(/^on/, 'off')] = (fn) => {
            const i = listeners.findIndex((l) => l.name === name && l.ev === ev && l.fn === fn);
            if (i >= 0) listeners.splice(i, 1);
          };
        });
      }
    };
  }
  const CHANGE = ['onChange'];
  const progress = (d) => ({ getCurrent: () => d.current || 0, getTarget: () => d.target || 0 });
  const compass = { running: 0 };
  const sensorModule = {
    Time: sensorClass('TIME', ['onPerMinute'], (d) => ({
      getHours: () => d.hour || 0, getMinutes: () => d.minute || 0, getDate: () => d.day || 1,
      getMonth: () => d.month || 1, getDay: () => d.week || 1,
      getTime: () => Date.UTC(2026, (d.month || 1) - 1, d.day || 1, d.hour || 0, d.minute || 0),
    })),
    Battery: sensorClass('BATTERY', CHANGE, (d) => ({ getCurrent: () => d.current || 0 })),
    Step: sensorClass('STEP', CHANGE, progress),
    Calorie: sensorClass('CALORIE', CHANGE, progress),
    HeartRate: sensorClass('HEART', ['onLastChange', 'onCurrentChange', 'onRestingChange'], (d) => ({
      getLast: () => d.last || 0, getCurrent: () => d.last || 0, getResting: () => d.resting || 0,
    })),
    Distance: sensorClass('DISTANCE', CHANGE, (d) => ({ getCurrent: () => d.current || 0 })),
    Pai: sensorClass('PAI', [], (d) => ({ getTotal: () => d.totalpai || 0, getToday: () => 0 })),
    Stand: sensorClass('STAND', CHANGE, progress),
    FatBurning: sensorClass('FAT_BURNING', CHANGE, progress),
    BloodOxygen: sensorClass('SPO2', CHANGE, (d) => ({
      getCurrent: () => ({ value: d.value || 0, time: d.time || 0, retCode: d.value ? 2 : 0 }), getLastFewHour: () => d.history || [],
    })),
    Stress: sensorClass('STRESS', CHANGE, (d) => ({ getCurrent: () => ({ value: d.value || 0 }) })),
    Sleep: sensorClass('SLEEP', [], (d) => ({ updateInfo: () => {}, getInfo: () => ({ totalTime: d.total || 0, score: d.score || 0 }) })),
    Workout: sensorClass('WORKOUT', [], (d) => ({ getStatus: () => ({ vo2Max: d.vo2max || 0, trainingLoad: d.load || 0, fullRecoveryTime: d.recovery || 0 }) })),
    Barometer: sensorClass('BAROMETER', CHANGE, (d) => ({ getAltitude: () => d.altitude, getAirPressure: () => d.pressure || 0 })),
    // as on a watch: `value` where the typings say `current`, in hundredths of a °C
    BodyTemperature: sensorClass('BODY_TEMP', [], (d) => ({
      getCurrent: () => ({ value: d.value || 0, time: 0 }), getToday: () => d.today || new Array(288).fill(-1000),
    })),
    Compass: sensorClass('COMPASS', CHANGE, (d) => ({
      start() { compass.running += 1; }, stop() { compass.running -= 1; },
      getDirectionAngle: () => (d.angle === undefined ? 'INVALID' : d.angle),
    })),
    Weather: sensorClass('WEATHER', [], (d) => ({
      getForecast: () => d.forecast || { cityName: '', forecastData: { count: 0, data: [] }, tideData: { count: 0, data: [] } },
    })),
  };

  let watchface = null;
  const zos = {
    ui: {
      widget: WIDGET,
      prop: PROP,
      align: enumOf(['TOP', 'BOTTOM', 'LEFT', 'RIGHT', 'CENTER_H', 'CENTER_V']),
      show_level: { ONLY_NORMAL: 1, ONLY_AOD: 2, ONLY_EDIT: 4 },
      system_status: enumOf(['DISCONNECT', 'DISTURB', 'CLOCK', 'LOCK']),
      // scenario.api: the watch's API level (default: the newest)
      data_type: enumOf(DATA_TYPES.filter((t) => !(NEWER_TYPES[t] > scenario.api))),
      event: enumOf(['CLICK_DOWN', 'CLICK_UP', 'MOVE']),
      createWidget: makeWidget,
      deleteWidget(handle) { handle._w.alive = false; },
    },
    sensor: sensorModule,
    settings: {
      TIME_FORMAT_12: 0, TIME_FORMAT_24: 1, DISTANCE_UNIT_METRIC: 0, DISTANCE_UNIT_IMPERIAL: 1,
      TEMPERATURE_UNIT_CENTIGRADE: 0, TEMPERATURE_UNIT_FAHRENHEIT: 1,
      getTemperatureUnit: () => (scenario.imperial ? 1 : 0),
      getSleepTarget: () => 480,
      getLanguage: () => (scenario.language === undefined ? 2 : scenario.language),   // 0 zh-CN, 1 zh-TW, 2 en-US
      getTimeFormat: () => (scenario.is12h ? 0 : 1),
      getDistanceUnit: () => (scenario.imperial ? 1 : 0),
    },
    utils: { px: (v) => v },
    app: { getScene: () => (scenario.aod ? 2 : 1), SCENE_AOD: 2 },   // scenario.aod: the always-on copy
    router: {
      launchApp: ({ appId }) => { launched.push(appId); },
      ...Object.fromEntries(['STATUS', 'HR', 'WEATHER', 'PAI', 'SPO2', 'PRESSURE', 'THERMOMETER', 'SLEEP', 'SPORT_STATUS', 'ALTIMETER',
        'COMPASS', 'SUN_AND_MOON'].map((n, i) => [`SYSTEM_APP_${n}`, i + 1])),
    },
  };
  const clock = { now: Date.UTC(2026, 9, 15) };   // what Date.now() says; a test moves it on
  const context = {
    console,
    Date: Object.assign(function () {}, { UTC: Date.UTC, now: () => clock.now }),
    WatchFace: (def) => { watchface = def; },
    __zos: zos,
  };
  context.globalThis = context;

  vm.createContext(context);
  vm.runInContext(await bundle(FACE), context, { filename: 'watchface.js' });
  if (!watchface) throw new Error('WatchFace() was never called');
  watchface.build();
  const fire = (name, ev) => [...listeners].filter((l) => l.name === name && l.ev === ev).map((l) => l.fn()).length;
  // simulate a later minute tick so theme switching + updates run again
  fire('TIME', 'onPerMinute');

  const dataTypeName = Object.fromEntries(Object.entries(zos.ui.data_type).map(([k, v]) => [v, k]));
  const alive = widgets.filter((w) => w.alive);
  const live = alive.filter((w) => w.type !== 'WIDGET_DELEGATE').map((w) => ({
    ...w, props: { ...w.props, type: w.props.type && w.type !== 'WATCHFACE_EDIT_GROUP' ? dataTypeName[w.props.type] : w.props.type },
  }));
  const tap = (w, point, ms = 0) => {
    const h = handlers.get(w) || {};
    if (h[zos.ui.event.CLICK_DOWN]) h[zos.ui.event.CLICK_DOWN](point);
    clock.now += ms;
    if (h[zos.ui.event.CLICK_UP]) h[zos.ui.event.CLICK_UP](point);
  };
  return {
    errors, widgets: live, live: () => widgets.filter((w) => w.alive), listeners, launched, calls, compass, watchface, fire, clock,
    delegate: alive.find((w) => w.type === 'WIDGET_DELEGATE').props,
    /** Tap (press for ms) the complication areas, in slot order. */
    taps: alive.filter((w) => handlers.has(w)).map((w) => (point = { x: w.props.x, y: w.props.y }, ms = 0) => tap(w, point, ms)),
    apps: zos.router,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { errors, widgets } = await runFace(process.argv[2], JSON.parse(fs.readFileSync(process.argv[3], 'utf8')));
  process.stdout.write(JSON.stringify({ errors, widgets }, null, 1));
  if (errors.length) {
    console.error(errors.join('\n'));
    process.exitCode = 1;
  }
}
