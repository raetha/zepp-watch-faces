# copies of the faces with lactate threshold in the slots, and a log of what the editor offers
mk() { # name face slots-json
  cp -r "faces/$2" "faces/$1"
  python3 - "$1" "$3" <<'PY'
import json, re, sys
p = f"faces/{sys.argv[1]}/watchface/layout.generated.js"; s = open(p).read()
s, n = re.subn(r'"default_slots": \[[^\]]*\]', '"default_slots": ' + sys.argv[2], s); assert n == 1; open(p, "w").write(s)
PY
}
python3 - <<'PY'
p = "faces/sextant/watchface/sextant.js"; s = open(p).read()
a = "  const FIXED = L.fixed_slots || {};\n"; assert s.count(a) == 1
s = s.replace(a, a + r'''  const P = (k, f) => { let v; try { v = f(); } catch (e) { v = `ERR ${e}`; } console.log(`PROBE ${k}=${v}`); };
  P('offered', () => `${SLOT_TYPES.length} ${SLOT_TYPES.slice(14, 21).map((t) => t.data.id)}`);
  P('turned', () => `${SLOT_TYPES.filter(TURNS).length}`);
  P('LT', () => `${hmUI.data_type.LTHR} ${hmUI.data_type.LTPACE}`);
  P('check', () => typeof hmUI.checkDataType);
  ['LTHR', 'LTPACE', 'AQI', 'STEP'].forEach((n) => P(`check ${n}`, () => hmUI.checkDataType(hmUI.data_type[n])));
'''); open(p, "w").write(s)
PY
mk lt-a sextant '["lthr", "ltpace", "steps", "lthr", "ltpace", "weather"]'
mk lt-b twisted-sextant '["calories", "heart", "distance", "lthr", "stand", "weather"]'
mk lt-c twisted-sextant '["calories", "heart", "distance", "ltpace", "stand", "weather"]'
# copies borrow sextant.js by relative path, so they get the probe too
sed -i "s#'./sextant'#'../../sextant/watchface/sextant'#" faces/lt-a/watchface/index.js
