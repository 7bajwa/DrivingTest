import { store } from './store.js';

// `lang` is the language of the interface; with `both` on, questions and explanations show the other one too.
let lang = store.get('lang', null) || ((navigator.language || '').toLowerCase().startsWith('cs') ? 'cs' : 'en');
let both = store.get('both', false) === true;
const other = (l) => (l === 'cs' ? 'en' : 'cs');

export const getLang = () => lang;
export const isBoth = () => both;
export const langOn = (l) => both || l === lang;
/** header buttons: each language is a toggle, at least one stays on */
export function toggleLang(l) {
  if (both) { both = false; lang = other(l); }
  else if (l !== lang) both = true;
  else return;
  store.set('lang', lang); store.set('both', both);
  document.documentElement.lang = lang;
  window.dispatchEvent(new Event('langchange'));
}
/** pick text from {en, cs} (falls back to English) */
export const L = (o) => (o == null ? '' : typeof o === 'string' ? o : (o[lang] ?? o.en ?? ''));
/** inline bilingual helper: tx('English', 'Česky') */
export const tx = (en, cs) => (lang === 'cs' ? cs : en);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
document.documentElement.lang = lang;
