// 3D explainer lessons. Timings (seconds) were tuned by hand against the constant-speed actor model in scene3d.js.
export const LESSONS = [
  {
    id: 'right-hand', icon: '➡️', chapter: 'priority',
    title: { en: 'Unmarked junction: priority to the right', cs: 'Křižovatka bez značek: přednost zprava' },
    rule: { en: 'Without signs or lights, give way to every vehicle that comes from your RIGHT.', cs: 'Bez značek a světel dáváte přednost každému vozidlu přijíždějícímu zprava.' },
    spec: {
      road: 'cross',
      actors: [
        { id: 'you', you: true, label: 'YOU', kind: 'car', color: 0xd7141a, from: 'S', to: 'N', startDist: 24, speed: 7, stop: { dist: 9, until: 3.3 } },
        { id: 'a', label: 'A', kind: 'car', color: 0x2563eb, from: 'E', to: 'W', startDist: 24, speed: 7 },
        { id: 'b', label: 'B', kind: 'car', color: 0x16a34a, from: 'W', to: 'E', startDist: 24, speed: 7, stop: { dist: 9, until: 4.7 } },
      ],
    },
    steps: [
      { t: 0, en: 'Three cars reach a junction with no signs and no lights. You drive straight ahead (red).', cs: 'Tři auta přijíždějí ke křižovatce bez značek a světel. Vy (červené) jedete rovně.' },
      { t: 1.9, en: 'Rule: give way to the vehicle on your right. Car A comes from your right, so you must wait.', cs: 'Pravidlo: dejte přednost vozidlu zprava. Auto A jede zprava, takže musíte počkat.' },
      { t: 2.9, en: 'A has nobody on its right (the road to the north is empty) – A goes first.', cs: 'A nemá nikoho vpravo (silnice na sever je prázdná) – A jede první.' },
      { t: 3.4, en: 'A has passed. You have nobody on your right now – you go second.', cs: 'A projelo. Vpravo už nikdo není – jedete druzí.' },
      { t: 4.8, en: 'B has YOU on its right, so B waits and goes last.', cs: 'B má vás vpravo, proto čeká a jede poslední.' },
    ],
  },
  {
    id: 'main-road', icon: '🔶', chapter: 'priority',
    title: { en: 'Main road and “Give way!” sign', cs: 'Hlavní silnice a značka „Dej přednost v jízdě!“' },
    rule: { en: 'On the minor road (give-way sign) you give way to ALL traffic on the main road – both directions – before turning left.', cs: 'Na vedlejší silnici (značka Dej přednost) dáváte přednost všem na hlavní silnici – z obou směrů – i při odbočení vlevo.' },
    spec: {
      road: 'cross', arms: ['N', 'S', 'W', 'E'],
      signs: { W: ['P 4'], E: ['P 4'], N: ['P 2'], S: ['P 2'] },
      actors: [
        { id: 'you', you: true, label: 'YOU', kind: 'car', color: 0xd7141a, from: 'W', to: 'N', startDist: 26, speed: 7, stop: { dist: 9, until: 6.2 }, signal: 'left', signalFrom: 0, signalTo: 9 },
        { id: 'a', label: 'A', kind: 'car', color: 0x2563eb, from: 'S', to: 'N', startDist: 34, speed: 10 },
        { id: 'b', label: 'B', kind: 'car', color: 0xf59e0b, from: 'N', to: 'S', startDist: 46, speed: 10 },
      ],
    },
    steps: [
      { t: 0, en: 'You are on the side road and want to turn left. The sign says “Give way!”.', cs: 'Jste na vedlejší silnici a chcete odbočit vlevo. Značka říká „Dej přednost v jízdě!“.' },
      { t: 1.9, en: 'Stop at the line if needed and look both ways – the main road has priority.', cs: 'Podle potřeby zastavte u čáry a rozhlédněte se oběma směry – hlavní silnice má přednost.' },
      { t: 3.2, en: 'Car A on the main road has priority. Wait.', cs: 'Auto A na hlavní silnici má přednost. Čekejte.' },
      { t: 4.4, en: 'Car B (from the other direction) has priority too – even if you only cross its lane.', cs: 'Auto B z opačného směru má přednost také – i když jen kříží váš pruh.' },
      { t: 6.2, en: 'Now both are clear: turn left, keeping the indicator on.', cs: 'Teď je volno: odbočte vlevo s blinkrem.' },
    ],
  },
  {
    id: 'roundabout', icon: '🔄', chapter: 'priority',
    title: { en: 'Roundabout', cs: 'Kruhový objezd' },
    rule: { en: 'Traffic already in the roundabout has priority (give-way sign at the entry). Signal right when you leave.', cs: 'Vozidla v kruhovém objezdu mají přednost (značka Dej přednost při vjezdu). Při výjezdu dávejte pravý blinkr.' },
    spec: {
      road: 'round', duration: 14, cam: { pos: [0, 46, 34], target: [0, 0, 0] },
      signs: { S: ['P 4'], W: ['P 4'], N: ['P 4'], E: ['P 4'] },
      actors: [
        { id: 'a', label: 'A', kind: 'car', color: 0x2563eb, from: 'W', to: 'E', startDist: 30, speed: 8, signal: 'right', signalFrom: 4.2, signalTo: 7 },
        { id: 'you', you: true, label: 'YOU', kind: 'car', color: 0xd7141a, from: 'S', to: 'N', startDist: 34, speed: 7, stop: { dist: 17, until: 4.6 }, signal: 'right', signalFrom: 8.2, signalTo: 11.5 },
      ],
    },
    steps: [
      { t: 0, en: 'You approach a roundabout from the south. Give way to traffic already on the circle.', cs: 'Blížíte se ke kruhovému objezdu od jihu. Dejte přednost vozidlům na kruhu.' },
      { t: 2.4, en: 'Car A is already in the roundabout and comes from your left – it has priority. Wait at the line.', cs: 'Auto A už je v kruhu a jede zleva – má přednost. Čekejte u čáry.' },
      { t: 4.6, en: 'A has passed. Enter and drive counter-clockwise (right-hand traffic).', cs: 'A projelo. Vjeďte a jeďte proti směru hodinových ručiček (provoz vpravo).' },
      { t: 8.2, en: 'Before your exit, signal RIGHT and leave the roundabout.', cs: 'Před vaším výjezdem dejte PRAVÝ blinkr a opusťte kruhový objezd.' },
    ],
  },
  {
    id: 'zebra', icon: '🚸', chapter: 'crossings',
    title: { en: 'Pedestrian crossing', cs: 'Přechod pro chodce' },
    rule: { en: 'Slow down at a crossing. Let pedestrians on the crossing – or clearly about to enter it – cross. Never overtake in front of a crossing.', cs: 'Před přechodem zpomalte. Umožněte přejít chodcům na přechodu nebo těsně před vstupem. Před přechodem nepředjíždějte.' },
    spec: {
      road: 'straight', zebra: [{ arm: 'S', dist: 10 }], signs: { S: [] },
      actors: [
        { id: 'you', you: true, label: 'YOU', kind: 'car', color: 0xd7141a, from: 'S', to: 'N', startDist: 42, speed: 9, stop: { dist: 15, until: 9.6 } },
        { id: 'p', label: '🚶', kind: 'ped', path: [[-7, 10], [7, 10]], speed: 1.4, delay: 3 },
      ],
      cam: { pos: [14, 30, 44], target: [0, 0, 12] },
    },
    steps: [
      { t: 0, en: 'A pedestrian waits at the zebra crossing. You approach at town speed.', cs: 'Chodec čeká u přechodu. Přijíždíte městskou rychlostí.' },
      { t: 2.4, en: 'Brake in time and stop BEFORE the crossing – leave space so others can see the pedestrian.', cs: 'Včas zabrzděte a zastavte PŘED přechodem – nechte místo, aby ostatní chodce viděli.' },
      { t: 5.0, en: 'Keep waiting until the pedestrian has left your lane and the carriageway.', cs: 'Čekejte, dokud chodec neopustí váš pruh i vozovku.' },
      { t: 9.6, en: 'Clear – drive off carefully.', cs: 'Volno – opatrně se rozjeďte.' },
    ],
  },
  {
    id: 'emergency', icon: '🚑', chapter: 'priority',
    title: { en: 'Emergency vehicle behind you', cs: 'Vozidlo s právem přednostní jízdy' },
    rule: { en: 'An emergency vehicle with blue lights and siren must always be let through: move to the right and stop if necessary.', cs: 'Vozidlu s modrým majákem a sirénou vždy umožněte průjezd: zajeďte vpravo a v případě potřeby zastavte.' },
    spec: {
      road: 'straight', duration: 9,
      cam: { pos: [12, 26, 36], target: [0, 0, 18] },
      actors: [
        { id: 'you', you: true, label: 'YOU', kind: 'car', color: 0xd7141a, path: [[1.75, 44], [1.75, 32], [2.7, 26], [2.7, 18]], speed: 8, stop: { d: 999, until: 7 } },
        { id: 'amb', label: '🚑', kind: 'ambulance', path: [[0.2, 90], [0.2, -50]], speed: 18, delay: 0.4 },
      ],
    },
    steps: [
      { t: 0, en: 'You hear a siren and see blue flashing lights in the mirror.', cs: 'Slyšíte sirénu a v zrcátku vidíte modré světlo.' },
      { t: 1.6, en: 'Signal right, drive as far to the right as possible and slow down or stop.', cs: 'Dejte pravý blinkr, zajeďte co nejvíce vpravo a zpomalte nebo zastavte.' },
      { t: 4.6, en: 'The ambulance passes using the centre of the road. Stay put until it is gone.', cs: 'Sanitka projíždí středem vozovky. Zůstaňte stát, dokud nepřejede.' },
    ],
  },
  {
    id: 'cyclist', icon: '🚲', chapter: 'vulnerable',
    title: { en: 'Overtaking a cyclist', cs: 'Předjíždění cyklisty' },
    rule: { en: 'Leave at least 1 m in a town and 1.5 m outside – only when the oncoming lane is free. Otherwise stay behind.', cs: 'Dodržte boční odstup nejméně 1 m v obci a 1,5 m mimo obec – jen když je protisměr volný. Jinak zůstaňte za cyklistou.' },
    spec: {
      road: 'straight', duration: 11,
      cam: { pos: [-16, 24, 30], target: [0, 0, 12] },
      actors: [
        { id: 'c', label: '🚲', kind: 'bike', color: 0x16a34a, path: [[2.5, 40], [2.5, -60]], speed: 4.5 },
        { id: 'you', you: true, label: 'YOU', kind: 'car', color: 0xd7141a, path: [[1.75, 75], [1.75, 55], [-0.6, 46], [-0.6, 14], [1.75, 6], [1.75, -60]], speed: 11, signal: 'left', signalFrom: 1.5, signalTo: 3.5 },
      ],
    },
    steps: [
      { t: 0, en: 'A cyclist rides on the right edge. You catch up from behind.', cs: 'Cyklista jede u pravého okraje. Dojíždíte ho zezadu.' },
      { t: 1.4, en: 'Check mirror and the oncoming lane, signal LEFT.', cs: 'Zkontrolujte zrcátko a protisměr, dejte LEVÝ blinkr.' },
      { t: 3.6, en: 'Pass with a wide gap (1.5 m outside town) – even if you must use part of the oncoming lane.', cs: 'Předjeďte s velkým odstupem (1,5 m mimo obec) – i když musíte zajet do části protisměru.' },
      { t: 6.0, en: 'Return to your lane only when the cyclist is clearly in your mirror.', cs: 'Do pruhu se vraťte, až když cyklistu zřetelně vidíte v zrcátku.' },
    ],
  },
];
