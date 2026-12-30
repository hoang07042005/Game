(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (typeof root !== "undefined") root.Favorites = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const STORAGE_KEY = "gamehub_favorites_v1";
  const normalize = (ids) => {
    const out = new Set();
    if (Array.isArray(ids) || ids instanceof Set) {
      for (const raw of ids) {
        if (typeof raw !== "string") continue;
        const id = raw.trim();
        if (id) out.add(id);
      }
    }
    return [...out];
  };
  function getAll() {
    try {
      const raw = typeof localStorage !== "undefined" ? localStorage.getItem(STORAGE_KEY) : null;
      return raw ? normalize(JSON.parse(raw)) : [];
    } catch (_err) {
      return [];
    }
  }
  function save(ids) {
    const list = normalize(ids);
    try {
      if (typeof localStorage !== "undefined") localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch (_err) { /* ignore quota/privacy errors */ }
    return list;
  }
  function has(id) {
    const key = typeof id === "string" ? id.trim() : "";
    return Boolean(key && getAll().includes(key));
  }
  function toggle(id) {
    const key = typeof id === "string" ? id.trim() : "";
    if (!key) return false;
    const set = new Set(getAll());
    const added = !set.has(key);
    if (added) set.add(key); else set.delete(key);
    save(set);
    return added;
  }
  function clear() {
    try {
      if (typeof localStorage !== "undefined") localStorage.removeItem(STORAGE_KEY);
    } catch (_err) { /* ignore */ }
    return [];
  }
  return { STORAGE_KEY, getAll, has, toggle, clear };
});
