// The question bank: the official eTesty export (data/etest.json, Czech, in source order),
// its English translation and the Czech keyword list. The 5 practice-test items are left out of the app.
import { load } from './data.js';

/** chapter badges, same [icon, en, cs] shape as TOPICS */
export const CH = {
  e2: ['🚦', 'Traffic situations', 'Dopravní situace'],
  e3: ['🛑', 'Signs, signals & markings', 'Dopravní značky a signály'],
  e4: ['📘', 'Rules of road traffic', 'Pravidla provozu'],
  e5: ['🔧', 'Conditions for vehicles', 'Podmínky provozu vozidel'],
  e6: ['📄', 'Related regulations', 'Související předpisy'],
  e7: ['🌧️', 'Safe driving & vehicle control', 'Bezpečná jízda a ovládání vozidla'],
  e8: ['⛑️', 'First aid', 'Zdravotnická příprava'],
};

const wrap = (p) => `(?<!\\p{L})(?:${p})(?!\\p{L})`;

let bank = null;
export function loadEtest() {
  return (bank ??= Promise.all([load('etest'), load('etest.en'), load('etest.words')]).then(([d, en, list]) => {
    const words = list.map(([cs, enw, p], i) => ({ i, cs, en: enw, rx: new RegExp(wrap(p), 'iu') }));
    const qs = d.q.filter((x) => x.d !== 'practice').map((x) => {
      let kws = null;
      const text = [x.q, ...x.o].join('\n');
      return {
        n: x.n, id: x.id, d: x.d, p: x.p, a: x.a, t: `e${x.ch}`,
        q: en[x.n].q, o: en[x.n].o, cz: { q: x.q, o: x.o },
        src: x.img ? `img/etest/${x.img}` : null, oi: x.oi?.map((f) => `img/etest/${f}`), v: x.v, vp: x.vp,
        get kws() { return (kws ??= words.filter((w) => w.rx.test(text))); },
      };
    });
    return { qs, words };
  }).catch((e) => { bank = null; throw e; }));
}
