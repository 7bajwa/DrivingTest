// Practical-exam demo scenarios. Each one is rendered by scene3d.js; the animation (spec.actors timing) shows the CORRECT outcome
// and is played after the player answers. type: 'decision' | 'mirror' | 'reaction'.
const BLUE = 0x2563eb, GREEN = 0x16a34a, AMBER = 0xf59e0b, RED = 0xd7141a, PURPLE = 0x7c3aed;
const you = (o) => ({ id: 'you', you: true, label: 'YOU', kind: 'car', color: RED, ...o });
const car = (id, color, o) => ({ id, label: id.toUpperCase(), kind: 'car', color, ...o });

export const SCENARIOS = [
  {
    id: 'equal-straight', type: 'decision', icon: '🔀', chapter: 'priority',
    title: { en: 'Who goes first? (equal junction)', cs: 'Kdo pojede první? (rovnocenná křižovatka)' },
    setup: { en: 'No signs, no lights. You (red) go straight from the south. A comes from the west, B from the north, both go straight.', cs: 'Bez značek a světel. Vy (červené) jedete rovně od jihu. A přijíždí zleva (ze západu), B shora (ze severu), oba jedou rovně.' },
    q: { en: 'In which order do the cars pass the junction?', cs: 'V jakém pořadí projedou auta křižovatkou?' },
    opts: [{ en: 'You, A, B', cs: 'Vy, A, B' }, { en: 'B, A, you', cs: 'B, A, vy' }, { en: 'A, B, you', cs: 'A, B, vy' }], correct: 0,
    explain: { en: 'Nobody is on your right, so you go first. A has you on its right (you come from its south) → A gives way to you. B has A on its right (west) → B goes last.', cs: 'Vpravo od vás nikdo není, jedete první. A má vás vpravo, proto vám dává přednost. B má vpravo auto A, proto jede poslední.' },
    spec: { road: 'cross', actors: [
      you({ from: 'S', to: 'N', startDist: 17, speed: 6 }),
      car('a', BLUE, { from: 'W', to: 'E', startDist: 17, speed: 6, stop: { dist: 9, until: 2.6 } }),
      car('b', GREEN, { from: 'N', to: 'S', startDist: 17, speed: 6, stop: { dist: 9, until: 4.0 } }),
    ] },
  },
  {
    id: 'stop-sign', type: 'decision', icon: '🛑', chapter: 'priority',
    title: { en: 'STOP sign', cs: 'Značka STOP' },
    setup: { en: 'You approach a junction with a “Stop, give way!” sign. Nobody is visible in either direction, you can see far.', cs: 'Blížíte se ke křižovatce se značkou „Stůj, dej přednost v jízdě!“. V obou směrech nikoho nevidíte, výhled je daleko.' },
    q: { en: 'What is correct?', cs: 'Co je správně?' },
    opts: [{ en: 'Slow down and continue without stopping – the road is empty', cs: 'Zpomalím a pojedu dál bez zastavení – silnice je prázdná' }, { en: 'Stop completely at the stop line, look, then give way and go', cs: 'Úplně zastavím u stop čáry, rozhlédnu se, dám přednost a pojedu' }, { en: 'Stop only if another car comes', cs: 'Zastavím jen, když přijede jiné auto' }], correct: 1,
    explain: { en: 'A STOP sign always requires a full stop at the stop line (or where you can see the road if there is no line), even when the road is empty. Rolling through is a classic exam fail.', cs: 'Značka STOP vždy vyžaduje úplné zastavení u stop čáry (nebo v místě s výhledem, není-li čára), i když je silnice prázdná. Projetí „na krokovou“ je klasický důvod neúspěchu u zkoušky.' },
    spec: { road: 'cross', signs: { S: ['P 6'], N: ['P 6'], W: ['P 2'], E: ['P 2'] }, actors: [
      you({ from: 'S', to: 'N', startDist: 24, speed: 7, stop: { dist: 8.5, until: 3.2 } }),
    ] },
  },
  {
    id: 'main-left', type: 'decision', icon: '↰', chapter: 'priority',
    title: { en: 'Turning left on the main road', cs: 'Odbočení vlevo na hlavní silnici' },
    setup: { en: 'You drive on the main road (priority sign) and turn left. Car A comes straight from the opposite direction.', cs: 'Jedete po hlavní silnici (značka Hlavní pozemní komunikace) a odbočujete vlevo. Z protisměru jede auto A rovně.' },
    q: { en: 'Who must give way?', cs: 'Kdo musí dát přednost?' },
    opts: [{ en: 'A – you are on the main road', cs: 'A – vy jedete po hlavní' }, { en: 'You – a turning vehicle gives way to oncoming traffic', cs: 'Vy – odbočující dává přednost protijedoucímu' }, { en: 'Whoever is faster', cs: 'Kdo je rychlejší' }], correct: 1,
    explain: { en: 'A driver turning left always gives way to oncoming vehicles going straight or turning right – also on a main road.', cs: 'Řidič odbočující vlevo vždy dává přednost protijedoucím vozidlům jedoucím rovně nebo odbočujícím vpravo – i na hlavní silnici.' },
    spec: { road: 'cross', signs: { S: ['P 2'], N: ['P 2'], W: ['P 4'], E: ['P 4'] }, actors: [
      you({ from: 'S', to: 'W', startDist: 16, speed: 7, stop: { dist: 9, until: 3.3 }, signal: 'left', signalFrom: 0, signalTo: 8 }),
      car('a', BLUE, { from: 'N', to: 'S', startDist: 26, speed: 8 }),
    ] },
  },
  {
    id: 'tram-left', type: 'decision', icon: '🚋', chapter: 'crossings',
    title: { en: 'Turning left across tram tracks', cs: 'Odbočení vlevo přes tramvajové koleje' },
    setup: { en: 'You want to turn left at a junction. A tram comes straight from the opposite direction.', cs: 'Na křižovatce chcete odbočit vlevo. Z protisměru jede tramvaj rovně.' },
    q: { en: 'What do you do?', cs: 'Co uděláte?' },
    opts: [{ en: 'Turn first – you are faster and the tram is still far', cs: 'Odbočím první – jsem rychlejší a tramvaj je ještě daleko' }, { en: 'Give way to the tram (and to other oncoming traffic), then turn', cs: 'Dám přednost tramvaji (i ostatním protijedoucím) a pak odbočím' }, { en: 'Flash the lights so the tram driver slows down', cs: 'Zablikám, aby tramvaj zpomalila' }], correct: 1,
    explain: { en: 'A driver turning left must give way to oncoming vehicles AND to trams coming from either direction. Never try to beat a tram – it cannot swerve and brakes slowly.', cs: 'Řidič odbočující vlevo musí dát přednost protijedoucím vozidlům i tramvajím z obou směrů. Tramvaj nikdy nepřeskakujte – nemůže uhnout a brzdí dlouho.' },
    spec: { road: 'cross', tram: 'NS', actors: [
      you({ from: 'S', to: 'W', startDist: 17, speed: 6, stop: { dist: 9, until: 4.6 }, signal: 'left', signalFrom: 0, signalTo: 9 }),
      { id: 'tram', label: '🚋', kind: 'tram', from: 'N', to: 'S', lane: 'mid', startDist: 46, speed: 9 },
    ] },
  },
  {
    id: 'emergency', type: 'decision', icon: '🚑', chapter: 'priority',
    title: { en: 'Siren behind you', cs: 'Siréna za vámi' },
    setup: { en: 'You drive on a two-lane road. In the mirror: an ambulance with blue lights and siren catching up fast.', cs: 'Jedete po dvoupruhové silnici. V zrcátku vidíte rychle se blížící sanitku s modrým majákem a sirénou.' },
    q: { en: 'What do you do?', cs: 'Co uděláte?' },
    opts: [{ en: 'Speed up to get out of its way', cs: 'Zrychlím, abych uvolnil cestu' }, { en: 'Stop in the middle of the lane', cs: 'Zastavím uprostřed pruhu' }, { en: 'Indicate right, move to the right edge and slow down or stop', cs: 'Dám pravý blinkr, zajedu k pravému okraji a zpomalím nebo zastavím' }], correct: 2,
    explain: { en: 'Always let emergency vehicles pass: move right, reduce speed or stop, and stay until it has passed.', cs: 'Vozidlu s právem přednostní jízdy vždy umožněte průjezd: zajeďte vpravo, zpomalte nebo zastavte a vyčkejte, až projede.' },
    spec: { road: 'straight', duration: 9, cam: { pos: [12, 26, 36], target: [0, 0, 18] }, actors: [
      you({ path: [[1.75, 44], [1.75, 32], [2.7, 26], [2.7, 18]], speed: 8, stop: { d: 999, until: 7 }, signal: 'right', signalFrom: 1.2, signalTo: 5 }),
      { id: 'amb', label: '🚑', kind: 'ambulance', path: [[0.2, 90], [0.2, -50]], speed: 18, delay: 0.4 },
    ] },
  },
  {
    id: 'zebra', type: 'decision', icon: '🚸', chapter: 'crossings',
    title: { en: 'Pedestrian at the crossing', cs: 'Chodec u přechodu' },
    setup: { en: 'A pedestrian stands at the edge of a zebra crossing and is clearly about to cross. You approach at 50 km/h.', cs: 'Chodec stojí na okraji přechodu a zjevně chce přejít. Blížíte se rychlostí 50 km/h.' },
    q: { en: 'What is right?', cs: 'Co je správně?' },
    opts: [{ en: 'Slow down and stop to let the pedestrian cross', cs: 'Zpomalit a zastavit, aby chodec mohl přejít' }, { en: 'Flash the lights and keep going', cs: 'Zablikat světly a pokračovat' }, { en: 'Pass quickly before they step out', cs: 'Rychle projet, než vstoupí do vozovky' }], correct: 0,
    explain: { en: 'You must give way to pedestrians on a crossing and to those clearly about to enter it. Stop before the crossing and never overtake in front of it.', cs: 'Chodcům na přechodu i těm, kteří na něj zjevně vstupují, musíte umožnit přejít. Zastavte před přechodem a před ním nikdy nepředjíždějte.' },
    spec: { road: 'straight', zebra: [{ arm: 'S', dist: 10 }], cam: { pos: [14, 30, 44], target: [0, 0, 12] }, actors: [
      you({ from: 'S', to: 'N', startDist: 42, speed: 9, stop: { dist: 15, until: 9.6 } }),
      { id: 'p', label: '🚶', kind: 'ped', path: [[-7, 10], [7, 10]], speed: 1.4, delay: 3 },
    ] },
  },
  {
    id: 'roundabout', type: 'decision', icon: '🔄', chapter: 'priority',
    title: { en: 'Entering a roundabout', cs: 'Vjezd do kruhového objezdu' },
    setup: { en: 'You enter a roundabout from the south (give-way sign). Car A is already on the circle, coming from your left.', cs: 'Vjíždíte do kruhového objezdu od jihu (značka Dej přednost). Z levé strany je na kruhu už auto A.' },
    q: { en: 'Who has priority?', cs: 'Kdo má přednost?' },
    opts: [{ en: 'You – you signal first', cs: 'Vy – dali jste blinkr dřív' }, { en: 'A – it is already in the roundabout', cs: 'A – už je v kruhovém objezdu' }, { en: 'The faster vehicle', cs: 'Rychlejší vozidlo' }], correct: 1,
    explain: { en: 'With the give-way sign at the entry, traffic inside the roundabout has priority. Signal right just before your exit.', cs: 'Při značce Dej přednost při vjezdu mají přednost vozidla v kruhovém objezdu. Pravý blinkr dejte těsně před výjezdem.' },
    spec: { road: 'round', duration: 14, cam: { pos: [0, 46, 34], target: [0, 0, 0] }, signs: { S: ['P 4'], W: ['P 4'], N: ['P 4'], E: ['P 4'] }, actors: [
      car('a', BLUE, { from: 'W', to: 'E', startDist: 30, speed: 8, signal: 'right', signalFrom: 4.2, signalTo: 7 }),
      you({ from: 'S', to: 'N', startDist: 34, speed: 7, stop: { dist: 17, until: 4.6 }, signal: 'right', signalFrom: 8.2, signalTo: 11.5 }),
    ] },
  },
  {
    id: 'cyclist', type: 'decision', icon: '🚲', chapter: 'vulnerable',
    title: { en: 'Overtaking a cyclist', cs: 'Předjíždění cyklisty' },
    setup: { en: 'Outside a town, a cyclist rides at the right edge. The oncoming lane is clear. You want to overtake.', cs: 'Mimo obec jede cyklista u pravého okraje. Protisměr je volný. Chcete ho předjet.' },
    q: { en: 'What minimum side gap must you leave?', cs: 'Jaký minimální boční odstup musíte dodržet?' },
    opts: [{ en: '0.5 m', cs: '0,5 m' }, { en: '1 m', cs: '1 m' }, { en: '1.5 m', cs: '1,5 m' }], correct: 2,
    explain: { en: 'At least 1 m inside a town and 1.5 m outside. Use the oncoming lane if needed – but only when it is free.', cs: 'V obci alespoň 1 m, mimo obec 1,5 m. Podle potřeby zajeďte do protisměru – ale jen je-li volný.' },
    spec: { road: 'straight', duration: 11, cam: { pos: [-16, 24, 30], target: [0, 0, 12] }, actors: [
      { id: 'c', label: '🚲', kind: 'bike', color: GREEN, path: [[2.5, 40], [2.5, -60]], speed: 4.5 },
      you({ path: [[1.75, 75], [1.75, 55], [-0.6, 46], [-0.6, 14], [1.75, 6], [1.75, -60]], speed: 11, signal: 'left', signalFrom: 1.5, signalTo: 3.5 }),
    ] },
  },
  {
    id: 'railway', type: 'decision', icon: '🚂', chapter: 'crossings',
    title: { en: 'Level crossing', cs: 'Železniční přejezd' },
    setup: { en: 'You approach a level crossing. The red lights flash and the barriers are down. A train is coming.', cs: 'Blížíte se k železničnímu přejezdu. Červená světla blikají a závory jsou dole. Přijíždí vlak.' },
    q: { en: 'What do you do?', cs: 'Co uděláte?' },
    opts: [{ en: 'Zig-zag round the barrier if no train is visible', cs: 'Objedu závoru, pokud vlak nevidím' }, { en: 'Stop before the barrier and wait until the lights go out', cs: 'Zastavím před závorou a počkám, až světla zhasnou' }, { en: 'Cross quickly – the train is far away', cs: 'Rychle přejedu – vlak je daleko' }], correct: 1,
    explain: { en: 'Red flashing lights mean STOP. Never pass or go round barriers. If your car stalls on the track, get everybody out and away first.', cs: 'Červená blikající světla znamenají STŮJ. Závory nikdy neobjíždějte. Když vám auto uvázne na kolejích, vystupte všichni a odejděte od kolejí.' },
    spec: { road: 'straight', rail: -4, cam: { pos: [16, 26, 40], target: [0, 0, 4] }, actors: [
      you({ from: 'S', to: 'N', startDist: 40, speed: 9, stop: { dist: 14, until: 12 } }),
      { id: 'train', label: '🚆', kind: 'train', path: [[-90, -4], [90, -4]], speed: 18, delay: 3 },
    ] },
  },
  // ---- mirror / observation drills
  {
    id: 'turn-right-cyclist', type: 'mirror', icon: '👀', chapter: 'vulnerable',
    title: { en: 'Mirror check: turning right', cs: 'Kontrola zrcátek: odbočení vpravo' },
    setup: { en: 'You want to turn right at the next junction in town. Check around you first (tap the checks), then decide.', cs: 'V obci chcete na další křižovatce odbočit vpravo. Nejdřív se rozhlédněte (klepněte na kontroly), potom se rozhodněte.' },
    looks: {
      rear: { en: 'Rear mirror: a car far behind, nothing close.', cs: 'Zpětné zrcátko: auto daleko za vámi, nic blízko.' },
      left: { en: 'Left mirror: nothing.', cs: 'Levé zrcátko: nic.' },
      right: { en: '⚠️ Right mirror: a cyclist is approaching along your right side!', cs: '⚠️ Pravé zrcátko: po vaší pravé straně se blíží cyklista!' },
      shoulder: { en: '⚠️ Shoulder check: the cyclist is in your blind spot, level with the rear door.', cs: '⚠️ Pohled přes rameno: cyklista je v mrtvém úhlu, u zadních dveří.' },
    },
    needs: ['right', 'shoulder'],
    q: { en: 'What now?', cs: 'Co teď?' },
    opts: [{ en: 'Indicate right and turn – you checked the rear mirror', cs: 'Dám pravý blinkr a odbočím – zpětné zrcátko bylo volné' }, { en: 'Indicate, let the cyclist pass, then turn right', cs: 'Dám blinkr, nechám cyklistu projet a pak odbočím vpravo' }, { en: 'Turn right quickly before the cyclist arrives', cs: 'Rychle odbočím vpravo, než cyklista dojede' }], correct: 1,
    explain: { en: 'A cyclist or moped alongside has priority when you turn across their path. The blind spot is only visible with a shoulder check – never rely on the rear mirror alone.', cs: 'Cyklista nebo moped vedle vás má při odbočení přes jeho dráhu přednost. Mrtvý úhel uvidíte jen pohledem přes rameno – nespoléhejte jen na zpětné zrcátko.' },
    spec: { road: 'cross', cam: { pos: [14, 28, 30], target: [0, 0, 8] }, actors: [
      you({ from: 'S', to: 'E', startDist: 16, speed: 3.5, stop: { dist: 10, until: 4.6 }, signal: 'right', signalFrom: 0.5, signalTo: 9 }),
      { id: 'c', label: '🚲', kind: 'bike', color: GREEN, path: [[3.0, 30], [3.0, -50]], speed: 5.5 },
    ], highlight: { right: 'c', shoulder: 'c' } },
  },
  {
    id: 'lane-change', type: 'mirror', icon: '👀', chapter: 'overtaking',
    title: { en: 'Mirror check: changing lane', cs: 'Kontrola zrcátek: změna pruhu' },
    setup: { en: 'Two-lane road in one direction. You want to move to the left lane to pass a slow truck. Check, then decide.', cs: 'Silnice se dvěma pruhy v jednom směru. Chcete se přesunout do levého pruhu a předjet pomalý náklaďák. Rozhlédněte se a rozhodněte.' },
    looks: {
      rear: { en: 'Rear mirror: a car in the left lane, closing quickly.', cs: 'Zpětné zrcátko: v levém pruhu se rychle blíží auto.' },
      left: { en: '⚠️ Left mirror: the car is right behind your rear corner.', cs: '⚠️ Levé zrcátko: auto je těsně za zadním rohem vašeho vozu.' },
      right: { en: 'Right mirror: only the truck.', cs: 'Pravé zrcátko: jen náklaďák.' },
      shoulder: { en: '⚠️ Shoulder check: a second car sits in the blind spot on the left.', cs: '⚠️ Pohled přes rameno: v mrtvém úhlu vlevo je další auto.' },
    },
    needs: ['left', 'shoulder'],
    q: { en: 'What do you do?', cs: 'Co uděláte?' },
    opts: [{ en: 'Wait for the cars to pass, then indicate and change lane', cs: 'Počkám, až auta projedou, pak dám blinkr a změním pruh' }, { en: 'Indicate and move over – they must give way to your blinker', cs: 'Dám blinkr a přejedu – musí mi dát přednost kvůli blinkru' }, { en: 'Brake hard behind the truck', cs: 'Prudce zabrzdím za náklaďákem' }], correct: 0,
    explain: { en: 'The driver changing lane gives way to traffic in the target lane. Indicating does not give you priority; it only warns others.', cs: 'Řidič měnící pruh dává přednost vozidlům v cílovém pruhu. Blinkr přednost nezakládá, pouze varuje ostatní.' },
    spec: { road: 'straight', cam: { pos: [-14, 24, 34], target: [0, 0, 14] }, actors: [
      { id: 'truck', label: 'T', kind: 'truck', color: 0x3b82f6, path: [[1.75, 30], [1.75, -60]], speed: 5 },
      you({ path: [[1.75, 42], [1.75, -60]], speed: 6 }),
      car('a', BLUE, { path: [[-1.75, 48], [-1.75, -60]], speed: 14 }),
    ], highlight: { left: 'a', shoulder: 'a' } },
  },
  {
    id: 'door', type: 'mirror', icon: '🚪', chapter: 'vulnerable',
    title: { en: 'Before opening the door', cs: 'Před otevřením dveří' },
    setup: { en: 'You parked at the kerb on a city street and want to get out on the driver’s side. Check first.', cs: 'Zaparkovali jste u chodníku v městské ulici a chcete vystoupit na straně řidiče. Nejdřív se rozhlédněte.' },
    looks: {
      rear: { en: 'Rear mirror: a cyclist is coming 20 m behind.', cs: 'Zpětné zrcátko: 20 m za vámi jede cyklista.' },
      left: { en: '⚠️ Left mirror: the cyclist will pass right next to your door.', cs: '⚠️ Levé zrcátko: cyklista projede těsně u vašich dveří.' },
      right: { en: 'Right mirror: kerb, nothing.', cs: 'Pravé zrcátko: obrubník, nic.' },
      shoulder: { en: '⚠️ Shoulder check: confirms the cyclist – wait!', cs: '⚠️ Pohled přes rameno: potvrzuje cyklistu – počkejte!' },
    },
    needs: ['left', 'shoulder'],
    q: { en: 'What do you do?', cs: 'Co uděláte?' },
    opts: [{ en: 'Open the door a little and step out', cs: 'Pootevřu dveře a vystoupím' }, { en: 'Wait until the cyclist has passed, then open the door slowly', cs: 'Počkám, až cyklista projede, a pak dveře pomalu otevřu' }, { en: 'Open the door fully – the cyclist must go around', cs: 'Otevřu dveře naplno – cyklista musí objet' }], correct: 1,
    explain: { en: 'You are liable if you open a door into traffic. Check mirror and shoulder, open slowly, ideally with the far hand so your body turns and you look back.', cs: 'Za otevření dveří do provozu odpovídáte. Zkontrolujte zrcátko i mrtvý úhel a otevírejte pomalu, nejlépe vzdálenější rukou, aby se vám tělo otočilo a viděli jste dozadu.' },
    spec: { road: 'straight', cam: { pos: [-12, 20, 26], target: [0, 0, 18] }, actors: [
      you({ path: [[2.6, 22], [2.6, 21.9]], speed: 1 }),
      { id: 'c', label: '🚲', kind: 'bike', color: GREEN, path: [[1.0, 50], [1.0, -50]], speed: 5, delay: 1 },
    ], highlight: { left: 'c', shoulder: 'c' } },
  },
  // ---- reaction drill
  {
    id: 'reaction', type: 'reaction', icon: '⚡',
    title: { en: 'Quick reaction: hazard ahead', cs: 'Rychlá reakce: nebezpečí před vámi' },
    setup: { en: 'You drive on a street. Something steps out – hit BRAKE as soon as you see it (button, Space bar or tap). See how far you travel before the car stops.', cs: 'Jedete ulicí. Něco vstoupí do vozovky – zabrzděte hned, jak to uvidíte (tlačítko, mezerník nebo klepnutí). Uvidíte, jak daleko ujedete, než auto zastaví.' },
    explain: { en: 'Stopping distance = reaction distance (speed × reaction time) + braking distance (grows with the SQUARE of speed). Slow down near pedestrians, schools and parked cars.', cs: 'Brzdná dráha = dráha reakce (rychlost × reakční doba) + dráha brzdění (roste s DRUHOU MOCNINOU rychlosti). U chodců, škol a stojících aut zpomalte.' },
  },
];
