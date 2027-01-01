"""Design constants for the Sextant watch face.

Everything the asset generator and the watch-face layout share lives here, so
the PNG assets and the generated JS layout can never drift apart.
"""
import json
import math
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]          # faces/sextant
REPO = ROOT.parents[1]
FONT_DIR = REPO / "fonts"
# A face built from Sextant's generator (Twisted Sextant) sets SEXTANT_FACE_DIR to write
# its own assets and layout; its design/variant.json holds its overrides.
OUT_FACE = Path(os.environ["SEXTANT_FACE_DIR"]) if os.environ.get("SEXTANT_FACE_DIR") else ROOT
ASSET_DIR = OUT_FACE / "assets" / "common.r"
LAYOUT_JS = OUT_FACE / "watchface" / "layout.generated.js"

# ----------------------------------------------------------------------------- screen
W = 480
C = W / 2

# ----------------------------------------------------------------------------- centre band
BAND_T, BAND_B = 160, 320                 # flat top / bottom edge of the band: exactly 1/3 of the height
BEND = (108, 372)                         # band edges are flat between these x, then flare
BAND_FLARE_SLOPE = math.tan(math.radians(10.85))   # flare solved so all six gauges are equal (19 ticks)

# separators inside the band (flared, same slope as the panel dividers)
SEP_X = (100, 380)                        # just outside the band's bends, to give the time room
SEP_INSET = 16                            # from band edge to separator end
SEP_FLARE_RUN = 30                        # vertical extent of each flared end

# ----------------------------------------------------------------------------- panel dividers
DIV_X = (186, 294)                        # vertical part of the dividers
ELBOW_Y = 110                             # complication layout reference (corner value tops sit here)
RIM_ANGLE = 248.5                         # top-left divider heads for this rim angle (PIL deg): centred
                                          #   in the gap between the gauges' end ticks
DIV_START_GAP = 12                        # dividers stop this far from the band edge

# ----------------------------------------------------------------------------- outer ring
RING_R = 233                              # outer edge of the gauge ticks
TICK_MINOR, TICK_MAJOR = 6, 10            # tick lengths (inward from RING_R)
TICK_STEP = 2                             # degrees between ticks
TICK_MAJOR_EVERY = 10                     # a long tick every N degrees
SEG_GAP = 3.25                            # degrees of empty ring at each end of a gauge
GAUGE_TRACK_R = 230                       # radius used to find where edges meet the ring

# ----------------------------------------------------------------------------- glances
GLANCE_SIZE = 22
GLANCES = ["disconnect", "dnd", "alarm", "lock"]

# ----------------------------------------------------------------------------- type
TIME_SIDE_GAP = 12                        # time size is solved so its widest value sits this far from each separator
# Layout: date left of the time, the time and condition text in the band, six
# complications (top-middle defaults to weather), and the status icons in pairs at the band
# in the top- and bottom-middle sections. Time and text are Roboto Condensed.
SECTION_GAP = 10                          # band edge -> status-icon pair
GLANCE_SECTIONS = (["alarm", "dnd"], ["disconnect", "lock"])   # top pair, bottom pair
GLANCE_PAIR_GAP = 14                      # gap between the two icons of a pair
RULE_FLAT = 64                            # rule between each pair and its metric: flat middle,
RULE_END_GAP = 6                          #   ends bent towards the rim (aimed at the divider
                                          #   elbows), stopping this far from the dividers
BRASS_FLOOR = 0.18                        # brass gradients (band edges, separators) keep at least
                                          #   this share of brass at their ends
# face options (Twisted Sextant sets these in its design/variant.json)
TURN_CORNERS = False                      # corner values run along their gauges, at the rim, with
                                          #   the icon inward (the top/bottom-middle layout turned)
DIAG_AT_GAUGE_MID = False                 # diagonal markers at the corner gauges' mid-points (43.5 deg)
                                          #   instead of 45.5, so they point at turned values
AOD_STROKE = 2.0                          # always-on outline digits (Zepp: at least 2px)
TIME_PX = None                            # (solved by the generator; tabular cells)
VALUE_PX = 40                             # complication values (Roboto Condensed Regular)
UNIT_PX = 22                              # Zepp's minimum text size
DATE_SMALL_PX, DATE_DAY_PX = 32, 42
BATTERY_VALUE_PX = 40
DESC_PX = 22
ICON_PX = 32
ICON_GAP = 10                             # icon box <-> value box
VISIBLE_ICON_GAP = 13.5                   # the same gap measured on the drawings (icons sit ~3.5px inside their box)
LINE_W = 3                                # dividers, separators, band edges (2 was too faint on the watch)
BATTERY_ICON_PX = 34

# ----------------------------------------------------------------------------- colours
def hexrgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))

METRICS = {
    # id: (title, colour, has_progress)
    "steps":    ("Steps",          "#3DDC84", True),
    "heart":    ("Heart rate",     "#FF4D5E", False),
    "distance": ("Distance",       "#3DA5FF", False),
    "calories": ("Calories",       "#FF8A3D", True),
    "floors":   ("Floors climbed", "#9D8CFF", True),
    "pai":      ("PAI",            "#2EE6C5", True),
    "stand":    ("Stand",          "#7FD1FF", True),
    "fatburn":  ("Fat burning",    "#FF7043", True),
    "spo2":     ("Blood oxygen",   "#FF6B8B", False),
    "stress":   ("Stress",         "#FFB13D", False),
    "uvi":      ("UV index",       "#D17BFF", False),
    "humidity": ("Humidity",       "#4FC3F7", False),
    "aqi":      ("Air quality",    "#A0D468", False),
    "sun":      ("Sunrise/sunset", "#FFC23D", False),
    "weather":  ("Weather",        "#8AB4F8", False),
    "resting":  ("Resting heart rate", "#FF8A95", False),
    "sleep":    ("Sleep",          "#8C9EFF", True),
    "sleepscore": ("Sleep score",  "#B39DFF", True),
    "bodytemp": ("Body temperature", "#FF9E80", False),
    "vo2max":   ("VO2 max",        "#4DD0E1", False),
    "trainload": ("Training load", "#FFD54F", False),
    "recovery": ("Recovery time",  "#81C784", False),
    "lthr":     ("Threshold HR",   "#F48FB1", False),
    "ltpace":   ("Threshold pace", "#DCE775", False),
    "altitude": ("Altitude",       "#BCAAA4", False),
    "pressure": ("Air pressure",   "#90A4AE", False),
    "compass":  ("Compass",        "#E6C27A", False),
    "moon":     ("Moon phase",     "#E8E2C4", False),
    "forecast": ("Today's forecast", "#8AB4F8", False),
}
# editor titles in Simplified and Traditional Chinese (Zepp asks for English, SC and TC)
TITLES_ZH = {
    "steps": ("步数", "步數"), "distance": ("距离", "距離"), "calories": ("卡路里", "卡路里"),
    "floors": ("爬楼", "爬樓"), "stand": ("站立", "站立"), "fatburn": ("燃脂", "燃脂"), "pai": ("PAI", "PAI"),
    "heart": ("心率", "心率"), "resting": ("静息心率", "靜息心率"), "spo2": ("血氧", "血氧"),
    "stress": ("压力", "壓力"), "bodytemp": ("体温", "體溫"), "sleep": ("睡眠", "睡眠"),
    "sleepscore": ("睡眠评分", "睡眠評分"), "vo2max": ("最大摄氧量", "最大攝氧量"),
    "trainload": ("训练负荷", "訓練負荷"), "recovery": ("恢复时间", "恢復時間"),
    "lthr": ("乳酸阈心率", "乳酸閾心率"), "ltpace": ("乳酸阈配速", "乳酸閾配速"), "weather": ("天气", "天氣"),
    "forecast": ("今日预报", "今日預報"), "uvi": ("紫外线", "紫外線"), "humidity": ("湿度", "濕度"),
    "aqi": ("空气质量", "空氣品質"), "altitude": ("海拔", "海拔"), "pressure": ("气压", "氣壓"),
    "compass": ("指南针", "指南針"), "sun": ("日出日落", "日出日落"), "moon": ("月相", "月相"),
}
# small unit letters some metrics draw after their value (in the metric's colour)
UNIT_CHARS = {"distance": "kmi", "recovery": "h", "altitude": "mft", "pressure": "hPa", "compass": "NESW"}
DEFAULT_SLOTS = ["calories", "heart", "distance", "steps", "stand", "weather"]   # TL, TR, BL, BM, BR, TM
EDIT_METRICS = None                       # metrics the editable slots offer (None: all)
FIXED_SLOTS = {}                          # {slot index: metric} for slots that aren't editable
DEMO_VALUES = None                        # mock-ups only: {metric: {"text", "unit", "progress", "icon"}}
                                          #   shown instead of sensor readings the emulator can't feed

THEMES = {
    "color": dict(
        text=(244, 246, 248), muted=(150, 160, 172), accent=(214, 172, 96),
        desc=(255, 214, 120), divider=(52, 59, 68),
        band=((20, 34, 58), (8, 13, 24)), glow_lo=(20, 24, 30),
        time=((236, 205, 140), (196, 150, 72)),          # brass gradient (top -> bottom)
        aod_time=(214, 176, 112), aod_text=(180, 186, 194),
        dim_factor=0.30,
    ),
    "mono": dict(
        text=(244, 246, 248), muted=(150, 156, 164), accent=(206, 210, 216),
        desc=(220, 224, 230), divider=(58, 62, 68),
        band=((30, 32, 36), (10, 11, 13)), glow_lo=(22, 24, 26),
        time=((255, 255, 255), (196, 204, 214)),
        aod_time=(210, 214, 220), aod_text=(170, 174, 180),
        dim_factor=0.30, metric=(236, 238, 240), muted_icon=(120, 124, 130),
    ),
    "night": dict(
        # each red is the dimmest that stays readable: 4.5:1 on black for text under 24px
        # (condition, units), 3:1 for the larger date and always-on text
        text=(232, 44, 26), muted=(174, 33, 20), accent=(205, 38, 22),
        desc=(224, 42, 25), divider=(60, 10, 6),
        band=None, glow_lo=(16, 3, 2),                  # no band fill: pure black for night vision
        time=((240, 52, 30), (190, 34, 20)),
        aod_time=(190, 34, 20), aod_text=(175, 30, 19),
        dim_factor=0.28, metric=(225, 41, 24), muted_icon=(120, 22, 12),
    ),
}

BATTERY_COLORS = {"high": "#3DDC84", "mid": "#FFB03D", "low": "#FF4D5E"}

# weather condition index (Zepp OS) -> (icon kind, description)
# The words are Zepp's own, so that none names a neighbouring condition: the table in
# zepp-health/zeppos-docs, docs/reference/device-app-api/newAPI/sensor/Weather.mdx. Shortened:
# 7 and 8 (Moderate Rain, Moderate Snow), 12 (Rain and Snow), 14 (Hazy), and the night ones.
# 28 is Zepp's "Sunny Nighttime". Widest: 18, 227px of the 260px box.
WEATHER = [
    ("partly_day", "CLOUDY"),             # 0
    ("shower", "SHOWERS"),                # 1
    ("snow_light", "SNOW SHOWERS"),       # 2
    ("sunny", "SUNNY"),                   # 3
    ("overcast", "OVERCAST"),             # 4
    ("rain_light", "LIGHT RAIN"),         # 5
    ("snow_light", "LIGHT SNOW"),         # 6
    ("rain", "RAIN"),                     # 7
    ("snow", "SNOW"),                     # 8
    ("snow_heavy", "HEAVY SNOW"),         # 9
    ("rain_heavy", "HEAVY RAIN"),         # 10
    ("dust", "SANDSTORM"),                # 11
    ("sleet", "SLEET"),                   # 12
    ("fog", "FOG"),                       # 13
    ("fog", "HAZE"),                      # 14
    ("thunder", "T-STORMS"),              # 15
    ("snow_heavy", "SNOWSTORM"),          # 16
    ("dust", "FLOATING DUST"),            # 17
    ("rain_heavy", "VERY HEAVY RAINSTORM"),  # 18
    ("hail", "RAIN & HAIL"),              # 19
    ("thunder", "T-STORMS & HAIL"),       # 20
    ("rain_heavy", "HEAVY RAINSTORM"),    # 21
    ("dust", "DUST"),                     # 22
    ("dust", "HEAVY SANDSTORM"),          # 23
    ("rain_heavy", "RAINSTORM"),          # 24
    ("unknown", ""),                      # 25
    ("partly_night", "CLOUDY"),           # 26
    ("shower", "SHOWERS"),                # 27
    ("clear_night", "CLEAR"),             # 28
]


# ----------------------------------------------------------------------------- Chinese
# The face's own words in Simplified ("sc") and Traditional ("tc") Chinese, shown when the watch
# is set to either; every other language gets English. The layout is the same in all three: only
# the size of the Chinese characters is set here. Every character has to be in
# fonts/NotoSans*-subset.ttf (docs/development.md -> "Chinese words").
DATE_ZH_PX = 28                           # weekday and month characters, beside 32px digits
DESC_ZH_PX = 22                           # condition text (Zepp's minimum text size)
DATE_WORDS = {
    "en": dict(weekdays=["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"],
               months=["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"]),
    "sc": dict(weekdays=["周" + d for d in "一二三四五六日"], months=[f"{m}月" for m in range(1, 13)]),
    "tc": dict(weekdays=["週" + d for d in "一二三四五六日"], months=[f"{m}月" for m in range(1, 13)]),
}
# Zepp's own words (the Chinese edition of the table above), by condition index like WEATHER.
# As in English, 25 (unknown) is blank and the night ones drop "at night".
WEATHER_ZH = {
    "sc": ["多云", "阵雨", "阵雪", "晴", "阴", "小雨", "小雪", "中雨", "中雪", "大雪", "大雨", "沙尘暴", "雨夹雪", "雾", "霾",
           "雷阵雨", "暴雪", "浮尘", "特大暴雨", "雨加冰雹", "雷阵雨伴有冰雹", "大暴雨", "扬尘", "强沙尘暴", "暴雨", "",
           "多云", "阵雨", "晴"],
    "tc": ["多雲", "陣雨", "陣雪", "晴", "陰", "小雨", "小雪", "中雨", "中雪", "大雪", "大雨", "沙塵暴", "雨夾雪", "霧", "霾",
           "雷陣雨", "暴雪", "浮塵", "特大暴雨", "雨加冰雹", "雷陣雨伴有冰雹", "大暴雨", "揚塵", "強沙塵暴", "暴雨", "",
           "多雲", "陣雨", "晴"],
}
# labels drawn on the editor's theme and night-mode boxes
EDIT_LABELS = {
    "en": dict(color="COLOR", mono="MONO", auto="NIGHT MODE: AUTO", off="NIGHT MODE: OFF"),
    "sc": dict(color="彩色", mono="单色", auto="夜间模式：自动", off="夜间模式：关"),
    "tc": dict(color="彩色", mono="單色", auto="夜間模式：自動", off="夜間模式：關"),
}


# ----------------------------------------------------------------------------- overrides
# SEXTANT_OVERRIDES='{"VALUE_PX": 42}' python3 design/generate.py
# builds a variant without editing this file (used for side-by-side mock-ups).
for _k, _v in json.loads(os.environ.get("SEXTANT_OVERRIDES", "{}")).items():
    if _k not in globals():
        raise KeyError(f"unknown override {_k}")
    globals()[_k] = _v
# derived values follow any overridden band edges
BAND_IN = (BAND_T + 1, BAND_B - 1)         # inner edges of the 2px edge lines
MID = (BAND_T + BAND_B) / 2

