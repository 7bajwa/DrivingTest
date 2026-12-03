# DrivingTest

Czech driving-licence (group B) trainer: **Learn** (rules, road signs, Anki-style question trainer, 3D explainers) and **Test** (50-question mock theory exams, practical decision scenarios in 3D / VR). English + Czech UI. Static site – no build step.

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
| `data/*.json` | question bank, signs, rules chapters, mock exams |
| `img/` | optimised question pictures and sign images |
| `tools/` | Python scripts that regenerate `data/` and `img/` from the Anki decks |

## Regenerating the data

```
python tools/build_data.py <unzipped questions.apkg> <unzipped signs.apkg> <final_deck.csv>
python tools/build_mocks.py
```

## E-test (official question gazette)

Separate section under Learn and Test, built from the IS eTesty “Věstník dopravy” export of 8 October 2026 (470 pages, 1141 questions):

```
python -X utf8 tools/build_etest.py <path-to-the-gazette.pdf>     # needs PyMuPDF + Pillow
```

* `data/etest.json` – official Czech text in PDF order (serial `n`, RP id, PDF page, chapter, points, answer from the gazette's answer key). The script fails if a question, answer, picture, video or word is lost.
* `data/etest.en.json` – English machine translation, not reviewed; “viewpoint vehicle” = the one you look out from.
* `data/etest.words.json` – hand-picked Czech keywords as `[word, English, regex]`.
* `docs/etest-check.md`, `docs/etest-questions.csv` – for checking the import; `etest/pdf/` holds the gazette in compressed 10-page slices.
* Videos are not copied (about 1.3 GB): the app plays them from `etesty.md.gov.cz` (URLs in `tools/etest_videos.json`), so they break if the ministry moves them.
* Random mocks follow the official mix; chapter 1 (practice test) is excluded.
* Pictures and PDF slices are the ministry's material (photos are marked © Česká republika – Ministerstvo dopravy); no reuse licence is stated – ask `posta@md.gov.cz`.

## Adding another country later

Content is per-country JSON (`data/`). A region switch (the `🇨🇿 CZ` chip in the header) can load another set of data files and rule texts; only Czechia exists today.

## Notes

* Study aid only – the official Czech rules and exam apply.
* Progress (spaced-repetition state, exam history, language) is stored in the browser's `localStorage`.
* VR: open the site in a WebXR browser (Meta Quest Browser etc.); an *Enter VR* button appears on practical scenarios. Select answers with the controller trigger or by looking at an answer for ~2 s. Not yet tested on real hardware.

## Data notes / known limits

* **Question bank**: 883 English questions (community translation of the official Czech bank, from the Anki deck in the parent project), matched to 20 generated mock exams of two 25-question papers each (official domain mix and point weights: 10×2, 4×2, 3×1, 3×4, 2×1, 2×2, 1×1; pass at 86 %). Topic → domain mapping is keyword-based (approximate). A few bank answers are outdated vs. current law (e.g. expressway limit is 110 km/h; car ≤ 3.5 t outside town is 90 km/h) – rules chapters follow the law.
* **Czech question text**: a machine back-translation of the English questions (`data/questions.cs.json`) – wording differs from the official exam. The official Czech wording is in the separate E-test section above; to replace this translation, keep the format `{ "<question n>": { "q": "...", "o": ["...","...","..."] } }` with options in the English order (correct one at the same index).
* Research notes (exam format, mock-exam sites, tricky themes, practical-exam failure reasons): `docs/research/`.
