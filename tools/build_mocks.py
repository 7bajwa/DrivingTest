"""Generate data/mocks.json from the e-test bank: exam format, ready-made mocks, tricky set and rule-chapter topics.

Run:  python -X utf8 tools/build_mocks.py
Each mock is two 25-question papers in the official domain mix. Questions are dealt round-robin from shuffled domain
pools, so every question appears in at least one mock before any repeats (checked at the end).
"""
import json, os, random, re
from difflib import SequenceMatcher

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
N_MOCKS = 40
load = lambda p: json.load(open(f"{ROOT}/{p}", encoding="utf-8"))
FORMAT = load("tools/exam_format.json")
EN = load("data/etest.en.json")
qs = [q for q in load("data/etest.json")["q"] if q["d"] != "practice"]

TOPICS = [  # first match wins; ids match the rules chapters in data/rules.json
    ("firstaid", r"first aid|resuscitat|unconscious|bleeding|wound|burn|fracture|shock|recovery position|heart massage|cardiac|breath|injur|casualt|ambulance|medical aid|pulse|artificial respiration|compression|rescue"),
    ("accident", r"accident|collision|warning triangle|damage|insurance record|police.*(call|report)|tow(ing)? (a )?(broken|vehicle)|breakdown"),
    ("points", r"penalty point|points? (system|in)|licen[cs]e (is |will be )?(withdraw|revok|valid)|fine\b|driving licen|probation|offen[cs]e|transgression|disqualif"),
    ("fitness", r"alcohol|drug|medic|fatigue|tired|drowsi|seat ?belt|child (seat|restraint)|helmet|mobile phone|hands-free|ill\b|illness"),
    ("lights", r"headlight|dipped|high beam|main beam|fog light|daytime running|indicator|turn signal|hazard (warning )?light|horn|lights?\b|lamp|sound signal"),
    ("motorway", r"motorway|expressway|highway|acceleration lane|emergency lane|hard shoulder"),
    ("crossings", r"railway|level crossing|pedestrian crossing|zebra|tram stop|school bus|bus stop|tunnel|crossing"),
    ("vulnerable", r"cyclist|bicycle|moped|motorcycle|pedestrian|scooter|horse|child(ren)?|blind|disabled"),
    ("parking", r"park(ing)?\b|stopping|standing|stop(?:s)? (the )?vehicle|no stopping"),
    ("overtaking", r"overtak|passing|lane change|change (of )?lane|reverse|reversing|u-turn|turn(ing)? (around|back)|lane|merge|zip"),
    ("speed", r"speed|km ?/ ?h|stopping distance|braking distance|following distance|safe distance|distance (between|from) .*vehicle"),
    ("documents", r"document|registration|technical (inspection|check)|emission|tyre|tire|tread|vignette|toll|winter|equipment|first-aid kit|fire extinguisher|licence plate|number plate|trailer|load|cargo|tow"),
    ("vehicle", r"engine|oil|brake|coolant|battery|steering|suspension|fuel|clutch|gear|abs\b|esp\b|airbag|exhaust|warning light|dashboard|pressure"),
    ("safe", r"fog|rain|snow|ice|icy|slippery|wet|aquaplaning|night|dazzl|visibility|curve|bend|downhill|hill|slope|wind"),
    ("priority", r"priority|right of way|give way|yield|intersection|crossroad|junction|roundabout|traffic light|police officer|signal|tram|emergency vehicle|siren|go first|order"),
]
TRICKY_WORDS = r"\b(not|never|only|always|except|exclusively|at least|at most|more than|less than|no more)\b"
NUM = r"\d+\s?(km|m\b|cm|min|sec|s\b|%|points|years|months|days|kg|t\b|mg|l\b)"


def topic_of(q):
    """rules chapter a question belongs to, for "Practise this topic" """
    own = {"firstaid": "firstaid", "safe": "safe", "situations": "priority"}.get(q["d"])
    if own:
        return own
    e = EN[str(q["n"])]
    for text in (e["q"].lower(), " ".join([e["q"], *e["o"]]).lower()):
        for tid, rx in TOPICS:
            if re.search(rx, text):
                return tid
    return "general"


def tricky(q):
    e = EN[str(q["n"])]
    opts = e["o"]
    sims = [SequenceMatcher(None, a, b).ratio() for i, a in enumerate(opts) for b in opts[i + 1:]]
    score = (q["d"] == "situations") * 2
    score += bool(re.search(NUM, " ".join([e["q"], *opts]), re.I))
    score += bool(re.search(TRICKY_WORDS, " ".join(opts).lower()))
    score += bool(sims) and sum(sims) / len(sims) > 0.75
    return score >= 2


rng = random.Random(2026)


class Cycle:
    """endless shuffled queue of questions so every one is used before any repeats"""
    def __init__(self, items):
        self.items, self.q = items, []

    def take(self, n, used):
        out = []
        while len(out) < n:
            if not self.q:
                self.q = self.items[:]
                rng.shuffle(self.q)
            cand = self.q.pop()
            if cand["n"] in used:
                self.q.insert(0, cand)
                continue
            out.append(cand["n"])
            used.add(cand["n"])
        return out


cycles = {d: Cycle([q for q in qs if q["d"] == d]) for d in FORMAT["domains"]}
exams = []
for _ in range(N_MOCKS):
    used, picked = set(), []
    for _paper in range(FORMAT["papers"]):  # each paper keeps the official domain mix and order
        for dom, cnt in FORMAT["domains"].items():
            picked += cycles[dom].take(cnt, used)
    assert len(set(picked)) == FORMAT["count"]
    exams.append({"q": picked})

topics = {}
for q in qs:
    topics.setdefault(topic_of(q), []).append(q["n"])
out = {"format": FORMAT, "exams": exams, "tricky": [q["n"] for q in qs if tricky(q)], "topics": topics}
covered = {n for e in exams for n in e["q"]}
assert covered == {q["n"] for q in qs}, f"{len(qs) - len(covered)} questions in no mock"
json.dump(out, open(f"{ROOT}/data/mocks.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print("mocks", len(exams), "questions covered", len(covered), "tricky", len(out["tricky"]), {k: len(v) for k, v in topics.items()})
