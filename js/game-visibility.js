(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (typeof root !== "undefined") root.GameVisibility = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const STORAGE_KEY = "gamehub_hidden_games";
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
  function getHiddenGames() {
    try {
      const raw = typeof localStorage !== "undefined" ? localStorage.getItem(STORAGE_KEY) : null;
      return raw ? normalize(JSON.parse(raw)) : [];
    } catch (_err) {
      return [];
    }
  }
  function setHiddenGames(ids) {
    const list = normalize(ids);
    try {
      if (typeof localStorage !== "undefined") localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch (_err) { /* ignore storage quota/privacy errors */ }
    return list;
  }
  function isGameVisible(id) {
    const key = typeof id === "string" ? id.trim() : "";
    return !key || !getHiddenGames().includes(key);
  }
  function toggleGame(id) {
    const key = typeof id === "string" ? id.trim() : "";
    if (!key) return true;
    const set = new Set(getHiddenGames());
    const nowVisible = set.has(key);
    if (nowVisible) set.delete(key); else set.add(key);
    setHiddenGames(set);
    return nowVisible;
  }
  function resetHiddenGames() {
    try {
      if (typeof localStorage !== "undefined") localStorage.removeItem(STORAGE_KEY);
    } catch (_err) { /* ignore */ }
    return [];
  }
  return { STORAGE_KEY, getHiddenGames, setHiddenGames, isGameVisible, toggleGame, resetHiddenGames };
});
