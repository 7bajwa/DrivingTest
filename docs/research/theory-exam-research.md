# Czech driving-licence THEORY exam, group B: research for a mock-test web app

Researched 2026-12-03. Tags: [LAW] = read in consolidated statute text (zakonyprolidi.cz) today; [OFFICIAL] = ministry eTesty site/API/PDF; [NEWS] = press; [3RD] = commercial/third-party (treat as unverified). Anything marked FLAG is uncertain or conflicts across sources.

---

## 1. Official exam format (zkouška z předpisů o provozu na pozemních komunikacích a zdravotnické přípravy)

Legal basis: zákon 247/2000 Sb. (§ 32-40) + vyhláška 167/2002 Sb. (§ 17). [LAW]
- https://www.zakonyprolidi.cz/cs/2000-247 and https://www.zakonyprolidi.cz/cs/2002-167

| Item | Fact | Source |
|---|---|---|
| Questions | **25** | 167/2002 § 17(1) |
| Max points | **50** | § 17(1) |
| Pass mark | **>= 43 points** ("prospěl"), i.e. max **7 points** may be lost | § 17(8) |
| Time | **30 min**; doubled for medically-documented dyslexia/dysgraphia | 247/2000 § 40(2) |
| Answer format | Law lists 3 types: (a) 3 answers, exactly 1 correct; (b) yes/no; (c) 3 pictures, 1 correct. In the live bank every question observed is 3 options (a/b/c), one `correctAnswerId`. Official site: "každá otázka má pouze jednu správnou odpověď". No partial credit, no negative marking. | § 17(3); API; https://etesty.md.gov.cz/ro/Home |
| Mode | Computer (e-test) or paper; questions chosen randomly from the bank. Taken at the ORP. | 247/2000 § 40(1) |
| Who runs it | Obecní úřad obce s rozšířenou působností (ORP) via a *zkušební komisař* (~206 ORPs run the e-test). Autoškola registers the applicant (you cannot self-book). | 247/2000 § 33, § 32; ČT24 2023 |
| System | **eTesty** (Ministerstvo dopravy ČR; Cendis software). Domain now https://etesty.md.gov.cz (old etesty2.mdcr.cz 301-redirects there). | verified HTTP 301 |

### Composition of the 25 questions (§ 17(2),(7)); matches the official random sample paper

| # | Domain (Czech) | Qs | Pts each | Pts total |
|---|---|---|---|---|
| a | Pravidla provozu (zákon 361/2000) a jejich užití řidičem | 10 | 2 | 20 |
| b | Zásady bezpečné jízdy a ovládání vozidla | 4 | 2 | 8 |
| c | Dopravní značky, signály, výstražná světla, speciální označení, zařízení (+ chování řidiče) | 3 | 1 | 3 |
| d | **Řešení dopravních situací** (picture/video, 4 pts each) | 3 | **4** | **12** |
| e | Podmínky provozu vozidel (zákon 56/2001) | 2 | 1 | 2 |
| f | Související předpisy | 2 | 2 | 4 |
| g | Zdravotnická příprava | 1 | 1 | 1 |
| | **Total** | **25** | | **50** |

- Real sample paper (generated 2026-12-03 from https://etesty.md.gov.cz/co/DLTest/SamplePaperTest/B, PDF with answer key table) has exactly: Q1-14 = 2 pts, Q15-17 = 1 pt (signs), Q18-20 = 4 pts (situations), Q21-22 = 1 pt, Q23-24 = 2 pts, Q25 = 1 pt. Sum 50. Order in the real test appears fixed by domain.
- Arithmetic useful for scoring UI: missing **two** situation questions (8 pts) = automatic fail; one situation question (4) leaves only 3 more points of slack.
- Since 21 Sep 2025 the situation pool contains 24 new **dynamic (video, mp4)** 4-pt questions (ids 105487-105510; codes RP2509xxx, e.g. id 105500 = RP2509019, id 105510 = RP2509029; seen as template 4, scope 12, 4 pts). Weighting unchanged. Earlier sets with dynamic items [NEWS]: Oct 2022 (41 = 30 static + 11 dynamic), Jul 2023 (46 = 35 + 11), Mar 2024 (45 = 35 + 10), Jul 2024 (40 = 30 + 10). Whether a given real test shows static or video items in the 3 situation slots is not documented.
- FLAG: Nov 2026 press: ministry is revising ~1,200 questions and rolling out a redesigned eTesty app (main switch end of 2026, deadline 15 Jan 2027); new dynamic questions on railway crossings coming. Statutory structure (25/50/43) has no announced change. https://www.ceskenoviny.cz/zpravy/2904451

### Eligibility, fees, retakes
- Must complete autoškola first (36 theory lessons of 45 min or consultation route, 28 driving, 2 maintenance, 4 first-aid practice); autoškola registers you; training must end within 18 months of start. 247/2000 § 13(1)b, § 32; FAQ https://etesty.md.gov.cz/ro/Faq [LAW/OFFICIAL]
- **Age** (361/2000 § 83, § 83a) [LAW]: group B = **18**; **17 with a registered mentor** ("L17", in force 1 Jan 2024; max 4 mentors; mentor needs B licence > 10 yrs old, 5 yrs continuous, 0 points). Training must reach the required age by its end (247/2000 § 13(1)b). 
- **Medical**: certificate of medical fitness (zdravotní způsobilost) attached to the application, not older than 3 months (§ 13(4)); no driving ban; not legally incapacitated (§ 13(1)).
- **Fee**: **700 Kč** for the exam (all parts, paid to the ORP); **repeat theory 100 Kč**, repeat practical 400 Kč, repeat controls/maintenance 200 Kč. 247/2000 § 39a; confirmed https://etesty.md.gov.cz/ro/Faq and https://portal.gov.cz/sluzby-vs/zkouska-k-ziskani-ridicskeho-opravneni-S47728
  - Separate administrative fee for issuing the licence card: **200 Kč** (160 Kč via online portal, 20 % discount). [3RD/municipal pages, not re-verified against Act 634/2004 text] https://olomouc.eu/magistrat/odbory-magistratu/odb-kancelar-tajemnika/zivotni-situace/148
- **Order**: theory test comes first; fail -> cannot continue to other parts until passed on repeat (§ 39(4)). Exams normally same day, at latest within 7 days (§ 38(1)).
- **Retakes** (§ 39(2),(3),(6)) [LAW]: each part may be repeated max **2x** (3 attempts total). Fail 2nd repeat -> must repeat the relevant training (theory: new výuka, § 20(2)); then max **3** further repeats; fail again -> whole výuka+výcvik again. If not all parts passed within **12 months** of the first exam following full training -> full training again. (~60 % of those who exhausted tries paid for more tuition; theory re-tuition ~3-5 k Kč per ČT24.)
- **Language**: exam is in Czech only. Applicants without enough Czech may use a **court-appointed interpreter at own cost; theory then taken orally** (§ 39(7),(8); requires interpreter at all lessons). No official translated e-test (see section 2).

---

## 2. Official question bank: bulk availability

**Yes, fully public, no login, no robots.txt restrictions (404 on /robots.txt for etesty; noveotazky.cz allows all).** Czech only. Latest bank version: **08.10.2026** (also 02.04.2026, 26.02.2026, 02.12.2025, 11.10.2025, 21.09.2025 + archive back to 16.10.2024).

Entry points (all https://etesty.md.gov.cz):
1. **Věstník PDF (complete bank)**: `/ro/Bulletin` lists versions. Latest: `/binary_content_storage/Vestnik%5Cetesty_za_20261008_195641.pdf` (**264.5 MB**, images embedded; older 20241016 = 171.7 MB). Real URL contains a backslash (`Vestnik\etesty_za_...pdf`, send as `%5C`). Whole bank only; no per-domain PDF found. Statutory publication: 247/2000 § 40(1) "Znění všech zkušebních otázek vydává ministerstvo ve Věstníku dopravy".
2. **Online Věstník (HTML)**: `/ro/Bulletin/List?id=99` (all) and ids 52-58 per domain (52 pravidla, 53 bezpečná jízda, 54 značky, 55 situace, 56 vozidla, 57 související, 58 zdravotnická). Shows `[RP0604222] (27.04.2006)` + 3 options + "Zobrazit správnou odpověď".
3. **Practice pages with embedded id lists**: `/ro/DLArea/Index?id=N`; page source contains `const questionList=[...]` of numeric ids. Counts (Oct 2026): id1 pravidla **444**; id2 bezpečná jízda [A] 93; id3 bezpečná jízda [B] **101**; id4 [C,D] 115; id5 značky **222**; id6 situace **154**; id7 vozidla **45**; id8 související **79**; id9 zdravotnická **35**; id99 all = **1136**. **Group B pool = ids 1+3+5+6+7+8+9 = 1080 unique questions** (no overlaps among those).
4. **Undocumented public JSON API, one question per call**: `GET https://etesty.md.gov.cz/api/v1/PublicWeb/Question/{id}` (ids 1..105510, sparse). No auth, no key. Returns text, 3 answers, `correctAnswerId`, points, validity dates, media. Media: `/binary_content_storage/Q_W_{id}.gif|png|mp4` (web) and `Q_P_{id}.jpg` (print). Unknown ids return `null`. FLAG: undocumented, may change with the Jan 2027 app redesign.
5. **Printable random tests**: `/ro/PrintPaperTests` (PDF/A, ~3 MB, fresh random 25-question paper per click) and `/co/DLTest/SamplePaperTest/B` (paper with answer-key grid). Interactive: `/co/DLTest/SampleTest/B`. New app: `/et`.
6. New sets (press-announced before Věstník): https://www.noveotazky.cz (SPA, classic + dynamic) and https://www.hazardperception.cz. Example per-set PDF from the ministry: 35 static questions with answers (May 2023): https://md.gov.cz/getattachment/Media/Media-a-tiskove-zpravy/Predstavujeme-nove-autoskolske-otazky,-tentokrat-z/18_5_2023_Sada-35-statickych-otazek-s-vyznacenim-spravnych-odpovedi_bez_komentare-(002).pdf.aspx (its "Otázka č." numbers do NOT equal API ids).
7. 2019 community scraper (stale): https://gist.github.com/michalbcz/f2b6a6ae364611dc98aeec3cbae06606

**Question IDs**: two schemes. Numeric DB id (e.g. 2251) and **code `RP` + `YYMM` + 3-digit seq** (e.g. `RP0605288` = introduced 2006-05; `RP2509019` = Sep 2025). FLAG: the 8-digit form `06040174` you mentioned was **not seen**; official codes are 7 digits after "RP" (e.g. RP0604178, RP0604233, RP0604245). `06040174` may come from a third-party site/old Věstník; unverified.

**Sample structure** (first 2 by id; API excerpt, Czech):
```
id 180  code RP1401114  pts 2  validFrom 2014-01-01  validTo 2099-12-31  tmpl 1  scope 9 (pravidla)
 Q: "Nemotorové vozidlo je:"   media: null
  1 (correct) Přípojné vozidlo a vozidlo pohybující se pomocí lidské nebo zvířecí síly, například jízdní kolo, ruční vozík nebo potahové vozidlo.
  2 Každé vozidlo poháněné jiným než spalovacím motorem, například elektromobil.
  3 Kolejové vozidlo, které se účastní provozu na pozemních komunikacích.
id 187  code RP0606465  pts 2
 Q: "Zastavit s vozidlem ve druhé řadě můžete jen tehdy:"
  1 (correct) Zůstane-li volný alespoň jeden jízdní pruh o šířce nejméně 3 m.
  2 Nelze-li s vozidlem ve vzdálenosti menší než 100 m zastavit při okraji pozemní komunikace.
  3 Přepravujete-li osobu těžce postiženou nebo těžce pohybově postiženou.
```
JSON keys: `id, questionCode, questionTemplateId (1 text-only, 2 media gif/png/mp4, 4 new dynamic video), questionText, explanationNote (null), pointsCount, validFrom, validTo, basketScopeId (9 pravidla, 11 značky, 12 situace, 15 zdravotnická seen), answersOrder, questionAnswers[{answerId, multilingualAnswerTexts{"cs":..}, mediaContent, sortOrder}], correctAnswerId, mediaContent{mediaUrl, mediaFormatCode image_gif|image_png|video_mp4, printMediaName}`. Situation (area 6) example: id 498 `RP0606463`, 4 pts, `Q_W_498.mp4`; the new dynamic ones are template 4, `video/mp4`. Answer order is sorted by `sortOrder`, correct is not always the same letter.

**License/terms**: FLAG, none found. Footer only "(c) 2026 Ministerstvo dopravy"; no terms page, no API docs. Publication is mandated by § 40(1) (public by statute), but whether reuse is licensed (Czech Copyright Act § 3 "úřední dílo" is unlikely to cover images/videos made by contractors) is **unclear**. Email posta@md.gov.cz (the address on the site) before redistributing the data/media; attribute "Zdroj: Ministerstvo dopravy ČR, eTesty". Note: a tool-permission guard stopped me from bulk-fetching further; only ~30 API calls were made for sampling/structure/counting.

**Other languages**: official bank = **Czech only** (`multilingualAnswerTexts` only has `cs`; `?lang=` ignored). Ministry told the driving-school association (2019) it would not fund language versions (low volume); 5,500 foreigners used interpreters in 2018. https://zpravy.kurzy.cz/487161-cizinci-u-zkousek-na-ridicak-podvadi-ministerstvo-to-neresi/ . Private translations: eTesty.cz/autoskola-testy.cz (CZ/EN/UKR/RU), testyridicak.cz (CZ/EN/RU), Autoškola Horázný translates questions into EN/RU (https://www.ridicak.cz). Quality unverified; FLAG: a search summary claimed "ministry eTesty available in EN/RU/UA", which I could not confirm and is contradicted by the API.

---

## 3. Mock-exam / practice sites and apps

| # | Name / URL | Lang | Format / notes |
|---|---|---|---|
| 1 | Official eTesty https://etesty.md.gov.cz (practice by domain, sample exam A/B/BE/C/CE/D/DE, printable papers, Hazard Perception, new `/et` app) | CZ | Real bank, 25 Q / 43 of 50; sample page doesn't show timer text |
| 2 | Nové Otázky https://www.noveotazky.cz (new static + dynamic questions with commentary) | CZ | Ministry + Asociace autoškol + Police |
| 3 | Hazard Perception https://www.hazardperception.cz and https://etesty.md.gov.cz/ro/HazardPerception | CZ | video hazard clips |
| 4 | eTesty.cz / https://www.autoskola-testy.cz | CZ, EN, UKR, RU (EN/RU demo tests) | 1,104 "official" Qs, topic sets, mentor (L17) test, "new since Sep 2025" set, explanations, login, iOS/Android/Huawei apps; private |
| 5 | eTesty2.cz https://etesty2.cz (web app https://aplikace.etesty2.cz) | CZ | By group/topic, stats, explanations; says it is NOT affiliated with ministry |
| 6 | Bezpečné cesty.cz https://www.bezpecnecesty.cz/cz/autoskola/ ("Zkouškový test online", practice sets: all 1062, pravidla 425, značky 200, křižovatky 149, bezpečná jízda 148, související 61, vozidla 44, zdrav. 35, nové 23, **"Nejzáludnější otázky" 14**) | CZ | Free, 3D lessons, 6M+ tests taken, public answer-level stats page https://www.bezpecnecesty.cz/cz/autoskola/informace/autoskola-statistiky-testu ; iOS app id1166553196 |
| 7 | TestyŘidičák / DriveSmart https://testyridicak.cz | CZ, EN, RU | 43/50 format, free, premium planned; claims aligned with official bank |
| 8 | AutoviaTest https://autoviatest.com/en/driving-test/czechia/facts | EN (many locales) | commercial; claims 25 Q / 30 min / 43 of 50, "65 % pass" (unverified) |
| 9 | Autotrip guide https://autotrip.cz/autoskola-testy-online/ | CZ | article pointing to official tests; correct weights listed |
| 10 | Apps: "Autoškola 2025" (James Deer) Android `cz.jamesdeer.free.autotest`; "Autoškola Testy - eTesty" (NEPLUS) Android `cz.autoskola_testy`; "Autoškola 2026 CZ - eTesty+" iOS id1015824323; "Autoškola testy 2025 - eTesty" iOS id1401498212 (EN title "Driving school tests - Czechia"); "Autoškola 2026 - Testy (CZ)" iOS id6746648387; "Czech Driving Test: eTesty" iOS id6772674438 | CZ (some EN) | 25 Q / 30 min style; quality/currency unverified |
| 11 | Allianz Křižovatky (game, intersections/trams) `cz.allianz.krizovatky.android` | CZ | not an exam simulator, trains priority |
| 12 | Expats.cz explainers: https://expats.cz/czech-news/article/ask-an-expert-czech-driving-test-questions-are-changing-what-you-need-to-know ; quiz by Autoškola KING https://expats.cz/czech-news/article/autoskola-king-quiz-are-you-ready-to-drive-in-czechia-test-yourself-driving-rules ; Horázný school https://www.ridicak.cz | EN | sponsored content by schools |
| 13 | Media quizzes (static, good for "tricky"): ČT24 https://ct24.ceskatelevize.cz/clanek/domaci/vyzkousejte-si-zaludne-otazky-z-autoskoly-109480 ; TN.cz https://tn.nova.cz/auto/clanek/429437-nejcastejsi-chyby-v-testech-autoskol-zkuste-si-5-nejzaludnejsich-otazek ; https://tn.nova.cz/auto/clanek/472343-kviz-tri-nejvetsi-chytaky-z-autoskol-dokazete-odpovedet-spravne-na-nejtezsi-otazky | CZ | |
| 14 | Forum: https://www.auto.cz/diskuse/88868/1 ("Nejtěžší otázky a správné odpovědi z autoškoly", 2023); poradte.cz threads | CZ | thin |

Not found: no Reddit or YouTube result surfaced through the search tool (could not verify any thread/channel). Bezpečné cesty's YouTube video "Přednost zprava (pravidlo pravé ruky) na křižovatce typu T" is referenced by articles. Domains probed and dead/parked: autoskolatesty.cz (for sale), several guessed names unreachable.

---

## 4. Tricky question themes (what trips people up)

Basis: official sample paper + ministry/press statistics + Bezpečné cesty hardest-question stats + statute text. Legal rows are checked against the consolidated 361/2000 text fetched today (section = § of zákon 361/2000 unless stated). Evidence of difficulty is noted where it exists.

### Measured hardest items (percent correct)
- Bezpečné cesty five hardest (correct-answer share): pulling away from kerb **30 %**; Czech-issued international driving permit **33 %**; horn to overtaken driver **36 %**; motorcycle bend hazard (road markings) **39 %**; "zastavit vozidlo" **39 %**. https://www.bezpecnecesty.cz/cz/autoskola/informace/autoskola-statistiky-testu
- Ministry (2022 set, 49 %/45 % wrong): motorcycle overtaking in a queue (dynamic); right-of-way at intersection / light signals over signs (static). https://ct24.ceskatelevize.cz/domaci/3530600-u-zkousek-autoskol-pribudou-nove-otazky-zameri-se-na-bezpecnou-vzdalenost-i-venovani
- TN quiz stats: convoy-driving situation 51 % correct; simple-looking intersection 55 %. https://tn.nova.cz/auto/clanek/472343-kviz-tri-nejvetsi-chytaky-z-autoskol-dokazete-odpovedet-spravne-na-nejtezsi-otazky
- ČT24 Sep 2022: new-question error rate ~12 %, ~3 points above older questions (so old ones ~9 %).

### A. Priority and intersections
1. **Unmarked crossroads, right-hand rule.** Trap: "I go straight / bigger-looking road / I'm first". Rule: give way to vehicles coming from the right (§ 22(2)); "dát přednost" = do not force the other to change speed or direction (§ 2(q)). Most failed topic overall.
2. **Roundabout with only "Kruhový objezd" sign (no Give-Way plate).** Trap: "circulating traffic always has priority". Priority for circulating vehicles exists only with the Dej přednost / Stůj plate (§ 22(5)); without it the general right-hand rule applies.
3. **Roundabout signalling.** No indicator when entering or while circulating (unless changing lane); **indicate when exiting** (§ 30(5)).
4. **Yield/Stop sign + plate.** Dej přednost: yield to the main road (§ 22(1)); Stůj: must stop where you have view (§ 22(4)). Plate "tvar křižovatky" gives the course of the main road when it bends (standard signage; confirm in bank). Trap: main-road driver turning left still yields to oncoming main-road traffic (§ 21(5)).
5. **Left turn on green.** Trap: green + "main road" = priority. Must yield to oncoming traffic, trams from both directions, cyclists in cycle lane (§ 21(5)); light signals beat priority signs (§ 76(6)). A green **left arrow** removes the § 21(5) duty (§ 70(2)(e)) but not pedestrian duties.
6. **Right turn on green.** May turn but yield to pedestrians/cyclists crossing in green direction (§ 70(2)(c)); sample paper Q7 (answer: may turn, pedestrians have priority).
7. **Order of authority** (§ 76): portable vertical sign > all signs; temporary > local > general regulation; vertical > horizontal markings; temporary horizontal > permanent; **officer's instructions beat temporary/local/general rules** (§ 76(5)); **light signals beat vertical priority signs** (§ 76(6)). Traffic light + police officer: obey the officer.
8. **Entering the road from outside** (car park, petrol station, field/forest track, residential/pedestrian/cycle zone): yield to everyone, both sides (§ 23(1)); right-hand rule does not apply; a field/forest track is not an intersection (§ 2(w)).
9. **Merge lane (připojovací pruh).** Must use it before entering the through lane (§ 12(7); sample Q4); alternate-merge ("zipper") when lane ends (§ 12(5)); no stopping in merge/turn lane (§ 27(1)e); overtaking on the right allowed there (§ 17(1)).
10. **Emergency vehicles.** Blue (± red) light alone confers priority; siren optional (§ 41(1)); others must let it pass and stop if needed, never join its convoy (§ 41(7)); form a rescue gap on 2+ lane motorway/expressway jams (§ 41(8)). Sample Q20: with such a vehicle approaching you may not enter. **Orange work light is not priority** and only when safety might be endangered (§ 42; sample Q14).
11. **Trams.** FLAG (conflict): one article says a tram from the left may have priority at unmarked junctions under § 22; the consolidated § 22 text I read has **no tram-specific rule**. Verified tram rules: left-turners yield to trams from both directions (§ 21(5)); a signalling tram crossing your lane when turning has priority (§ 21(7)); in a shared zone tram always has priority; pass tram on the right.
12. **Bus/tram stops.** Behind a bus/tram stopped at a stop without island in town, stop (§ 15(1)); behind a "children bus" in a marked stop, stop until it leaves (§ 15(2)); in town let a bus pull out (§ 25(6)).

### B. Signalling, overtaking, "ohrozit" vs "omezit"
13. **"Nesmět ohrozit" vs "nesmět ohrozit ani omezit".** Ohrozit = create any danger; omezit = hinder in any way (§ 2(l),(m)). Pulling away from kerb: signal + **not endanger** (§ 25(6), only 30 % correct: wrong option adds "ani omezit"); leaving lane to overtake: not endanger the one behind (§ 17(2)); returning in front of overtaken car: **not endanger or hinder** (§ 17(3)); lane change: neither (§ 12(5)); turning: not endanger the one behind + extra care (§ 21(1); sample Q3).
14. **Horn.** Audible warning to the overtaken driver only **outside built-up areas**; in town use headlight flash (§ 31(1),(2)). 36 % correct.
15. **Overtaking a cyclist.** Side gap **>= 1.5 m**, **>= 1 m** where limit <= 30 km/h (§ 17(6)); may cross a solid line to do it (official 2023 Q); never on/just before a crossing (§ 17(5)d); signal when overtaking cyclists (§ 17(2)); in a cycle lane in town 1.5 m not mandatory but caution (official 2023 Q).
16. **Overtaking bans** (§ 17(5)): no view, can't re-merge, endangering oncoming, crossings (and just before), leading car signalling left (unless overtake on right/another lane), intersections (exceptions: main road, signal-controlled, bicycles/mopeds/solo motorcycles, right-side), railway crossing. Forbidden overtaking = 6 points.
17. **Lane use.** Outside town keep to the right lane on multi-lane roads (§ 12(1)); in town any lane (§ 12(2)); trucks > 3.5 t and combinations > 7 m use only the two right lanes of 3+ lanes (§ 12(4)); on motorway they must not overtake if too slow for it (§ 36(4); sample Q5).
18. **Motorway.** No stopping outside parking bays, no U-turn/reverse/median (§ 36(1)); if a fault prevents 80 km/h on the flat, leave at next exit (§ 36(2)); warning triangle **100 m** on motorway (§ 26(3)).

### C. Stopping, parking, definitions
19. **Prohibited-stopping distances** (§ 27(1)): **5 m** before/after a pedestrian/cycle crossing and intersection (in town, T-junction opposite the side road is exempt); **15 m** before/after railway crossing, underpass, tunnel; bus/tram stop: from sign to 5 m after the pole, or without sign 30 m before / 5 m after; **5 m** before/after a solid line if < 3 m lane would remain. Free lane >= 3 m per direction when standing, >= 3 m total when merely stopping (§ 25(3)).
20. **Definitions** (§ 2): *zastavit* = stop only as long as needed for boarding/loading; *stát* = longer; **"zastavit vozidlo" = interrupt the journey for a reason independent of driver's will** (39 % correct).
21. **Outside built-up area on class I roads (and class II/III in reduced visibility)** stopping/standing only at marked parking (§ 27(3)). Disabled bay: 3-min exception for others (§ 27(1)o).
22. **Railway crossing.** <= 30 km/h within 50 m and on the crossing (<= 50 km/h when the flashing white signal shows) (§ 28(3)); never enter on red alternating lights, bell, or moving/closed barriers (§ 29(1)) unless the rail employee orally allows (§ 29(2)); if stuck, remove vehicle from the track (§ 28(4)). Waiting at a crossing: don't use dipped beams if they dazzle oncoming traffic (§ 32(3); the auto.cz thread debates it).

### D. Lights, speed, distance, vehicle
23. **Speed**: 50 in town, 90 outside (<= 3.5 t), 110 expressway (silnice pro motorová vozidla), 130 motorway; 80 on motorway/expressway inside town; snow chains 50; 80 outside town for > 3.5 t; local signs may raise in-town limit by 30 (§ 18). Highways without separated carriageways drop to 90 (§ 18(6)).
24. **Lights**: daytime running or dipped beam all day (§ 32(1)); **front fog lamps only in fog/snow/heavy rain, rear fog lamps MUST be on then** (§ 32(4)); no high beam on continuously lit road or if dazzling (§ 32(3)).
25. **Safe distance** is 2 seconds per ministry messaging; heavy vehicles/long combinations > 10 m must leave a gap outside town for overtakers to merge (§ 19(2)).
26. **Indicator warning light blinking fast** = bulb failure (sample Q11). **Pulled-over brake failure**: vehicle must not be used (sample Q21).
27. **Cargo overhang**: front/rear > 1 m or side > 400 mm beyond outline lights: red flag >= 300x300 mm (day); reduced visibility white light + white reflector front, red light + red reflector rear; reflectors **not triangular** (§ 52(3); sample Q1).

### E. Law, penalties, documents
28. **Penalty points** (current Příloha to 361/2000; 12 points = loss of licence, § 123c): **6** = alcohol > 0.3 permille, refusing test, causing death/serious injury, motorway U-turn/wrong-way, entering crossing when forbidden, forbidden overtaking, speed +40 town/+50 outside, ignoring stop signal, endangering pedestrian on crossing / when turning; **4** = not giving way, phone in hand, no seatbelt/child seat, speed +20 town/+30 outside, endangering when turning/changing lane, hindering a pedestrian, driving without licence group, leaving accident; **2** = speed +10, not stopping before crossing when required, misuse of disabled parking. FLAG: older books use a 7/5/3/1 scale; check which the live bank uses.
29. **Fines** (§ 125c): examples: phone, not giving way, speed +20: 4,000-10,000 Kč (on-the-spot 2,500-3,500); belt/child seat/speed +10: 2,000-5,000 (spot 1,500-2,000); alcohol: 7,000-25,000 + ban 6-18 months; forbidden overtaking, ignoring stop signal, speed +40/+50: 7,000-25,000 (spot 4,500-5,500; ban 6-18 months only for speed +40/+50); refusing test or driving without licence: 25,000-75,000 + ban 18 months-3 years. Pre-2024 articles quoting "2,500 Kč on the spot, up to 5,000 Kč" are outdated.
30. **Alcohol**: effectively zero tolerance; any driving after drinking is an offence (§ 5(2)b); after an accident don't drink until police/inquiry done (§ 47(2)b).
31. **Phone**: ban on holding it in hand **or in any other way** (§ 7(1)c; sample Q6); hands-free allowed.
32. **Child seats**: seat if child <= 36 kg **and** <= 150 cm; belt if either limit exceeded; child < 3 never unrestrained; rear-facing seat not on an active airbag (§ 6(1)); sample Q8. Wrong options: "to 12 years", "not regulated".
33. **Accident reporting** (§ 47): call police if death/injury, damage clearly > **200,000 Kč** on any vehicle or cargo, third-party property damage, road equipment damage, or you can't restore traffic flow; if only own vehicle/cargo <= 200,000 Kč you need not (sample Q10); otherwise write a joint record. Mark scene with warning triangle **50 m** behind (100 m motorway, shorter in town if needed) and keep hazard lights until it's placed (§ 26(3)).
34. **Czech-issued international driving permit does NOT authorise driving in Czechia** (only 33 % get it right; 40 % choose the opposite).
35. **Licence/record handling**: holder may not make entries/corrections in the card (sample Q24); card needed except first month after grant (§ 3(3)a2); police-collected bail (kauce) only by police officer (sample Q23, answer a).
36. **L17 / mentor** (§ 83a): new topic since 1 Jan 2024; drive with mentor only; driving alone: fine 2,000-5,000 Kč + ban 6-12 months (§ 125c(1)e6, (5)d, (6)c); mentor must sit beside, no alcohol.
37. **Pedestrians**: must not endanger/hinder a pedestrian on or evidently about to enter a crossing, stop if needed (not trams) (§ 5(2)f); when oncoming/same-direction car stops before a crossing you must slow/stop (§ 5(1)h); yield to pedestrians on road you turn into (§ 5(2)g).
38. **Seat/mirror/vulnerable users**: opening doors only if safe (§ 26(1); official Dutch-reach question 2023); person leading a <= 50 cc motorcycle is a pedestrian (§ 2(j)); motorcycle passenger >= 12 years (§ 7(1)e); child < 10 on bike needs supervision by someone > 15 (§ 58(2)).
39. **First aid**: CPR **30 compressions : 2 breaths**; call **155 (or 112)** first; unconscious and breathing normally = recovery position; irreversible brain damage after ~**5 min** without circulation (sample Q25 key); injured with abdominal pain/thirst: **no drinks** (bank id 1455); first aid must be given by everyone who can do so without danger (bank id 2113). FLAG: depth/rate 5-6 cm and 100-120/min is ERC 2021; an older Czech slide says 4-5 cm; not checked against the bank wording.

### F. Dynamic (video) hazard patterns seen 2022-2025
Motorcyclist overtaking in a queue (49 % wrong); cyclist/pedestrian hidden by parked car or bus; merge from slip road; following distance 2 s; bus-stop situations; overtaking at pedestrian crossing; railway crossings (new set announced Nov 2026). Pool of new videos: ids 105487-105510.

---

## 5. Pass rates and study tips

**Pass-rate evidence (sources conflict; no official first-attempt figure found):**
- ČT24 28 Oct 2026, ministry data since July 2021 (3-attempt cap): theory: 625,400 first attempts, **11,800 failed the 3rd attempt = ~1.9 %**; practical 590,300 first attempts, 30,500 failed 3rd = ~5.2 %. ~60 % of those who exhausted tries paid for more tuition. Counts are attempts, not people. https://ct24.ceskatelevize.cz/clanek/domaci/autoskolu-na-tri-pokusy-nezvladla-dve-procenta-lidi-u-testu-pet-procent-u-jizd-379062
- Ministry spokesman 2021: ~**20 %** fail the theory test (first attempt), but the driving-school association chair estimated ~10 %; one school said it was 4 of its students in 6 years who passed first time. https://cnn.iprima.cz/polak-propadl-z-testu-v-autoskole-i-pri-192-pokusu-v-cesku-projde-skoro-kazdy-21612 (24 Mar 2021)
- AutoviaTest (commercial) claims 65 % theory pass rate citing MD 2023: **unverified**, probably first-attempt.
- Answer-level stats (Bezpečné cesty, 6M+ self-selected tests): share of questions by correct-rate: >95 % correct 15 %; 85-94 % 32 %; 75-84 % 26 %; 50-75 % 24 %; < 50 % 3 %. 
- Applicants/year: ~120,000; test cycle: ~206 ORPs. Bank pace: new sets roughly quarterly; EU average pool ~2,000 vs Czech ~1,100-1,200; ministry target 1,500-2,000.

**Study tips (from sources):**
- Use the official eTesty practice by domain, then the timed sample exam; the tests are the same system as the real one. Aim for consistent >= 90 % (AutoviaTest, commercial) i.e. leave a safety margin above 43/50.
- The ministry stresses understanding, not memorising pictures; images/videos in the bank are changed and variants added so image-memorising fails. Learn the **definitions** (ohrozit/omezit, zastavit/stát, dát přednost) and the **hierarchy of signs/signals** because wording-trap questions dominate the hard list.
- Spend time on the 3 situation questions (12 points, 24 %); two misses = fail.
- Re-study after each quarterly question update (new topics: cyclists/pedestrians, L17, shared zone, safe following distance, dashboard lights, railway crossings).
- Reasons applicants fail per instructors: inattention, hard legal wording, rarely-seen topics (bike/pedestrian rules, motorcycle in bends), not basic ignorance. 
- Foreigners: interpreter route means oral theory; some schools offer translated question sets.
- For the app: use per-question stats like Bezpečné cesty ("nejzáludnější") and a weak-area mode; mirror the 10/4/3/3/2/2/1 domain split and the 2/1/4 point weights and the 43 pass line, a 30:00 timer, and show max 7 points lost.

### Key conflicts / uncertainties recap
1. Time limit not on the eTesty sample page; 30 min comes from 247/2000 § 40(2) (confirmed).
2. Bank size: 1,080 B-eligible / 1,136 all (API Oct 2026) vs 1,104 (eTesty.cz) vs 1,062 (Bezpečné cesty) vs "1,200 being revised" (ČTK Nov 2026).
3. Bulk license/terms: undefined; ask posta@md.gov.cz.
4. 8-digit id `06040174` not seen in the official source.
5. Tram priority at unmarked junctions (see 4.11).
6. English official version: none found; third-party only.
7. Reddit/YouTube: not reachable via the search tool.
8. Penalty-point values: current table 6/4/2; older material differs.
