"""Generate data/mocks.json (exam format + N fixed mocks of two 25-question papers) and add domain `d` + points `p` to data/questions.json.

Run: python -X utf8 tools/build_mocks.py
Every distinct official question id is used at least once across the mocks (round-robin through shuffled domain pools),
duplicates of the same official id never appear twice in one mock, and some mocks are tricky-heavy.
"""
import json, os, random

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FORMAT = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "exam_format.json"), encoding="utf-8"))
N_MOCKS = 20
TRICKY_MOCKS = range(14, 20)  # last six mocks lean on tricky questions

qs = json.load(open(f"{ROOT}/data/questions.json", encoding="utf-8"))
dom_topics = FORMAT["domainTopics"]
topic_dom = {t: d for d, ts in dom_topics.items() for t in ts}
for q in qs:  # domain + official points (heuristic topic -> official domain)
    q["d"] = topic_dom.get(q["t"], "rules")
    q["p"] = FORMAT["domainPoints"][q["d"]]
json.dump(qs, open(f"{ROOT}/data/questions.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))

seen, uniq = set(), []
for q in qs:  # one question per official id
    if q["id"] not in seen:
        seen.add(q["id"]); uniq.append(q)

rng = random.Random(2026)
pools = {d: [] for d in dom_topics}
for q in uniq:
    pools[topic_dom.get(q["t"], "rules")].append(q)


class Cycle:
    """endless shuffled queue of questions so every one is used before any repeats"""
    def __init__(self, items, tricky=False):
        self.items, self.q = items, []
    def take(self, n, used, want=None):
        out = []
        tries = 0
        while len(out) < n and tries < 5000:
            tries += 1
            if not self.q:
                self.q = self.items[:]; rng.shuffle(self.q)
            cand = self.q.pop()
            if cand["id"] in used or (want and not want(cand) and rng.random() < 0.85 and len(self.q) > 3):
                if not self.q: self.q = [c for c in self.items if c["id"] not in used]
                else: self.q.insert(0, cand)
                continue
            out.append(cand); used.add(cand["id"])
        return out


cycles = {d: Cycle(p) for d, p in pools.items()}
exams = []
for i in range(N_MOCKS):
    used, picked = set(), []
    heavy = i in TRICKY_MOCKS
    for _paper in range(FORMAT["papers"]):  # each paper keeps the official domain mix and order
        for dom, cnt in FORMAT["domains"].items():
            part = cycles[dom].take(cnt, used, want=(lambda q: q["k"] >= 2) if heavy else None)
            picked += part
    exams.append({"q": [q["n"] for q in picked], "tricky": sum(q["k"] >= 2 for q in picked)})

out = {"format": {k: v for k, v in FORMAT.items() if k not in ("domainTopics",)}, "domainTopics": dom_topics, "exams": exams}
print("pool sizes", {d: len(p) for d, p in pools.items()})
json.dump(out, open(f"{ROOT}/data/mocks.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
cover = {n for e in exams for n in e["q"]}
print("mocks", len(exams), "unique ids", len(uniq), "covered questions", len({q['id'] for q in uniq if q['n'] in cover}), "tricky/mock", [e["tricky"] for e in exams])
