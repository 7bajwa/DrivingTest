// Builds question lists for mock exams. Format, ready-made mocks and the tricky set come from data/mocks.json (tools/build_mocks.py).
import { load } from './data.js';
import { store } from './store.js';
import { loadEtest } from './etest.js';

export async function getFormat() {
  const m = await load('mocks');
  return m.format;
}

function shuffle(a) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

const wrongFirst = (pool, srs, len) => [...pool.filter((q) => srs[q.n]?.lapses > 0), ...pool.filter((q) => !(srs[q.n]?.lapses > 0))].slice(0, len);

/** random questions in the official domain mix and order (one paper = 25 questions) */
function officialMix(pool, fmt, len) {
  const out = [], used = new Set();
  for (let paper = 0; paper < Math.ceil(len / fmt.paperSize); paper++) {
    for (const [dom, cnt] of Object.entries(fmt.domains)) {
      const part = pool.filter((q) => q.d === dom && !used.has(q.n)).slice(0, cnt);
      part.forEach((q) => used.add(q.n)); out.push(...part);
    }
  }
  return out.slice(0, len);
}

/** key: 'etest-random' | 'etest-tricky' | 'etest-mistakes' | 'etest-<n>' (ready-made mock n, from 1) */
export async function buildExam(key, len = 50) {
  const [{ qs }, mocks] = await Promise.all([loadEtest(), load('mocks')]);
  const no = key.match(/^etest-(\d+)$/)?.[1];
  if (no) {
    const byN = new Map(qs.map((q) => [q.n, q]));
    return mocks.exams[no - 1].q.slice(0, len).map((n) => byN.get(n));
  }
  const pool = shuffle(qs);
  if (key === 'etest-tricky') { const t = new Set(mocks.tricky); return pool.filter((q) => t.has(q.n)).slice(0, len); }
  if (key === 'etest-mistakes') return wrongFirst(pool, store.get('esrs', {}), len);
  return officialMix(pool, mocks.format, len);
}
