// The e-test bank: the official "Věstník dopravy" export (data/etest.json, Czech, PDF order),
// its English translation and the Czech keyword list. Questions get the same shape as the older bank.
import { load } from './data.js';
import { esc } from './i18n.js';

/** chapter badges, same [icon, en, cs] shape as TOPICS */
export const CH = {
  e1: ['🧪', 'Practice test (drivers)', 'Cvičný test – řidiči'],
  e2: ['🚦', 'Traffic situations', 'Dopravní situace'],
  e3: ['🛑', 'Signs, signals & markings', 'Dopravní značky a signály'],
  e4: ['📘', 'Rules of road traffic', 'Pravidla provozu'],
  e5: ['🔧', 'Conditions for vehicles', 'Podmínky provozu vozidel'],
  e6: ['📄', 'Related regulations', 'Související předpisy'],
  e7: ['🌧️', 'Safe driving & vehicle control', 'Bezpečná jízda a ovládání vozidla'],
  e8: ['⛑️', 'First aid', 'Zdravotnická příprava'],
};

const wrap = (p) => `(?<!\\p{L})(?:${p})(?!\\p{L})`;

/** wraps every keyword occurrence in <mark>; longer (multi-word) patterns win */
function marker(found) {
  if (!found.length) return esc;
  const sorted = [...found].sort((a, b) => b.p.split(' ').length - a.p.split(' ').length);
  const rx = new RegExp(`(?<!\\p{L})((?:${sorted.map((w) => w.p).join('|')})(?!\\p{L}))`, 'giu');
  return (text) => text.split(rx).map((part, i) => {
    if (!(i % 2)) return esc(part);
    const w = sorted.find((x) => new RegExp(`^(?:${x.p})$`, 'iu').test(part));
    return `<mark title="${esc(w?.en || '')}">${esc(part)}</mark>`;
  }).join('');
}

let bank = null;
export function loadEtest() {
  return (bank ??= Promise.all([load('etest'), load('etest.en'), load('etest.words')]).then(([d, en, list]) => {
    const words = list.map(([cs, enw, p], i) => ({ i, cs, en: enw, p, rx: new RegExp(wrap(p), 'iu') }));
    const qs = d.q.map((x) => {
      let kws = null, mk = null;
      const text = [x.q, ...x.o].join('\n');
      return {
        n: x.n, id: x.id, ch: x.ch, pg: x.pg, d: x.d, p: x.p, a: x.a, t: `e${x.ch}`,
        q: en[x.n].q, o: en[x.n].o, cz: { q: x.q, o: x.o },
        src: x.img ? `img/etest/${x.img}` : null, oi: x.oi?.map((f) => `img/etest/${f}`), v: x.v, vp: x.vp,
        pdf: pdfLink(d, x.pg),
        get kws() { return (kws ??= words.filter((w) => w.rx.test(text))); },
        mark(s) { return (mk ??= marker(this.kws))(s); },
      };
    });
    return { ...d, qs, words };
  }).catch((e) => { bank = null; throw e; }));
}

export const sliceRange = (d, pg) => { const from = Math.floor((pg - 1) / d.slice) * d.slice + 1; return [from, Math.min(from + d.slice - 1, d.pages)]; };
const pad = (n) => String(n).padStart(3, '0');
export function pdfLink(d, pg) {
  const [from, to] = sliceRange(d, pg);
  return `etest/pdf/p${pad(from)}-${pad(to)}.pdf#page=${pg - from + 1}`;
}
