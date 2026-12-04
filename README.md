# DrivingTest

Czech driving-licence (group B) trainer: **Learn** (rules, road signs, Anki-style question trainer with explanations, video situations, Czech keywords, 3D explainers) and **Test** (mock theory exams, practical decision scenarios in 3D / VR). English, Czech or both at once (header toggles). Static site – no build step.

Live: https://7bajwa.github.io/DrivingTest/

## Run locally

ES modules need a web server (not `file://`):

```
python -m http.server 8000
# open http://localhost:8000
```

## Publish on GitHub Pages

1. Create the repo `DrivingTest` under the `7bajwa` account, push this folder as the repo root.
2. Settings → Pages → *Deploy from a branch* → `main` / `/ (root)`.
3. Wait a minute → https://7bajwa.github.io/DrivingTest/

## Layout

| Path | What |
|---|---|
| `index.html`, `css/`, `js/` | the app (vanilla JS modules, hash routing, three.js vendored in `vendor/`) |
| `js/views/` | one file per screen |
| `js/scene3d.js`, `js/lessons.js`, `js/scenarios.js`, `js/vr.js` | 3D traffic kit, explainer lessons, practical scenarios, WebXR layer |
| `data/*.json` | question bank (`etest*.json`), signs, rules chapters, mock exams |
| `img/` | optimised question pictures and sign images |
| `tools/` | Python scripts that regenerate `data/` and `img/` |

## Regenerating the data

```
python -X utf8 tools/build_etest.py <path-to-the-gazette.pdf>     # needs PyMuPDF + Pillow
python -X utf8 tools/build_mocks.py                               # ready-made mocks, tricky set, rule-chapter topics
python -X utf8 tools/build_signs.py <unzipped signs.apkg>
```

## Question bank (official gazette)

Built from the IS eTesty “Věstník dopravy” export of 8 October 2026 (470 pages, 1141 questions; the 5 practice-test items are not shown in the app).

* `data/etest.json` – official Czech text in source order (serial `n`, RP id, page, chapter, points, answer from the answer key). The script fails if a question, answer, picture, video or word is lost.
* `data/etest.en.json` – English machine translation, not reviewed; “viewpoint vehicle” = the one you look out from.
* `data/etest.explain.json` – explanations as `{ "<n>": [en, cs] }`, AI-written from the rules chapters and Czech law, not reviewed by an instructor. Open points are listed in `docs/etest-explain-flags.md`.
* `data/etest.words.json` – hand-picked Czech keywords as `[word, English, regex]`.
* `docs/etest-check.md`, `docs/etest-questions.csv` – for checking the import; `etest/pdf/` holds the gazette in compressed 10-page slices.
* Videos are not copied (about 1.3 GB): the app plays them from `etesty.md.gov.cz` (URLs in `tools/etest_videos.json`), so they break if the ministry moves them.
* Random and ready-made mocks follow the official mix (rules 10×2, safe 4×2, signs 3×1, situations 3×4, vehicles 2×1, laws 2×2, first aid 1×1 per 25 questions; pass at 86 %). Rule-chapter topics and the “tricky” set are keyword-based (approximate).
* Pictures and PDF slices are the ministry's material (photos are marked © Česká republika – Ministerstvo dopravy); no reuse licence is stated – ask `posta@md.gov.cz`.

## Adding another country later

Content is per-country JSON (`data/`). A region switch (the `🇨🇿 CZ` chip in the header) can load another set of data files and rule texts; only Czechia exists today.

## Notes

* Study aid only – the official Czech rules and exam apply.
* Progress (spaced-repetition state, exam history, language) is stored in the browser's `localStorage`.
* VR: open the site in a WebXR browser (Meta Quest Browser etc.); an *Enter VR* button appears on practical scenarios. Select answers with the controller trigger or by looking at an answer for ~2 s. Not yet tested on real hardware.

## Research

Notes on the exam format, mock-exam sites, tricky themes and practical-exam failure reasons: `docs/research/`.
