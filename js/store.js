// Tiny localStorage wrapper. Everything the app remembers lives under the "dt:" prefix.
const K = 'dt:';
export const store = {
  get(k, d) { try { const v = localStorage.getItem(K + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(K + k, JSON.stringify(v)); } catch { /* private mode / full */ } },
};
