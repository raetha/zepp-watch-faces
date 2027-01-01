"""One-off probe faces for the simulator check (never merged): what the firmware offers a face,
and a grid of tap areas, done Zepp's documented way (click) or with @zos/router (router)."""
import json, sys
from pathlib import Path
from PIL import Image
level = sys.argv[1] if len(sys.argv) > 1 else "4.2"
base = json.loads(Path("faces/sextant/app.json").read_text())
PROBE = r'''
const say = (k, v) => { try { console.log(`PROBE ${k}=${String(v).slice(0, 150)}`); } catch (e) {} };
const chunks = (k, a) => { for (let i = 0; i < a.length; i += 8) say(k, a.slice(i, i + 8).join(',')); };
const safe = (k, f) => { try { say(k, f()); } catch (e) { say(k, `ERR ${e}`); } };
export function probe() {
  safe('sys', () => JSON.stringify(device.getSystemInfo()));
  safe('dev', () => JSON.stringify(device.getDeviceInfo()).slice(0, 149));
  safe('dev2', () => JSON.stringify(device.getDeviceInfo()).slice(149, 298));
  safe('g.hmUI', () => typeof hmUI); safe('g.hmSensor', () => typeof hmSensor); safe('g.hmSetting', () => typeof hmSetting);
  safe('g.hmApp', () => typeof hmApp); safe('g.hmFS', () => typeof hmFS); safe('g.timer', () => typeof timer);
  chunks('data_type', Object.keys(ui.data_type));
  safe('router.launchApp', () => typeof router.launchApp);
  chunks('router', Object.keys(router).filter((k) => k.indexOf('SYSTEM_APP') === 0).map((k) => `${k.slice(11)}:${router[k]}`));
  safe('w.IMG_CLICK', () => ui.widget.IMG_CLICK);
  if (typeof hmUI !== 'undefined') { chunks('hmUI.data_type', Object.keys(hmUI.data_type)); safe('hmUI.same', () => hmUI.widget.IMG_CLICK === ui.widget.IMG_CLICK); safe('hmUI.getScene', () => typeof hmUI.getScene); }
  if (typeof hmSetting !== 'undefined') chunks('hmSetting', Object.keys(hmSetting));
  if (typeof hmSensor !== 'undefined') {
    chunks('hmSensor.id', Object.keys(hmSensor.id));
    Object.keys(hmSensor.id).forEach((n) => safe(`old.${n}`, () => { const s = hmSensor.createSensor(hmSensor.id[n]); const o = []; for (const k in s) o.push(k); return o.join(',') || Object.getOwnPropertyNames(Object.getPrototypeOf(s)).join(','); }));
  }
}
'''
def face(name, appid, body):
    d = Path("faces") / name; (d / "watchface").mkdir(parents=True, exist_ok=True)
    a = d / "assets/common.r"; a.mkdir(parents=True, exist_ok=True)
    for f in ("icon.png", "cover.png"): (a / f).write_bytes((Path("faces/sextant/assets/common.r") / f).read_bytes())
    Image.new("RGBA", (54, 58), (255, 255, 255, 1)).save(a / "hit.png")
    j = json.loads(json.dumps(base)); j["app"].update(appId=appid, appName=name); j["i18n"] = {"en-US": {"appName": name}}
    j["permissions"].append("data:os.device.info")
    j["runtime"]["apiVersion"] = {"compatible": level, "target": level, "minVersion": "4.2" if level != "4.2" else level}
    (d / "app.json").write_text(json.dumps(j, indent=1)); (d / "app.js").write_text("App({ globalData: {}, onCreate() {}, onDestroy() {} });\n")
    (d / "watchface/index.js").write_text("import * as ui from '@zos/ui';\nimport * as device from '@zos/device';\nimport * as router from '@zos/router';\n" + PROBE.replace("export function", "function") + body)
TYPES = "STEP DISTANCE CAL FLOOR STAND FAT_BURNING PAI_WEEKLY HEART SPO2 STRESS SLEEP VO2MAX TRAINING_LOAD RECOVERY_TIME WEATHER_CURRENT UVI HUMIDITY AQI ALTITUDE ALTIMETER SUN_CURRENT MOON COMPASS BODY_TEMP THERMOMETER BATTERY PHN HRV READINESS PAI_DAILY".split()
APPS = "STATUS PAI HR SPO2 PRESSURE THERMOMETER SLEEP SPORT_STATUS WEATHER ALTIMETER COMPASS SUN_AND_MOON".split()
GRID = '''
const NAMES = %s;
WatchFace({ onInit() {}, build() {
  const aod = false;
  if (%s) probe();
  NAMES.forEach((n, i) => {
    const x = 72 + (i %% 6) * 56, y = 90 + Math.floor(i / 6) * 60;
    ui.createWidget(ui.widget.FILL_RECT, { x, y, w: 54, h: 58, color: 0x223355, show_level: ui.show_level.ONLY_NORMAL });
    ui.createWidget(ui.widget.TEXT, { x, y: y + 8, w: 54, h: 40, text: n.slice(0, 7), text_size: 14, color: 0xffffff, show_level: ui.show_level.ONLY_NORMAL });
  });
  NAMES.forEach((n, i) => {
    const x = 72 + (i %% 6) * 56, y = 90 + Math.floor(i / 6) * 60;
    %s
  });
}, onDestroy() {} });
'''
face("probe-click", 1129901, GRID % (json.dumps(TYPES), "true", '''
    const type = ui.data_type[n];
    if (type === undefined) { say('notype', n); return; }
    try { ui.createWidget(ui.widget.IMG_CLICK, { x, y, w: 54, h: 58, src: 'hit.png', type, show_level: ui.show_level.ONLY_NORMAL }); } catch (e) { say('click ' + n, `ERR ${e}`); }'''))
face("probe-router", 1129902, GRID % (json.dumps(APPS), "false", '''
    const app = router['SYSTEM_APP_' + n];
    if (app === undefined) { say('noapp', n); return; }
    const w = ui.createWidget(ui.widget.IMG, { x, y, w: 54, h: 58, src: 'hit.png', show_level: ui.show_level.ONLY_NORMAL });
    w.addEventListener(ui.event.CLICK_UP, () => { say('launch', n); try { router.launchApp({ appId: app, native: true }); } catch (e) { say('launch ' + n, `ERR ${e}`); } });'''))
Path("tools/simcheck/names.json").write_text(json.dumps({"probe-click": TYPES, "probe-router": APPS}))

# the 1.0 way: no @zos imports, hmUI as a global, apiVersion 1.0
face("probe-old", 1129903, "")
j = json.loads(Path("faces/probe-old/app.json").read_text())
j["runtime"]["apiVersion"] = {"compatible": "1.0.0", "target": "1.0.1", "minVersion": "1.0.0"}
Path("faces/probe-old/app.json").write_text(json.dumps(j, indent=1))
old = PROBE.replace("export function", "function").replace("device.get", "hmSetting.get").replace("ui.", "hmUI.").replace("router.launchApp", "hmApp.startApp").replace("Object.keys(router).filter((k) => k.indexOf('SYSTEM_APP') === 0).map((k) => `${k.slice(11)}:${router[k]}`)", "Object.keys(hmApp)")
Path("faces/probe-old/watchface/index.js").write_text(old + """
WatchFace({ onInit() {}, build() { console.log('PROBE raw=old face built'); try { probe(); } catch (e) { console.log('PROBE err=' + e); }
  const t = hmUI.createWidget(hmUI.widget.TEXT, { x: 60, y: 200, w: 360, h: 60, text: 'OLD API', text_size: 40, color: 0xffffff });
}, onDestroy() {} });
""")

# are the newer APIs really there
face("probe-50", 1129904, "")
Path("faces/probe-50/watchface/index.js").write_text("""
import * as ui from '@zos/ui'; import * as utils from '@zos/utils'; import * as device from '@zos/device'; import * as inter from '@zos/interaction'; import * as crypto from '@zos/crypto'; import * as storage from '@zos/storage'; import * as settings from '@zos/settings';
const t = (k, f) => { let v; try { v = f(); } catch (e) { v = `ERR ${e}`; } console.log(`PROBE ${k}=${v}`); };
WatchFace({ onInit() {}, build() {
  t('5.0 LIST_VIEW', () => ui.widget.LIST_VIEW); t('5.0 valueToBuffer', () => typeof utils.valueToBuffer); t('5.0 cborEncode', () => typeof utils.cborEncode);
  t('5.0 getDataDiskInfo', () => typeof device.getDataDiskInfo); t('5.0 KEY_MIDDLE', () => inter.KEY_MIDDLE); t('5.0 getRandomValues', () => typeof crypto.getRandomValues); t('5.0 TypedStorage', () => typeof storage.TypedStorage);
  t('5.2 getWearWrist', () => typeof settings.getWearWrist); t('4.2 uuid', () => typeof device.getDeviceInfo().uuid);
  t('4.4 LTHR', () => ui.data_type.LTHR); t('4.4 LTPACE', () => ui.data_type.LTPACE); t('4.2 BIO_CHARGE', () => ui.data_type.BIO_CHARGE); t('4.0 HRV', () => ui.data_type.HRV);
}, onDestroy() {} });
""")
