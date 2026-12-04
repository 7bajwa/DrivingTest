// Lazy JSON loader with cache. Files live in /data.
const cache = {};
const V = '2';
export const load = (name) => (cache[name] ??= fetch(`data/${name}.json?v=${V}`).then((r) => { if (!r.ok) throw new Error(name); return r.json(); })
  .catch((e) => { delete cache[name]; throw e; })); // a failed fetch can be retried
export const loadOpt = (name) => load(name).catch(() => null);

export const TOPICS = {
  general: ['📘', 'General rules', 'Obecná pravidla'],
  priority: ['🔀', 'Priority & intersections', 'Přednost v jízdě'],
  situations: ['🚦', 'Traffic situations (pictures)', 'Dopravní situace (obrázky)'],
  signs: ['🛑', 'Traffic signs & markings', 'Dopravní značky a značení'],
  speed: ['⏱️', 'Speed & distance', 'Rychlost a vzdálenost'],
  overtaking: ['↔️', 'Overtaking, lanes, turning', 'Předjíždění, pruhy, odbočování'],
  parking: ['🅿️', 'Stopping & parking', 'Zastavení a stání'],
  lights: ['💡', 'Lights & signals', 'Světla a znamení'],
  fitness: ['🧠', 'Driver fitness, belts, phones', 'Způsobilost, pásy, telefon'],
  documents: ['📄', 'Documents, vehicle equipment, load', 'Doklady, výbava, náklad'],
  motorway: ['🛣️', 'Motorways', 'Dálnice a silnice pro motorová vozidla'],
  crossings: ['🚂', 'Crossings, trams, tunnels', 'Přejezdy, přechody, tramvaje, tunely'],
  vulnerable: ['🚲', 'Pedestrians, cyclists, motorcycles', 'Chodci, cyklisté, motocykly'],
  accident: ['🚑', 'Accidents & breakdowns', 'Nehody a poruchy'],
  firstaid: ['⛑️', 'First aid', 'První pomoc'],
  points: ['🪪', 'Licences, points, penalties', 'Řidičáky, body, sankce'],
  safe: ['🌧️', 'Safe driving & weather', 'Bezpečná jízda a počasí'],
  vehicle: ['🔧', 'Vehicle technology', 'Technika vozidla'],
};
