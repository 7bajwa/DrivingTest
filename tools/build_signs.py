"""Build data/signs.json and the optimised sign images from the Anki signs deck.

Run:  python -X utf8 tools/build_signs.py <signs.apkg-extracted-dir>
The deck is a zip file; extract it first (collection.anki2 + numeric media files + media map).
Needs Pillow with WebP support.
"""
import json, os, re, sqlite3, sys
from collections import Counter
from PIL import Image

SDIR = sys.argv[1]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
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
