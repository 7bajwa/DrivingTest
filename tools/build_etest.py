"""Build the e-test bank from the official "Věstník dopravy" PDF export of IS eTesty.

Run:  python -X utf8 tools/build_etest.py <path-to-pdf>
Writes data/etest.json (Czech, PDF order), img/etest/*.webp and etest/pdf/*.pdf (10-page slices for
checking). English text lives in data/etest.en.json, keyed by serial number.
Needs PyMuPDF and Pillow. Fails loudly if any question, answer, image, video or word goes missing.
"""
import collections, csv, hashlib, io, json, os, re, sys, time, urllib.request
import pymupdf
from PIL import Image

PDF = sys.argv[1]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOMAIN = {1: "practice", 2: "situations", 3: "signs", 4: "rules", 5: "vehicles", 6: "laws", 7: "safe", 8: "firstaid"}
ID = re.compile(r"^RP\d{7}$")
SLICE = 10


def read_stream(doc):
    """All content of the question pages in reading order, plus the answer key at the end."""
    items, answers, answer_start = [], {}, None
    words = collections.Counter()
    for i, page in enumerate(doc):
        pno = i + 1
        if pno < 3:
            continue
        lines = []
        for block in page.get_text("dict")["blocks"]:
            for line in block.get("lines", []):
                text = "".join(s["text"] for s in line["spans"] if s["size"] > 1)
                x0, y0, _, y1 = line["bbox"]
                if y1 < 25 or y0 > 800 or not text.strip():  # running header / footer
                    continue
                bold = all("Bold" in s["font"] for s in line["spans"] if s["text"].strip() and s["size"] > 1)
                lines.append((y0, x0, text.strip(), bold))
        if answer_start is None and any(t == "Odpovědi" and b for _, _, t, b in lines):
            answer_start = pno
        if answer_start:
            for _, _, t, _ in lines:
                for qid, letter in re.findall(r"(RP\d{7})\s+([a-z])\)", t):
                    assert answers.setdefault(qid, letter) == letter, f"conflicting answers for {qid}"
            continue
        found = []
        for y0, x0, t, bold in lines:
            is_id = bool(ID.match(t)) and x0 < 40
            found.append((y0 - 4 if is_id else y0, x0, {"k": "id" if is_id else "t", "t": t, "b": bold}))
            if not is_id and not t.startswith("https://") and not re.match(r"^Kapitola \d+$", t):
                words.update(re.findall(r"\w+", re.sub(r"^\[\d b\.\]", "", t)))
        for im in page.get_image_info(xrefs=True):
            found.append((im["bbox"][1], im["bbox"][0], {"k": "img", "bbox": im["bbox"], "w": im["width"]}))
        for link in page.get_links():
            if link.get("uri"):
                found.append((link["from"].y0, link["from"].x0 + 0.5, {"k": "link", "u": link["uri"]}))
        for _, _, item in sorted(found, key=lambda e: (e[0], e[1])):
            item["p"] = pno
            items.append(item)
    return items, answers, words


def parse(items):
    qs, titles, cur, chapter, in_title = [], {}, None, 0, False
    for it in items:
        if it["k"] == "t":
            m = re.match(r"^Kapitola (\d+)$", it["t"])
            if m and it["b"]:
                chapter, in_title, cur = int(m[1]), True, None
                titles[chapter] = ""
                continue
            if in_title:
                titles[chapter] = f'{titles[chapter]} {it["t"]}'.strip()
                continue
        if it["k"] == "id":
            in_title = False
            cur = {"id": it["t"], "ch": chapter, "pg": it["p"], "q": [], "o": [], "img": [], "v": []}
            qs.append(cur)
            continue
        assert cur is not None, f"content before first question: {it}"
        if it["k"] == "img":
            cur["img"].append(it)
        elif it["k"] == "link":
            cur["v"].append(it["u"])
        elif not it["t"].startswith("https://"):
            m = re.match(r"^([a-z])\)(?:\s+(.*))?$", it["t"])
            if m and not it["b"]:
                cur["o"].append([m[1], m[2] or ""])
            elif cur["o"]:
                cur["o"][-1][1] += " " + it["t"]
            else:
                cur["q"].append(it["t"])
    return qs, titles


def save_image(doc, im):
    """Render the placed picture (handles every PDF colour space) at its native size, capped at 760 px."""
    x0, y0, x1, y1 = im["bbox"]
    zoom = min(im["w"], 760) / (x1 - x0)
    pix = doc[im["p"] - 1].get_pixmap(clip=pymupdf.Rect(im["bbox"]), matrix=pymupdf.Matrix(zoom, zoom))
    buf = io.BytesIO()
    Image.frombytes("RGB", (pix.width, pix.height), pix.samples).save(buf, "WEBP", quality=78, method=6)
    name = hashlib.sha1(buf.getvalue()).hexdigest()[:12] + ".webp"
    with open(f"{ROOT}/img/etest/{name}", "wb") as f:
        f.write(buf.getvalue())
    return name


def resolve_videos(urls):
    """Each link in the PDF is an HTML player page; look up the .mp4 it plays (cached in tools/)."""
    path = f"{ROOT}/tools/etest_videos.json"
    known = json.load(open(path, encoding="utf-8")) if os.path.exists(path) else {}
    for url in urls:
        if url in known:
            continue
        assert url.startswith("https://etesty.md.gov.cz/mediacontent/"), url
        req = urllib.request.Request(url, headers={"User-Agent": "DrivingTest-build"})
        html = urllib.request.urlopen(req, timeout=60).read().decode("utf-8")
        src = re.search(r'<source src="(/[^"]+\.mp4)"', html)
        assert src, f"no video on {url}"
        known[url] = "https://etesty.md.gov.cz" + src[1]
        json.dump(known, open(path, "w", encoding="utf-8"), indent=1)
        time.sleep(0.5)
    return known


def slice_pdf(doc):
    os.makedirs(f"{ROOT}/etest/pdf", exist_ok=True)
    for start in range(0, doc.page_count, SLICE):
        end = min(start + SLICE, doc.page_count)
        out = pymupdf.open()
        out.insert_pdf(doc, from_page=start, to_page=end - 1)
        out.rewrite_images(dpi_threshold=110, dpi_target=100, quality=60)
        out.save(f"{ROOT}/etest/pdf/p{start + 1:03d}-{end:03d}.pdf", garbage=4, deflate=True, use_objstms=True)


def write_checklists(out, pages):
    """For checking the import against the PDF by hand: one row per question, plus totals per 10-page slice."""
    os.makedirs(f"{ROOT}/docs", exist_ok=True)
    with open(f"{ROOT}/docs/etest-questions.csv", "w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f)
        w.writerow(["serial", "id", "pdf_page", "chapter", "points", "answer", "pictures", "video", "question_cs"])
        for r in out:
            w.writerow([r["n"], r["id"], r["pg"], r["ch"], r["p"], "abc"[r["a"]], len(r.get("oi", [])) or int("img" in r), r.get("vp", ""), r["q"]])
    rows = ["# E-test import checklist", "", f"{len(out)} questions from a {pages}-page PDF. Slices are in `etest/pdf/`; every question is also in `etest-questions.csv`.", "",
            "| PDF pages | Questions | Serial | First ID | Last ID | With picture | With video |", "|---|---|---|---|---|---|---|"]
    for start in range(1, pages + 1, SLICE):
        part = [r for r in out if start <= r["pg"] < start + SLICE]
        span = f"{start}–{min(start + SLICE - 1, pages)}"
        if not part:
            rows.append(f"| {span} | 0 (cover, contents or answer key) | | | | | |")
            continue
        rows.append(f"| {span} | {len(part)} | #{part[0]['n']}–#{part[-1]['n']} | {part[0]['id']} | {part[-1]['id']} | {sum('img' in r or 'oi' in r for r in part)} | {sum('v' in r for r in part)} |")
    rows.append(f"| **Total** | **{len(out)}** | | | | **{sum('img' in r or 'oi' in r for r in out)}** | **{sum('v' in r for r in out)}** |")
    with open(f"{ROOT}/docs/etest-check.md", "w", encoding="utf-8") as f:
        f.write("\n".join(rows) + "\n")


def main():
    doc = pymupdf.open(PDF)
    items, answers, source_words = read_stream(doc)
    qs, titles = parse(items)
    os.makedirs(f"{ROOT}/img/etest", exist_ok=True)
    videos = resolve_videos([u for q in qs for u in q["v"]])

    out, got_words, placed = [], collections.Counter(), 0
    for t in titles.values():
        got_words.update(re.findall(r"\w+", t))
    for n, q in enumerate(qs, 1):
        text = " ".join(q["q"])
        m = re.match(r"^\[(\d) b\.\]\s*(.*)$", text)
        assert m, f"no points: {q['id']}"
        text = re.sub(r"\s+", " ", m[2]).strip()
        opts = [[l, re.sub(r"\s+", " ", t).strip()] for l, t in q["o"]]
        got_words.update(re.findall(r"\w+", text))
        for letter, t in opts:
            got_words.update(re.findall(r"\w+", t))
            got_words[letter] += 1
        rec = {"n": n, "id": q["id"], "ch": q["ch"], "pg": q["pg"], "d": DOMAIN[q["ch"]], "p": int(m[1]), "q": text}
        if len(opts) == 6:
            # picture answers: captions "a) b) c)" under three pictures, then the real option lines
            assert all(t == "" for _, t in opts[:3]) and len(q["img"]) == 3, q["id"]
            opts = opts[3:]
            pics = sorted(q["img"], key=lambda im: im["bbox"][0])
            rec["oi"] = [save_image(doc, im) for im in pics]
            opts = [[l, "" if t == "." else t] for l, t in opts]
        else:
            assert len(q["img"]) <= 1 and all(t for _, t in opts), q["id"]
            if q["img"]:
                rec["img"] = save_image(doc, q["img"][0])
        placed += len(q["img"])
        assert [l for l, _ in opts] == list("abc"[: len(opts)]) and len(opts) >= 2, q["id"]
        rec["o"] = [t for _, t in opts]
        rec["a"] = "abc".index(answers[q["id"]])
        assert rec["a"] < len(opts), q["id"]
        if q["v"]:
            assert len(q["v"]) == 1, q["id"]
            rec["v"], rec["vp"] = videos[q["v"][0]], q["v"][0]
        out.append(rec)

    # self-check: nothing in the PDF may be lost
    ids = [r["id"] for r in out]
    assert len(set(ids)) == len(ids) == len(answers) and set(ids) == set(answers), "questions != answer key"
    assert placed == sum(len(p.get_image_info()) for p in doc), "image lost"
    assert sum("v" in r for r in out) == sum(bool(l.get("uri")) for p in doc for l in p.get_links()), "video lost"
    assert not source_words - got_words, f"words lost: {(source_words - got_words).most_common(10)}"

    chapters = [{"n": c, "cs": titles[c], "d": DOMAIN[c], "count": sum(r["ch"] == c for r in out),
                 "from": min(r["pg"] for r in out if r["ch"] == c), "to": max(r["pg"] for r in out if r["ch"] == c)}
                for c in titles]
    json.dump({"pages": doc.page_count, "slice": SLICE, "chapters": chapters, "q": out},
              open(f"{ROOT}/data/etest.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    slice_pdf(doc)
    write_checklists(out, doc.page_count)
    print("questions", len(out), "pictures", placed, "videos", sum("v" in r for r in out), collections.Counter(r["d"] for r in out))


main()
