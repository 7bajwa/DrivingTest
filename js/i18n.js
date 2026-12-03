import { store } from './store.js';

let lang = store.get('lang', null) || ((navigator.language || '').toLowerCase().startsWith('cs') ? 'cs' : 'en');

export const getLang = () => lang;
export function setLang(l) {
  lang = l === 'cs' ? 'cs' : 'en';
  store.set('lang', lang);
  document.documentElement.lang = lang;
  window.dispatchEvent(new Event('langchange'));
}
/** pick text from {en, cs} (falls back to English) */
export const L = (o) => (o == null ? '' : typeof o === 'string' ? o : (o[lang] ?? o.en ?? ''));
/** inline bilingual helper: tx('English', 'Česky') */
export const tx = (en, cs) => (lang === 'cs' ? cs : en);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
document.documentElement.lang = lang;
