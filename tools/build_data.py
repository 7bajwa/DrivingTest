"""Build data/questions.json, data/signs.json and the optimised images from the Anki decks.

Run:  python -X utf8 tools/build_data.py <questions.apkg-extracted-dir> <signs.apkg-extracted-dir> <final_deck.csv>
The decks are zip files; extract them first (collection.anki2 + numeric media files + media map).
Needs Pillow with WebP support.
"""
import csv, json, os, re, sqlite3, sys
from difflib import SequenceMatcher
from PIL import Image

QDIR, SDIR, CSV = sys.argv[1], sys.argv[2], sys.argv[3]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.makedirs(f"{ROOT}/img/q", exist_ok=True)
os.makedirs(f"{ROOT}/img/signs", exist_ok=True)


def save_webp(src, dst, max_side, quality=78):
    im = Image.open(src)
    if im.mode in ("RGBA", "LA", "P"):
        im = im.convert("RGBA")
        bg = Image.new("RGB", im.size, "white")
        bg.paste(im, mask=im.split()[-1])
        im = bg
    else:
        im = im.convert("RGB")
    im.thumbnail((max_side, max_side))
    im.save(dst, "WEBP", quality=quality, method=6)


# ---------------------------------------------------------------- questions
qmedia = {v: k for k, v in json.load(open(f"{QDIR}/media", encoding="utf-8")).items()}
TOPICS = [  # first match wins; ids match rules chapters
    ("firstaid", r"first aid|resuscitat|unconscious|bleeding|wound|burn|fracture|shock|recovery position|heart massage|cardiac|breath|injur|casualt|ambulance|medical aid|pulse|artificial respiration|compression|rescue"),
    ("accident", r"accident|collision|warning triangle|injur|damage|insurance record|police.*(call|report)|tow(ing)? (a )?(broken|vehicle)|breakdown"),
    ("points", r"penalty point|points? (system|in)|licen[cs]e (is |will be )?(withdraw|revok|valid)|fine|driving licen|probation|offen[cs]e|transgression|disqualif"),
    ("fitness", r"alcohol|drug|medic|fatigue|tired|drowsi|seat ?belt|child (seat|restraint)|helmet|mobile phone|hands-free|ill\b|illness|promile|permille|breath test"),
    ("lights", r"headlight|dipped|high beam|main beam|fog light|daytime running|indicator|turn signal|hazard (warning )?light|horn|light(s)?\b|lamp|sound signal"),
    ("motorway", r"motorway|expressway|highway|acceleration lane|emergency lane|hard shoulder"),
    ("crossings", r"railway|level crossing|pedestrian crossing|zebra|tram stop|school bus|bus stop|tunnel|crossing"),
    ("vulnerable", r"cyclist|bicycle|moped|motorcycle|pedestrian|scooter|horse|child(ren)?|blind|disabled|handicap"),
    ("parking", r"park(ing)?\b|stopping|standing|stop(?:s)? (the )?vehicle|no stopping|wheel clamp"),
    ("overtaking", r"overtak|passing|lane change|change (of )?lane|reverse|reversing|u-turn|turn(ing)? (around|back)|lane|merge|zip"),
    ("speed", r"speed|km ?/ ?h|stopping distance|braking distance|following distance|safe distance|distance (between|from) .*vehicle"),
    ("documents", r"document|registration|technical (inspection|check)|emission|tyre|tire|tread|vignette|toll|winter|equipment|first-aid kit|fire extinguisher|spare|licence plate|number plate|vehicle (weight|dimension)|trailer|load|cargo|tow"),
    ("vehicle", r"engine|oil|brake|coolant|battery|steering|suspension|fuel|clutch|gear|abs\b|esp\b|airbag|exhaust|warning light|dashboard|pressure"),
    ("safe", r"fog|rain|snow|ice|icy|slippery|wet|aquaplaning|night|dazzl|visibility|curve|bend|downhill|hill|slope|wind|tunnel|economical|ecolog|fuel consumption"),
    ("priority", r"priority|right of way|give way|yield|intersection|crossroad|junction|roundabout|traffic light|police officer|signal|tram|emergency vehicle|special.*vehicle|siren|go first|order"),
]
TRICKY_WORDS = r"\b(not|never|only|always|except|exclusively|at least|at most|more than|less than|no more)\b"
NUM = r"\d+\s?(km|m\b|cm|min|sec|s\b|%|points|years|months|days|kg|t\b|mg|l\b)"


def topic_of(q, opts, has_img):
    text = (q + " " + " ".join(opts)).lower()
    if has_img and re.search(r"traffic sign|sign (means|indicates|is)|this sign|following sign|signs? (below|above)|what (does|do) .* (sign|mark)|road marking|marking", q.lower()):
        return "signs"
    if has_img and re.search(r"order|who|go first|priority|right of way|first|give way|yield|situation|how do you (act|behave|proceed|drive)", q.lower()) and not re.search(r"sign", q.lower()):
        return "situations"
    qlow = q.lower()
    for tid, rx in TOPICS:
        if re.search(rx, qlow):
            return tid
    for tid, rx in TOPICS:
        if re.search(rx, text):
            return tid
    return "general"


def tricky_score(q, opts, topic):
    s = 0
    if topic == "situations":
        s += 2
    if re.search(NUM, " ".join(opts), re.I) or re.search(NUM, q, re.I):
        s += 1
    if re.search(TRICKY_WORDS, " ".join(opts).lower()):
        s += 1
    sims = [SequenceMatcher(None, a, b).ratio() for i, a in enumerate(opts) for b in opts[i + 1:]]
    if sims and sum(sims) / len(sims) > 0.55:
        s += 1
    return s


rows = list(csv.DictReader(open(CSV, encoding="utf-8-sig")))
img_out = {}
questions = []
for r in rows:
    opts = [o for o in (r["option1"], r["option2"], r["option3"], r["option4"]) if o.strip()]
    img = None
    if r["image"]:
        key = r["image"]
        if key not in img_out:
            idx = qmedia[key]
            name = f"{len(img_out):03d}.webp"
            save_webp(f"{QDIR}/{idx}", f"{ROOT}/img/q/{name}", 760)
            img_out[key] = name
        img = img_out[key]
    topic = topic_of(r["question"], opts, bool(img))
    questions.append({
        "n": int(r["pdf_no"]), "id": r["pdf_id"], "q": r["question"].strip(), "o": [o.strip() for o in opts],
        "a": int(r["answer_no"]) - 1, "img": img, "t": topic, "k": tricky_score(r["question"], opts, topic),
    })
json.dump(questions, open(f"{ROOT}/data/questions.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
from collections import Counter
print("questions", len(questions), "images", len(img_out), Counter(q["t"] for q in questions), Counter(q["k"] for q in questions))

# ---------------------------------------------------------------- signs
CATS = [
    ("warning", "A"), ("priority", "P"), ("prohibitory", "B"), ("mandatory", "C"), ("info", "IP"), ("addl", "E"),
]
smedia = json.load(open(f"{SDIR}/media", encoding="utf-8"))
con = sqlite3.connect(f"{SDIR}/collection.anki2")
signs = []
for (flds,) in con.execute("select flds from notes order by id"):
    img, code, cs, en, _cat = flds.split("\x1f")
    idx = re.search(r'src="([^"]+)"', img).group(1)
    code = re.sub(r"^Dopravní značka\s*", "", code).strip()
    m = re.match(r"^([A-Z]{1,2})\s*\d", code)
    pre = m.group(1) if m else None
    cat = {"A": "warning", "P": "priority", "B": "prohibitory", "C": "mandatory", "IP": "info", "E": "addl",
           "IS": "direction", "IJ": "info", "Z": "equipment", "S": "info", "V": "marking", "O": "info"}.get(pre) if pre else None
    low = (cs + " " + en).lower()
    if not cat:
        if re.search(r"čára|šipk|trojúhelník|vodorovn|marking|line|arrows|zebra|přechod|zastavovací|chevron|lane|pruh", low):
            cat = "marking"
        elif re.search(r"směrov(á|ací|ka|ý)|vodicí|sloupek|deska|delineator|guide board|chevron", low) and not re.search(r"tabule|návěst", low):
            cat = "equipment"
        elif re.search(r"tabule|návěst|obec|dálnice|silnice|směr|direction|motorway|village|town|sign", low):
            cat = "direction"
        elif re.search(r"zákaz|no |prohibit|forbid", low):
            cat = "prohibitory"
        elif re.search(r"vzdálenost|začátek|konec|bez časového|distance|start|end of|text|piktogram|parkov|vyhrazen|reserved", low):
            cat = "addl"
        else:
            cat = "info"
    name = f"{len(signs):03d}.webp"
    save_webp(f"{SDIR}/{[k for k, v in smedia.items() if v == idx][0]}", f"{ROOT}/img/signs/{name}", 240, 82)
    signs.append({"c": code, "cs": cs.strip(), "en": en.strip(), "cat": cat, "img": name})
json.dump(signs, open(f"{ROOT}/data/signs.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print("signs", len(signs), Counter(s["cat"] for s in signs))
