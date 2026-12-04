import { langOn, toggleLang, tx, esc } from './i18n.js';

const $ = (s) => document.querySelector(s);
const app = $('#app');

// route table: [regex, loader]. Captured groups become params.
const ROUTES = [
  [/^\/$/, () => import('./views/home.js')],
  [/^\/learn$/, () => import('./views/learn.js')],
  [/^\/learn\/rules(?:\/([a-z]+))?(?:\/(\d+))?$/, () => import('./views/rules.js')],
  [/^\/learn\/signs$/, () => import('./views/signs.js')],
  [/^\/learn\/(study|browse)$/, () => import('./views/study.js')],
  [/^\/learn\/words$/, () => import('./views/words.js')],
  [/^\/learn\/tricky$/, () => import('./views/tricky.js')],
  [/^\/learn\/3d(?:\/([a-z0-9-]+))?$/, () => import('./views/explainer.js')],
  [/^\/test$/, () => import('./views/test.js')],
  [/^\/test\/theory$/, () => import('./views/theory.js')],
  [/^\/test\/theory\/([a-z0-9-]+)$/, () => import('./views/exam.js')],
  [/^\/test\/practical(?:\/([a-z0-9-]+))?$/, () => import('./views/practical.js')],
];

let current = null; // {cleanup, onLang}
let token = 0;

function renderNav(path) {
  const items = [
    ['#/', tx('Home', 'Domů'), /^\/$/],
    ['#/learn', tx('Learn', 'Učení'), /^\/learn/],
    ['#/test', tx('Test', 'Zkouška'), /^\/test/],
  ];
  $('#nav').innerHTML = items.map(([h, l, rx]) => `<a href="${h}" class="${rx.test(path) ? 'on' : ''}">${esc(l)}</a>`).join('');
  document.querySelectorAll('.lang button').forEach((b) => b.setAttribute('aria-pressed', String(langOn(b.dataset.lang))));
  $('#foot').innerHTML = esc(tx(
    'DrivingTest · Czech Republic edition · Study aid only – the official rules and exam apply. Questions: official Czech question bank (8 October 2026). The English translation and the explanations are unofficial and AI-written.',
    'DrivingTest · verze pro Českou republiku · Pouze studijní pomůcka – platí oficiální předpisy a zkouška. Otázky: oficiální česká databáze otázek (8. 10. 2026). Anglický překlad a vysvětlení jsou neoficiální, vytvořené umělou inteligencí.'));
}

async function route() {
  const path = location.hash.replace(/^#/, '') || '/';
  if (/^\/(learn|test)\/etest/.test(path)) return void location.replace(`#/${path.split('/')[1]}`); // old bookmarks
  const my = ++token;
  try { current?.cleanup?.(); } catch (e) { console.warn(e); }
  current = null;
  renderNav(path);
  for (const [rx, loader] of ROUTES) {
    const m = path.match(rx);
    if (!m) continue;
    app.innerHTML = `<p class="loading">${esc(tx('Loading…', 'Načítám…'))}</p>`;
    try {
      const mod = await loader();
      if (my !== token) return;
      app.innerHTML = '';
      current = (await mod.default(app, m.slice(1), { path })) || null;
    } catch (e) {
      console.error(e);
      if (my === token) app.innerHTML = `<div class="card"><h2>⚠️ ${esc(tx('Something went wrong', 'Něco se pokazilo'))}</h2><p class="muted">${esc(e.message)}</p><p>${esc(location.protocol === 'file:' ? tx('Open the site through a web server (e.g. python -m http.server) – file:// does not work.', 'Otevřete web přes webový server (např. python -m http.server) – file:// nefunguje.') : tx('The page files could not be loaded – check your connection or that the server is running, then reload.', 'Soubory stránky se nepodařilo načíst – zkontrolujte připojení nebo že server běží, a načtěte stránku znovu.'))}</p><a class="btn" href="#/">${esc(tx('Home', 'Domů'))}</a></div>`;
    }
    window.scrollTo(0, 0);
    return;
  }
  app.innerHTML = `<div class="card"><h2>404</h2><a class="btn" href="#/">${esc(tx('Home', 'Domů'))}</a></div>`;
}

document.querySelectorAll('.lang button').forEach((b) => b.addEventListener('click', () => toggleLang(b.dataset.lang)));
window.addEventListener('langchange', () => {
  const path = location.hash.replace(/^#/, '') || '/';
  renderNav(path);
  if (current?.onLang) current.onLang(); else route();
});
window.addEventListener('hashchange', route);
route();
