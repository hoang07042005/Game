(function () {
  const STORAGE_KEY = "gamehub_play_stats_v1";
  const ID_ALIASES = { "classic-animal": "classic-animal-matching", "classic-animal-matching-game": "classic-animal-matching" };
  const GAME_META = {
    "arrow-escape": { version: "1.0.0", size: "184.4 KB" },
    "blockudoku": { version: "1.0.0", size: "55.5 KB" },
    "candy-kingdom": { version: "1.0.0", size: "116.1 KB" },
    "classic-animal-matching": { version: "1.0.0", size: "101.4 KB" },
    "deep-miner": { version: "1.0.0", size: "180.8 KB" },
    "evoclash": { version: "1.0.0", size: "118.1 KB" },
    "fruit-ninja": { version: "1.0.0", size: "100.6 KB" },
    "knife-hit": { version: "1.0.0", size: "111.1 KB" },
    "mini-auto-chess": { version: "1.0.0", size: "110.4 KB" },
    "parking-jam": { version: "1.0.0", size: "80.4 KB" },
    "quiz-arena": { version: "1.0.0", size: "94.4 KB" },
    "slither-io": { version: "1.0.0", size: "97.9 KB" },
    "suika-merge": { version: "1.0.0", size: "50.1 KB" },
    "tower-defense": { version: "1.0.0", size: "111.5 KB" },
    "vua-tu-vung": { version: "1.0.0", size: "101.0 KB" },
    "water-sort": { version: "1.0.0", size: "50.3 KB" },
    "wood-bolts": { version: "1.0.0", size: "120.0 KB" },
  };
  const WEEKDAYS = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
  const normId = (id) => { const s = String(id || "").trim(); return ID_ALIASES[s] || s; };
  const dateKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const nonNegInt = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Math.floor(Number(v)) : 0);

  function sanitizeDaily(raw) {
    if (!raw || typeof raw !== "object") return {};
    const out = {};
    for (const [k, v] of Object.entries(raw)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || !v || typeof v !== "object") continue;
      out[k] = { seconds: nonNegInt(v.seconds), sessions: nonNegInt(v.sessions) };
    }
    return out;
  }

  function sanitizeEntry(raw) {
    const src = raw && typeof raw === "object" ? raw : {};
    return {
      totalSeconds: nonNegInt(src.totalSeconds),
      sessions: nonNegInt(src.sessions),
      lastPlayedAt: typeof src.lastPlayedAt === "string" ? src.lastPlayedAt : null,
      daily: sanitizeDaily(src.daily),
    };
  }

  function getAll() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
      const out = {};
      for (const [k, v] of Object.entries(parsed)) {
        const id = normId(k);
        if (!id) continue;
        const e = sanitizeEntry(v);
        if (!out[id]) out[id] = e;
        else {
          out[id].totalSeconds += e.totalSeconds;
          out[id].sessions += e.sessions;
          if (e.lastPlayedAt && (!out[id].lastPlayedAt || e.lastPlayedAt > out[id].lastPlayedAt)) out[id].lastPlayedAt = e.lastPlayedAt;
          for (const [dk, dv] of Object.entries(e.daily)) {
            if (!out[id].daily[dk]) out[id].daily[dk] = { seconds: 0, sessions: 0 };
            out[id].daily[dk].seconds += dv.seconds;
            out[id].daily[dk].sessions += dv.sessions;
          }
        }
      }
      return out;
    } catch { return {}; }
  }

  function saveAll(map) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(map)); } catch {}
  }

  function getGameStats(gameId) {
    const id = normId(gameId);
    const all = getAll();
    return all[id] ? sanitizeEntry(all[id]) : { totalSeconds: 0, sessions: 0, lastPlayedAt: null, daily: {} };
  }

  function getPlayedGames() {
    const all = getAll();
    return Object.entries(all)
      .filter(([, s]) => s.sessions > 0 || s.totalSeconds > 0 || s.lastPlayedAt)
      .map(([gameId, stats]) => ({ gameId, ...stats }))
      .sort((a, b) => String(b.lastPlayedAt || "").localeCompare(String(a.lastPlayedAt || "")));
  }

  function getWeeklyData(gameId) {
    const stats = getGameStats(gameId);
    const today = new Date();
    const out = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
      const dk = dateKey(d);
      const row = stats.daily[dk] || { seconds: 0, sessions: 0 };
      out.push({ date: dk, label: WEEKDAYS[d.getDay()], seconds: row.seconds, sessions: row.sessions, minutes: Math.round((row.seconds / 60) * 10) / 10 });
    }
    return out;
  }

  function recordOpen(gameId) {
    const id = normId(gameId);
    if (!id) return null;
    const all = getAll();
    const cur = all[id] || { totalSeconds: 0, sessions: 0, lastPlayedAt: null, daily: {} };
    const dk = dateKey();
    const now = new Date().toISOString();
    cur.sessions += 1;
    cur.lastPlayedAt = now;
    if (!cur.daily[dk]) cur.daily[dk] = { seconds: 0, sessions: 0 };
    cur.daily[dk].sessions += 1;
    all[id] = cur;
    saveAll(all);
    return cur;
  }

  function addDuration(gameId, seconds) {
    const id = normId(gameId);
    const sec = nonNegInt(seconds);
    if (!id || sec <= 0) return null;
    const all = getAll();
    const cur = all[id] || { totalSeconds: 0, sessions: 0, lastPlayedAt: null, daily: {} };
    const dk = dateKey();
    cur.totalSeconds += sec;
    cur.lastPlayedAt = new Date().toISOString();
    if (!cur.daily[dk]) cur.daily[dk] = { seconds: 0, sessions: 0 };
    cur.daily[dk].seconds += sec;
    all[id] = cur;
    saveAll(all);
    return cur;
  }

  function formatHours(seconds) {
    const h = nonNegInt(seconds) / 3600;
    return `${h.toFixed(1)} giờ`;
  }

  function getAdminGameBreakdown(gameIds) {
    const all = getAll();
    const seen = new Set();
    const list = [];
    const push = (rawId) => {
      const id = normId(rawId);
      if (!id || seen.has(id)) return;
      seen.add(id);
      const s = all[id] || { totalSeconds: 0, sessions: 0, lastPlayedAt: null };
      const totalSeconds = nonNegInt(s.totalSeconds);
      list.push({ gameId: id, totalSeconds, hours: Math.round((totalSeconds / 3600) * 100) / 100, sessions: nonNegInt(s.sessions), lastPlayedAt: s.lastPlayedAt || null });
    };
    if (Array.isArray(gameIds)) gameIds.forEach(push);
    Object.keys(all).forEach(push);
    return list.sort((a, b) => (b.totalSeconds - a.totalSeconds) || (b.sessions - a.sessions) || a.gameId.localeCompare(b.gameId));
  }

  function getAdminWeeklyTotals() {
    const all = getAll();
    const entries = Object.values(all);
    const today = new Date();
    const out = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
      const dk = dateKey(d);
      let seconds = 0, sessions = 0;
      for (const e of entries) {
        const row = e.daily && e.daily[dk];
        if (row) { seconds += nonNegInt(row.seconds); sessions += nonNegInt(row.sessions); }
      }
      out.push({ date: dk, label: WEEKDAYS[d.getDay()], dayNum: d.getDate(), seconds, hours: Math.round((seconds / 3600) * 100) / 100, sessions });
    }
    return out;
  }

  function formatDuration(seconds) {
    const s = nonNegInt(seconds);
    if (s < 60) return `${s} giây`;
    const mins = Math.floor(s / 60);
    if (mins < 60) return `${mins} phút`;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m > 0 ? `${h} giờ ${m} phút` : `${h} giờ`;
  }

  function formatLastPlayed(iso) {
    if (!iso) return "Chưa chơi";
    const ts = Date.parse(iso);
    if (!Number.isFinite(ts)) return "Chưa chơi";
    const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (diffSec < 60) return "Vừa xong";
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)} phút trước`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} giờ trước`;
    if (diffSec < 604800) return `${Math.floor(diffSec / 86400)} ngày trước`;
    return new Date(ts).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" });
  }

  function getGameMeta(gameId) {
    const id = normId(gameId);
    return GAME_META[id] ? { ...GAME_META[id] } : { version: "1.0.0", size: "Không rõ" };
  }

  function startTracking(gameId) {
    const id = normId(gameId);
    if (!id) return () => {};
    recordOpen(id);
    let activeStart = document.visibilityState === "visible" ? Date.now() : 0;
    const flush = () => {
      if (!activeStart) return;
      const elapsed = Math.floor((Date.now() - activeStart) / 1000);
      if (elapsed > 0) { addDuration(id, elapsed); activeStart = Date.now(); }
    };
    const onVis = () => {
      if (document.visibilityState === "hidden") { flush(); activeStart = 0; }
      else if (!activeStart) activeStart = Date.now();
    };
    const timer = setInterval(() => { if (document.visibilityState === "visible") flush(); }, 15000);
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("pagehide", flush);
    return () => {
      flush();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("pagehide", flush);
    };
  }

  window.PlayStats = { STORAGE_KEY, GAME_META, getAll, getPlayedGames, getGameStats, getWeeklyData, getAdminGameBreakdown, getAdminWeeklyTotals, recordOpen, addDuration, formatDuration, formatHours, formatLastPlayed, getGameMeta, startTracking };
})();
