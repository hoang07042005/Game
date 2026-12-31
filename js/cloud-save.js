(function () {
  // Supabase connected (set LOCAL_ONLY_MODE = true to run offline on localStorage)
  const LOCAL_ONLY_MODE = false;
  const SUPABASE_URL = "https://awcaxcsdjavfteaqatqz.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_H751Wve-85FWqw7dBGkMZg_Iz3VzehC";

  const LOCAL_KEYS = {
    users: "gamehub_local_users",
    session: "gamehub_local_session",
    savesMeta: "gamehub_local_saves_meta",
    stats: "gamehub_local_stats",
    ratings: "gamehub_local_ratings",
    comments: "gamehub_local_comments",
    commentLikes: "gamehub_local_comment_likes",
  };
  const readJsonLS = (k, fallback) => {
    try { const raw = localStorage.getItem(k); return raw ? JSON.parse(raw) : fallback; } catch { return fallback; }
  };
  const writeJsonLS = (k, val) => {
    try { localStorage.setItem(k, JSON.stringify(val)); } catch {}
  };
  const hashLocalPass = (str) => {
    let h1 = 0x811c9dc5, h2 = 0x811c9dc5;
    const s = "gh_local_salt:" + String(str || "");
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
      h2 = Math.imul(h2 ^ (c + i), 0x01000193) >>> 0;
    }
    return h1.toString(16).padStart(8, "0") + h2.toString(16).padStart(8, "0");
  };
  const makeLocalId = () => (typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `loc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`);

  const csScriptSrc = (typeof document !== "undefined" && document.currentScript && document.currentScript.src) || "";
  const getHubLogoUrl = () => {
    const src = csScriptSrc || (typeof document !== "undefined" ? (Array.from(document.scripts || []).find((s) => /cloud-save\.js/i.test(s.src || ""))?.src || "") : "");
    if (src) { try { return new URL("../images/hub/logo-gamehub.svg", src).href; } catch {} }
    return /\/pages\//i.test(String(window.location?.pathname || "")) ? "../images/hub/logo-gamehub.svg" : "images/hub/logo-gamehub.svg";
  };

  let sb = null;
  let currentUser = null;
  let currentAccessToken = null;
  let currentDisplayName = "";
  let currentAvatarUrl = "";
  let isAdminUser = false;
  let storageWrapped = false;
  let cfg = {
    gameId: null,
    storageKeys: [],
    hideFloatingWidget: true,
    getProgressScore: null,
    onCloudLoaded: null,
    onAuthChange: null,
  };
  let openAuthModalFn = null;
  let saveTimer = null;
  let pendingSync = false;
  let lastSyncError = null;
  let adminCheckError = null;
  const GAME_ID_ALIAS = { "classic-animal": "classic-animal-matching", "classic-animal-matching-game": "classic-animal-matching" };
  const normGameId = (id) => (id ? GAME_ID_ALIAS[id] || id : null);
  let presenceChannel = null;
  let onlineCounts = {};
  let baselineProgressScore = null;
  let ratingPromptedInSession = false;
  let winObserver = null;
  const tabSessionId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  const isGamePage = () => Boolean(cfg.gameId && cfg.gameId !== "hub" && cfg.gameId !== "hub-room");
  const ratedCacheKey = (uid, gid) => `gh_rated:${uid}:${normGameId(gid)}`;
  const ratingSkipKey = (gid) => `gh_rating_skip:${normGameId(gid)}`;

  const isConfigured = () =>
    Boolean(!LOCAL_ONLY_MODE && SUPABASE_URL && SUPABASE_ANON_KEY && window.supabase);

  const shouldSyncGame = () =>
    Boolean(
      cfg.gameId &&
        cfg.gameId !== "hub" &&
        cfg.gameId !== "hub-room" &&
        Array.isArray(cfg.storageKeys) &&
        cfg.storageKeys.length > 0,
    );

  const localTsKey = () =>
    cfg.gameId ? `gamehub_local_updated_at:${cfg.gameId}` : null;

  const localOwnerKey = () =>
    cfg.gameId ? `gamehub_local_owner:${cfg.gameId}` : null;

  function clearLocalGameProgress() {
    if (!shouldSyncGame()) return;
    for (const k of cfg.storageKeys) localStorage.removeItem(k);
    const tk = localTsKey();
    if (tk) localStorage.removeItem(tk);
    const ok = localOwnerKey();
    if (ok) localStorage.removeItem(ok);
  }

  function setStatus(text, tone = "slate") {
    const el = document.getElementById("csStatusBadge");
    if (!el) return;
    el.textContent = text;
    const tones = {
      slate: "bg-slate-800/85 text-slate-200 border-slate-600/60",
      ok: "bg-emerald-950/90 text-emerald-300 border-emerald-500/40",
      warn: "bg-amber-950/90 text-amber-300 border-amber-500/40",
      err: "bg-rose-950/90 text-rose-300 border-rose-500/40",
    };
    el.className = `px-2.5 py-1 rounded-full text-[11px] font-bold border ${tones[tone] || tones.slate}`;
    const canInspect =
      tone === "err" && isAdminUser && Boolean(lastSyncError || adminCheckError);
    el.style.cursor = canInspect ? "pointer" : "default";
    el.title = canInspect ? "Bấm để xem chi tiết lỗi (Admin)" : "";
    const tog = document.getElementById("csToggleBtn");
    if (tog) {
      const cfgMap = {
        ok: { icon: "☁️", border: "rgba(16,185,129,0.65)", bg: "rgba(6,78,59,0.92)" },
        warn: { icon: "⏳", border: "rgba(245,158,11,0.65)", bg: "rgba(120,53,15,0.92)" },
        err: { icon: "⚠️", border: "rgba(244,63,94,0.75)", bg: "rgba(136,19,55,0.92)" },
        slate: { icon: "💾", border: "rgba(148,163,184,0.35)", bg: "rgba(15,23,42,0.88)" },
      };
      const st = cfgMap[tone] || cfgMap.slate;
      tog.textContent = st.icon;
      tog.style.borderColor = st.border;
      tog.style.background = st.bg;
      tog.title = `Đồng bộ tài khoản: ${text}`;
    }
  }

  function readLocalPayload() {
    const keys = {};
    for (const k of cfg.storageKeys) {
      const raw = localStorage.getItem(k);
      if (raw !== null) keys[k] = raw;
    }
    const score =
      typeof cfg.getProgressScore === "function"
        ? cfg.getProgressScore(keys)
        : Object.keys(keys).length;
    const tk = localTsKey();
    const savedTs = tk ? Number(localStorage.getItem(tk)) : 0;
    const updatedAt = Number.isFinite(savedTs) && savedTs > 0 ? savedTs : 0;
    return { keys, progressScore: score, updatedAt };
  }

  function writeLocalPayload(payload, overrideTs) {
    if (!payload || !payload.keys) return;
    for (const [k, v] of Object.entries(payload.keys)) {
      if (typeof v === "string") localStorage.setItem(k, v);
    }
    const tk = localTsKey();
    const ts =
      Number.isFinite(overrideTs) && overrideTs > 0
        ? overrideTs
        : Number(payload.updatedAt) || Date.now();
    if (tk) localStorage.setItem(tk, String(ts));
    const ok = localOwnerKey();
    if (ok && currentUser?.id) localStorage.setItem(ok, currentUser.id);
  }

  async function checkAdminRole() {
    if (!sb || !currentUser) return false;
    adminCheckError = null;
    try {
      const { data, error } = await sb
        .from("user_roles")
        .select("role")
        .eq("user_id", currentUser.id)
        .maybeSingle();
      if (error) {
        adminCheckError = {
          phase: "checkAdminRole",
          message: error.message,
          code: error.code || "",
          details: error.details || "",
          hint: error.hint || "",
        };
        console.warn("[CloudSave] user_roles check error:", error.message);
      }
      isAdminUser =
        (!error && data?.role === "admin") ||
        currentUser.app_metadata?.role === "admin";
    } catch (err) {
      adminCheckError = {
        phase: "checkAdminRole",
        message: err?.message || String(err),
      };
      isAdminUser = false;
    }
    return isAdminUser;
  }

  function formatAuthError(err) {
    const raw = (err?.message || String(err || "")).trim();
    const low = raw.toLowerCase();
    if (low.includes("invalid login credentials")) return "Email hoặc mật khẩu không đúng.";
    if (low.includes("email not confirmed")) return "Email chưa được xác nhận. Vui lòng kiểm tra hộp thư.";
    if (low.includes("already registered") || low.includes("already been registered"))
      return "Email này đã được đăng ký.";
    if (low.includes("password should be at least") || low.includes("weak password"))
      return "Mật khẩu quá ngắn hoặc chưa đủ mạnh.";
    if (low.includes("rate limit") || low.includes("too many requests") || low.includes("for security purposes"))
      return "Thao tác quá nhanh, vui lòng thử lại sau ít phút.";
    if (low.includes("unable to validate email") || low.includes("invalid email"))
      return "Địa chỉ email không hợp lệ.";
    if (low.includes("signup is disabled")) return "Tính năng đăng ký tạm thời bị tắt.";
    if (low.includes("failed to fetch") || low.includes("network"))
      return "Lỗi kết nối mạng. Vui lòng thử lại.";
    return raw || "Đã có lỗi xảy ra. Vui lòng thử lại.";
  }

  async function syncProfileOnLogin() {
    if (!sb || !currentUser) { currentDisplayName = ""; currentAvatarUrl = ""; return; }
    const fallback = (currentUser.user_metadata?.display_name || "").trim() || (currentUser.email || "").split("@")[0] || "Cloud";
    currentDisplayName = fallback;
    currentAvatarUrl = (currentUser.avatar_url || currentUser.user_metadata?.avatar_url || "").trim();
    try { await sb.rpc("touch_last_login"); } catch {}
    try {
      const { data, error } = await sb.from("profiles").select("display_name, avatar_url").eq("user_id", currentUser.id).maybeSingle();
      if (!error && data) {
        if (data.display_name && data.display_name.trim()) currentDisplayName = data.display_name.trim();
        if (typeof data.avatar_url === "string" && data.avatar_url.trim()) {
          currentAvatarUrl = data.avatar_url.trim();
          currentUser = { ...currentUser, avatar_url: currentAvatarUrl, user_metadata: { ...(currentUser.user_metadata || {}), avatar_url: currentAvatarUrl } };
          if (typeof cfg.onAuthChange === "function") { try { cfg.onAuthChange(currentUser, isAdminUser); } catch {} }
        }
      }
    } catch {}
  }

  async function syncFromCloudOnLogin() {
    if (!sb || !currentUser) return;
    const tag = currentDisplayName || currentUser.user_metadata?.display_name || (currentUser.email || "").split("@")[0] || "Cloud";
    if (!shouldSyncGame()) {
      setStatus(`☁️ ${tag}`, "ok");
      return;
    }
    setStatus("⏳ Đang đồng bộ...", "warn");
    try {
      const ok = localOwnerKey();
      const localOwner = ok ? localStorage.getItem(ok) : null;
      if (localOwner && localOwner !== currentUser.id) {
        clearLocalGameProgress();
        if (typeof cfg.onCloudLoaded === "function") cfg.onCloudLoaded(null);
      }
      const { data: row, error } = await sb
        .from("game_saves")
        .select("data, updated_at")
        .eq("user_id", currentUser.id)
        .eq("game_id", cfg.gameId)
        .maybeSingle();
      if (error) throw error;

      const local = readLocalPayload();
      const cloud = row?.data || null;
      const cloudScore = cloud?.progressScore ?? -1;
      const cloudTs = row?.updated_at ? Date.parse(row.updated_at) : 0;

      if (
        cloud &&
        (cloudScore > local.progressScore ||
          (cloudScore === local.progressScore && cloudTs > local.updatedAt))
      ) {
        writeLocalPayload(cloud, cloudTs);
        if (typeof cfg.onCloudLoaded === "function") cfg.onCloudLoaded(cloud);
      } else if (Object.keys(local.keys).length > 0) {
        await pushToCloud();
      }
      baselineProgressScore = readLocalPayload().progressScore;
      lastSyncError = null;
      setStatus(`☁️ ${tag} • Đã đồng bộ`, "ok");
    } catch (err) {
      lastSyncError = {
        phase: "syncFromCloudOnLogin",
        gameId: cfg.gameId,
        message: err?.message || String(err),
        code: err?.code || "",
        details: err?.details || "",
        hint: err?.hint || "",
        time: new Date().toLocaleTimeString(),
      };
      console.error("[CloudSave] sync error:", lastSyncError);
      setStatus(isAdminUser ? "⚠️ Lỗi đồng bộ (Xem)" : "⚠️ Lỗi đồng bộ", "err");
    }
  }

  async function pushToCloud(options = {}) {
    if (LOCAL_ONLY_MODE) {
      if (!shouldSyncGame()) return;
      pendingSync = false;
      clearTimeout(saveTimer);
      const gid = normGameId(cfg.gameId);
      const nowIso = new Date().toISOString();
      const tk = localTsKey();
      if (tk) localStorage.setItem(tk, String(Date.parse(nowIso)));
      const meta = readJsonLS(LOCAL_KEYS.savesMeta, {});
      meta[gid] = nowIso;
      writeJsonLS(LOCAL_KEYS.savesMeta, meta);
      setStatus(`💾 ${currentDisplayName || "Local"} • Đã lưu`, "ok");
      return;
    }
    if (!sb || !currentUser || !shouldSyncGame()) return;
    pendingSync = false;
    clearTimeout(saveTimer);
    const useKeepalive = Boolean(options && options.keepalive);
    if (!useKeepalive) setStatus("⏳ Đang lưu...", "warn");
    const payload = readLocalPayload();
    const nowIso = new Date().toISOString();
    const nowMs = Date.parse(nowIso);
    payload.updatedAt = nowMs;
    const tk = localTsKey();
    if (tk) localStorage.setItem(tk, String(nowMs));

    if (useKeepalive && currentAccessToken && typeof fetch === "function") {
      try {
        fetch(
          `${SUPABASE_URL}/rest/v1/game_saves?on_conflict=user_id,game_id`,
          {
            method: "POST",
            keepalive: true,
            headers: {
              "Content-Type": "application/json",
              apikey: SUPABASE_ANON_KEY,
              Authorization: `Bearer ${currentAccessToken}`,
              Prefer: "resolution=merge-duplicates,return=minimal",
            },
            body: JSON.stringify({
              user_id: currentUser.id,
              game_id: cfg.gameId,
              data: payload,
              updated_at: nowIso,
            }),
          },
        ).catch(() => {});
      } catch (_err) {}
      return;
    }

    try {
      const { error } = await sb.from("game_saves").upsert(
        {
          user_id: currentUser.id,
          game_id: cfg.gameId,
          data: payload,
          updated_at: nowIso,
        },
        { onConflict: "user_id,game_id" },
      );
      if (error) throw error;
      const ok = localOwnerKey();
      if (ok && currentUser?.id) localStorage.setItem(ok, currentUser.id);
      lastSyncError = null;
      const tag = (currentUser.email || "").split("@")[0] || "Cloud";
      setStatus(`☁️ ${tag} • Đã đồng bộ`, "ok");
    } catch (err) {
      lastSyncError = {
        phase: "pushToCloud",
        gameId: cfg.gameId,
        message: err?.message || String(err),
        code: err?.code || "",
        details: err?.details || "",
        hint: err?.hint || "",
        time: new Date().toLocaleTimeString(),
      };
      console.error("[CloudSave] push error:", lastSyncError);
      setStatus(
        isAdminUser ? "⚠️ Lưu cloud lỗi (Xem)" : "⚠️ Lưu cloud lỗi",
        "err",
      );
    }
  }

  function scheduleSave() {
    if (LOCAL_ONLY_MODE) {
      if (!shouldSyncGame()) return;
      pendingSync = true;
      setStatus("⏳ Đang lưu...", "warn");
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => pushToCloud(), 800);
      return;
    }
    if (!sb || !currentUser || !shouldSyncGame()) return;
    pendingSync = true;
    setStatus("⏳ Chờ lưu...", "warn");
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => pushToCloud(), 2500);
  }

  function injectUI() {
    if (document.getElementById("csAuthModal")) return;
    if (!cfg.hideFloatingWidget && !document.getElementById("csFloatingBar")) {
      const isCompact = cfg.gameId !== "hub";
      const bar = document.createElement("div");
      bar.id = "csFloatingBar";
      if (isCompact) {
        bar.style.cssText =
          "position:fixed;bottom:10px;right:10px;z-index:9990;display:flex;flex-direction:column;align-items:flex-end;gap:6px;font-family:system-ui,sans-serif;";
        bar.innerHTML = `
        <div id="csPopover" style="display:none;align-items:center;gap:6px;padding:6px 8px;border-radius:999px;background:rgba(15,23,42,0.95);border:1px solid rgba(255,255,255,0.18);box-shadow:0 10px 28px rgba(0,0,0,0.35);">
          <button id="csStatusBadge" type="button" class="px-2.5 py-1 rounded-full text-[11px] font-bold border bg-slate-800/85 text-slate-200 border-slate-600/60" style="white-space:nowrap;">💾 Lưu máy</button>
          <button id="csAuthBtn" type="button" style="padding:4px 10px;border-radius:999px;background:#10b981;color:#fff;font-size:11px;font-weight:800;border:none;cursor:pointer;white-space:nowrap;">Đăng nhập</button>
        </div>
        <button id="csToggleBtn" type="button" aria-label="Đồng bộ tài khoản" title="Đồng bộ tài khoản" style="width:34px;height:34px;border-radius:999px;display:flex;align-items:center;justify-content:center;background:rgba(15,23,42,0.88);border:1px solid rgba(148,163,184,0.35);box-shadow:0 4px 14px rgba(0,0,0,0.28);font-size:15px;cursor:pointer;padding:0;line-height:1;">💾</button>
      `;
      } else {
        bar.style.cssText =
          "position:fixed;bottom:12px;right:12px;z-index:9990;display:flex;align-items:center;gap:6px;padding:5px 8px;border-radius:999px;background:rgba(15,23,42,0.92);border:1px solid rgba(255,255,255,0.16);box-shadow:0 8px 24px rgba(0,0,0,0.28);font-family:system-ui,sans-serif;";
        bar.innerHTML = `
        <button id="csStatusBadge" type="button" class="px-2.5 py-1 rounded-full text-[11px] font-bold border bg-slate-800/85 text-slate-200 border-slate-600/60">💾 Lưu máy</button>
        <button id="csAuthBtn" type="button" style="padding:4px 10px;border-radius:999px;background:#10b981;color:#fff;font-size:11px;font-weight:800;border:none;cursor:pointer;">Đăng nhập</button>
      `;
      }
      document.body.appendChild(bar);
      if (isCompact) {
        const togBtn = document.getElementById("csToggleBtn");
        const pop = document.getElementById("csPopover");
        togBtn.onclick = (e) => {
          e.stopPropagation();
          pop.style.display = pop.style.display === "flex" ? "none" : "flex";
        };
        document.addEventListener("click", (e) => {
          if (!bar.contains(e.target)) pop.style.display = "none";
        });
      }
    }

    if (!document.getElementById("csAuthModalStyles")) {
      const styleEl = document.createElement("style");
      styleEl.id = "csAuthModalStyles";
      styleEl.textContent = `
        #csAuthModal { display:none; position:fixed; inset:0; z-index:10000; background:rgba(15,23,42,0.58); backdrop-filter:blur(8px); -webkit-backdrop-filter:blur(8px); align-items:center; justify-content:center; padding:16px; font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif; }
        html.dark #csAuthModal { background:rgba(2,6,23,0.78); }
        #csAuthModal .cs-card { width:100%; max-width:410px; max-height:calc(100vh - 32px); overflow-y:auto; background:#ffffff; color:#0f172a; border:1px solid #e2e8f0; border-radius:24px; padding:26px 24px 22px; box-shadow:0 24px 64px rgba(15,23,42,0.22); box-sizing:border-box; animation:csModalIn .2s ease-out; }
        html.dark #csAuthModal .cs-card { background:linear-gradient(180deg,#0f172a 0%,#0b1222 100%); color:#f8fafc; border-color:rgba(148,163,184,0.2); box-shadow:0 24px 64px rgba(0,0,0,0.58); }
        @keyframes csModalIn { from { opacity:0; transform:translateY(10px) scale(.98); } to { opacity:1; transform:translateY(0) scale(1); } }
        #csAuthModal .cs-head { display:flex; align-items:flex-start; justify-content:space-between; gap:12px; margin-bottom:18px; }
        #csAuthModal .cs-brand { display:flex; align-items:center; gap:12px; }
        #csAuthModal .cs-badge { width:44px; height:44px; border-radius:12px; overflow:hidden; flex-shrink:0; display:block; box-shadow:0 6px 16px rgba(15,23,42,0.12); }
        #csAuthModal .cs-badge img { width:100%; height:100%; object-fit:cover; display:block; }
        #csAuthModal .cs-title { margin:0; font-size:18px; font-weight:800; letter-spacing:-0.02em; line-height:1.25; color:#0f172a; }
        html.dark #csAuthModal .cs-title { color:#f8fafc; }
        #csAuthModal .cs-sub { margin:3px 0 0; font-size:12.5px; color:#64748b; line-height:1.35; }
        html.dark #csAuthModal .cs-sub { color:#94a3b8; }
        #csAuthModal .cs-close { width:34px; height:34px; border-radius:999px; border:1px solid #e2e8f0; background:#f8fafc; color:#64748b; display:flex; align-items:center; justify-content:center; cursor:pointer; flex-shrink:0; transition:background .15s,color .15s,border-color .15s; padding:0; }
        #csAuthModal .cs-close:hover { background:#f1f5f9; color:#0f172a; border-color:#cbd5e1; }
        html.dark #csAuthModal .cs-close { border-color:rgba(148,163,184,0.22); background:rgba(30,41,59,0.7); color:#94a3b8; }
        html.dark #csAuthModal .cs-close:hover { background:#334155; color:#f8fafc; }
        #csAuthModal .cs-tabs { display:grid; grid-template-columns:1fr 1fr; gap:4px; padding:4px; border-radius:14px; background:#f1f5f9; border:1px solid #e2e8f0; margin-bottom:16px; }
        html.dark #csAuthModal .cs-tabs { background:rgba(30,41,59,0.75); border-color:rgba(148,163,184,0.16); }
        #csAuthModal .cs-tab { padding:9px 10px; border-radius:10px; border:none; background:transparent; color:#64748b; font-size:13px; font-weight:700; cursor:pointer; transition:background .18s,color .18s,box-shadow .18s; }
        #csAuthModal .cs-tab.is-active { background:#ffffff; color:#059669; box-shadow:0 2px 8px rgba(15,23,42,0.08); }
        html.dark #csAuthModal .cs-tab { color:#94a3b8; }
        html.dark #csAuthModal .cs-tab.is-active { background:linear-gradient(135deg,#10b981,#059669); color:#fff; box-shadow:0 4px 12px rgba(16,185,129,0.3); }
        #csAuthModal .cs-warn { display:none; font-size:12px; color:#b45309; background:#fef3c7; border:1px solid #fcd34d; padding:9px 12px; border-radius:12px; margin:0 0 14px; line-height:1.4; }
        html.dark #csAuthModal .cs-warn { color:#fcd34d; background:rgba(245,158,11,0.12); border-color:rgba(245,158,11,0.32); }
        #csAuthModal .cs-form { display:flex; flex-direction:column; gap:13px; }
        #csAuthModal .cs-field { display:flex; flex-direction:column; gap:5px; }
        #csAuthModal .cs-label-row { display:flex; align-items:center; justify-content:space-between; gap:8px; }
        #csAuthModal .cs-label { font-size:12.5px; font-weight:700; color:#334155; }
        html.dark #csAuthModal .cs-label { color:#cbd5e1; }
        #csAuthModal .cs-input-wrap { position:relative; display:flex; align-items:center; }
        #csAuthModal .cs-ico { position:absolute; left:12px; color:#94a3b8; display:flex; align-items:center; pointer-events:none; }
        #csAuthModal .cs-input { width:100%; box-sizing:border-box; padding:10.5px 12px 10.5px 38px; border-radius:12px; border:1px solid #cbd5e1; background:#f8fafc; color:#0f172a; font-size:13.5px; outline:none; transition:border-color .15s,box-shadow .15s,background .15s; }
        #csAuthModal .cs-input::placeholder { color:#94a3b8; }
        #csAuthModal .cs-input:focus { border-color:#10b981; background:#ffffff; box-shadow:0 0 0 3px rgba(16,185,129,0.18); }
        #csAuthModal .cs-input.has-toggle { padding-right:40px; }
        html.dark #csAuthModal .cs-input { border-color:rgba(148,163,184,0.24); background:rgba(15,23,42,0.85); color:#f8fafc; }
        html.dark #csAuthModal .cs-input::placeholder { color:#64748b; }
        html.dark #csAuthModal .cs-input:focus { border-color:#34d399; background:#0f172a; box-shadow:0 0 0 3px rgba(16,185,129,0.22); }
        #csAuthModal .cs-eye { position:absolute; right:8px; width:28px; height:28px; border-radius:8px; background:transparent; border:none; color:#64748b; cursor:pointer; display:flex; align-items:center; justify-content:center; padding:0; transition:background .15s,color .15s; }
        #csAuthModal .cs-eye:hover { background:rgba(148,163,184,0.16); color:#0f172a; }
        html.dark #csAuthModal .cs-eye { color:#94a3b8; }
        html.dark #csAuthModal .cs-eye:hover { color:#f8fafc; }
        #csAuthModal .cs-hint { display:none; margin:2px 0 0; font-size:11.5px; color:#64748b; line-height:1.35; }
        html.dark #csAuthModal .cs-hint { color:#94a3b8; }
        #csAuthModal .cs-forgot { background:transparent; border:none; color:#0284c7; font-size:12px; font-weight:600; cursor:pointer; padding:0; }
        #csAuthModal .cs-forgot:hover { text-decoration:underline; }
        html.dark #csAuthModal .cs-forgot { color:#38bdf8; }
        #csAuthModal .cs-msg { display:none; margin:2px 0 0; padding:9px 12px; border-radius:11px; font-size:12.5px; font-weight:600; line-height:1.4; border:1px solid transparent; }
        #csAuthModal .cs-msg.is-info { display:block; color:#0369a1; background:#e0f2fe; border-color:#bae6fd; }
        #csAuthModal .cs-msg.is-ok { display:block; color:#047857; background:#d1fae5; border-color:#6ee7b7; }
        #csAuthModal .cs-msg.is-err { display:block; color:#b91c1c; background:#fee2e2; border-color:#fca5a5; }
        html.dark #csAuthModal .cs-msg.is-info { color:#7dd3fc; background:rgba(14,165,233,0.14); border-color:rgba(56,189,248,0.3); }
        html.dark #csAuthModal .cs-msg.is-ok { color:#6ee7b7; background:rgba(16,185,129,0.14); border-color:rgba(52,211,153,0.32); }
        html.dark #csAuthModal .cs-msg.is-err { color:#fca5a5; background:rgba(244,63,94,0.14); border-color:rgba(251,113,133,0.32); }
        #csAuthModal .cs-submit { width:100%; margin-top:4px; padding:11.5px 14px; border-radius:12px; border:none; background:linear-gradient(135deg,#10b981 0%,#059669 100%); color:#fff; font-weight:800; font-size:14px; cursor:pointer; box-shadow:0 8px 20px rgba(16,185,129,0.28); transition:transform .12s,filter .15s,opacity .15s; }
        #csAuthModal .cs-submit:hover:not(:disabled) { filter:brightness(1.06); transform:translateY(-1px); }
        #csAuthModal .cs-submit:active:not(:disabled) { transform:translateY(0); }
        #csAuthModal .cs-submit:disabled { opacity:0.65; cursor:not-allowed; }
        #csAuthModal .cs-footer { margin-top:16px; padding-top:14px; border-top:1px solid #e2e8f0; text-align:center; font-size:12.5px; color:#64748b; }
        html.dark #csAuthModal .cs-footer { border-top-color:rgba(148,163,184,0.16); color:#94a3b8; }
        #csAuthModal .cs-switch { background:transparent; border:none; color:#059669; font-weight:800; font-size:12.5px; cursor:pointer; padding:0; margin-left:4px; }
        #csAuthModal .cs-switch:hover { text-decoration:underline; }
        html.dark #csAuthModal .cs-switch { color:#34d399; }
        @media (max-width:440px) { #csAuthModal .cs-card { padding:20px 16px 18px; border-radius:20px; } }
      `;
      document.head.appendChild(styleEl);
    }

    const eyeOpenSvg = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>';
    const eyeOffSvg = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/></svg>';

    const modal = document.createElement("div");
    modal.id = "csAuthModal";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-labelledby", "csAuthTitle");
    modal.innerHTML = `
      <div class="cs-card">
        <div class="cs-head">
          <div class="cs-brand">
            <div class="cs-badge">
              <img src="${getHubLogoUrl()}" alt="GameHub" />
            </div>
            <div>
              <h2 id="csAuthTitle" class="cs-title">Đăng nhập GameHub</h2>
              <p id="csAuthSub" class="cs-sub">Đồng bộ tiến trình chơi và hồ sơ của bạn</p>
            </div>
          </div>
          <button id="csCloseModal" class="cs-close" type="button" aria-label="Đóng">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
          </button>
        </div>
        <p id="csConfigWarn" class="cs-warn">Chưa cấu hình SUPABASE_URL và SUPABASE_ANON_KEY trong cloud-save.js.</p>
        <div class="cs-tabs" role="tablist">
          <button id="csLoginTabBtn" class="cs-tab is-active" type="button" role="tab" aria-selected="true">Đăng nhập</button>
          <button id="csSignupBtn" class="cs-tab" type="button" role="tab" aria-selected="false">Đăng ký</button>
        </div>
        <form id="csEmailForm" class="cs-form" novalidate>
          <div id="csDisplayNameWrap" class="cs-field" style="display:none;">
            <label class="cs-label" for="csDisplayNameInput">Tên hiển thị <span style="font-weight:500;opacity:.7;">(tùy chọn)</span></label>
            <div class="cs-input-wrap">
              <span class="cs-ico" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M20 21a8 8 0 0 0-16 0"/></svg></span>
              <input id="csDisplayNameInput" class="cs-input" type="text" maxlength="40" autocomplete="nickname" placeholder="Tối đa 40 ký tự" />
            </div>
          </div>
          <div class="cs-field">
            <label class="cs-label" for="csEmailInput">Email</label>
            <div class="cs-input-wrap">
              <span class="cs-ico" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg></span>
              <input id="csEmailInput" class="cs-input" type="email" required autocomplete="email" placeholder="ban@example.com" />
            </div>
          </div>
          <div class="cs-field">
            <div class="cs-label-row">
              <label class="cs-label" for="csPassInput">Mật khẩu</label>
              <button id="csForgotPassBtn" class="cs-forgot" type="button">Quên mật khẩu?</button>
            </div>
            <div class="cs-input-wrap">
              <span class="cs-ico" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg></span>
              <input id="csPassInput" class="cs-input has-toggle" type="password" required autocomplete="current-password" placeholder="Nhập mật khẩu" />
              <button id="csTogglePassBtn" class="cs-eye" type="button" aria-label="Hiện/ẩn mật khẩu" aria-pressed="false">${eyeOpenSvg}</button>
            </div>
            <p id="csPassHint" class="cs-hint">Tối thiểu 8 ký tự, gồm ít nhất 1 chữ cái và 1 chữ số.</p>
          </div>
          <div id="csPassConfirmWrap" class="cs-field" style="display:none;">
            <label class="cs-label" for="csPassConfirmInput">Xác nhận mật khẩu</label>
            <div class="cs-input-wrap">
              <span class="cs-ico" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg></span>
              <input id="csPassConfirmInput" class="cs-input has-toggle" type="password" autocomplete="new-password" placeholder="Nhập lại mật khẩu" />
            </div>
          </div>
          <div id="csModalMsg" class="cs-msg" role="status" aria-live="polite"></div>
          <button id="csAuthSubmitBtn" class="cs-submit" type="submit">Đăng nhập</button>
        </form>
        <div class="cs-footer">
          <span id="csAuthFooterText">Chưa có tài khoản?</span><button id="csAuthSwitchBtn" class="cs-switch" type="button">Đăng ký</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    const authBtn = document.getElementById("csAuthBtn");
    const authTitle = document.getElementById("csAuthTitle");
    const authSub = document.getElementById("csAuthSub");
    const msgEl = document.getElementById("csModalMsg");
    const loginTabBtn = document.getElementById("csLoginTabBtn");
    const signupTabBtn = document.getElementById("csSignupBtn");
    const displayNameWrap = document.getElementById("csDisplayNameWrap");
    const displayNameInput = document.getElementById("csDisplayNameInput");
    const emailInput = document.getElementById("csEmailInput");
    const passInput = document.getElementById("csPassInput");
    const togglePassBtn = document.getElementById("csTogglePassBtn");
    const passHint = document.getElementById("csPassHint");
    const passConfirmWrap = document.getElementById("csPassConfirmWrap");
    const passConfirmInput = document.getElementById("csPassConfirmInput");
    const forgotPassBtn = document.getElementById("csForgotPassBtn");
    const submitBtn = document.getElementById("csAuthSubmitBtn");
    const footerText = document.getElementById("csAuthFooterText");
    const switchBtn = document.getElementById("csAuthSwitchBtn");
    let authMode = "login";
    let isSubmitting = false;

    const setModalMsg = (text, kind) => {
      msgEl.textContent = text || "";
      msgEl.className = "cs-msg" + (text ? (kind === "err" ? " is-err" : kind === "ok" ? " is-ok" : " is-info") : "");
    };
    const setAuthBusy = (busy, label) => {
      isSubmitting = busy;
      submitBtn.disabled = busy;
      forgotPassBtn.disabled = busy;
      switchBtn.disabled = busy;
      loginTabBtn.disabled = busy;
      signupTabBtn.disabled = busy;
      submitBtn.textContent = busy ? (label || "Đang xử lý...") : (authMode === "login" ? "Đăng nhập" : "Tạo tài khoản");
    };
    const setAuthMode = (mode) => {
      authMode = mode === "register" ? "register" : "login";
      const isReg = authMode === "register";
      loginTabBtn.classList.toggle("is-active", !isReg);
      loginTabBtn.setAttribute("aria-selected", String(!isReg));
      signupTabBtn.classList.toggle("is-active", isReg);
      signupTabBtn.setAttribute("aria-selected", String(isReg));
      authTitle.textContent = isReg ? "Tạo tài khoản GameHub" : "Đăng nhập GameHub";
      authSub.textContent = isReg ? "Đăng ký nhanh để lưu và đồng bộ game trên mọi thiết bị" : "Đồng bộ tiến trình chơi và hồ sơ của bạn";
      displayNameWrap.style.display = isReg ? "flex" : "none";
      passHint.style.display = isReg ? "block" : "none";
      passConfirmWrap.style.display = isReg ? "flex" : "none";
      passConfirmInput.required = isReg;
      passInput.autocomplete = isReg ? "new-password" : "current-password";
      forgotPassBtn.style.display = isReg ? "none" : "inline-block";
      submitBtn.textContent = isReg ? "Tạo tài khoản" : "Đăng nhập";
      footerText.textContent = isReg ? "Đã có tài khoản?" : "Chưa có tài khoản?";
      switchBtn.textContent = isReg ? "Đăng nhập" : "Đăng ký";
      setModalMsg("", "info");
    };

    loginTabBtn.onclick = () => { if (!isSubmitting) setAuthMode("login"); };
    signupTabBtn.onclick = () => { if (!isSubmitting) setAuthMode("register"); };
    switchBtn.onclick = () => { if (!isSubmitting) setAuthMode(authMode === "login" ? "register" : "login"); };
    togglePassBtn.onclick = () => {
      const show = passInput.type === "password";
      passInput.type = show ? "text" : "password";
      passConfirmInput.type = show ? "text" : "password";
      togglePassBtn.innerHTML = show ? eyeOffSvg : eyeOpenSvg;
      togglePassBtn.setAttribute("aria-pressed", String(show));
    };

    openAuthModalFn = () => {
      document.getElementById("csConfigWarn").style.display = (LOCAL_ONLY_MODE || isConfigured()) ? "none" : "block";
      setAuthMode("login");
      modal.style.display = "flex";
    };

    if (authBtn) {
      authBtn.onclick = async () => {
        if (currentUser) {
          if (LOCAL_ONLY_MODE) applyLocalSession(null);
          else if (sb) await sb.auth.signOut();
          return;
        }
        openAuthModalFn();
      };
    }
    document.getElementById("csCloseModal").onclick = () => {
      modal.style.display = "none";
    };
    modal.onclick = (e) => {
      if (e.target === modal) modal.style.display = "none";
    };

    document.getElementById("csEmailForm").onsubmit = async (e) => {
      e.preventDefault();
      if ((!LOCAL_ONLY_MODE && !sb) || isSubmitting) return;
      const email = emailInput.value.trim();
      const password = passInput.value;
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setModalMsg("Vui lòng nhập email hợp lệ.", "err");
        return;
      }
      if (authMode === "register") {
        if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
          setModalMsg("Mật khẩu phải có ít nhất 8 ký tự, gồm chữ cái và chữ số.", "err");
          return;
        }
        if (password !== passConfirmInput.value) {
          setModalMsg("Mật khẩu xác nhận không khớp.", "err");
          return;
        }
        const displayName = displayNameInput.value.trim().slice(0, 40);
        if (LOCAL_ONLY_MODE) {
          const emailKey = email.toLowerCase();
          const users = readJsonLS(LOCAL_KEYS.users, []);
          if (users.some((u) => u.email === emailKey)) {
            setModalMsg("Email này đã được đăng ký.", "err");
            return;
          }
          const nowIso = new Date().toISOString();
          const newUser = {
            id: makeLocalId(),
            email: emailKey,
            display_name: displayName || emailKey.split("@")[0],
            passHash: hashLocalPass(password),
            role: emailKey.startsWith("admin@") ? "admin" : "user",
            status: "active",
            created_at: nowIso,
            last_login_at: nowIso,
          };
          users.push(newUser);
          writeJsonLS(LOCAL_KEYS.users, users);
          applyLocalSession(newUser);
          modal.style.display = "none";
          return;
        }
        setAuthBusy(true, "Đang xử lý...");
        setModalMsg("Đang tạo tài khoản...", "info");
        try {
          const { error } = await sb.auth.signUp({
            email,
            password,
            options: {
              data: displayName ? { display_name: displayName } : {},
              emailRedirectTo: window.location.href,
            },
          });
          if (error) setModalMsg(formatAuthError(error), "err");
          else setModalMsg("Đăng ký thành công! Vui lòng kiểm tra email để xác nhận hoặc đăng nhập.", "ok");
        } catch (err) {
          setModalMsg(formatAuthError(err), "err");
        } finally {
          setAuthBusy(false);
        }
        return;
      }

      if (LOCAL_ONLY_MODE) {
        const emailKey = email.toLowerCase();
        const users = readJsonLS(LOCAL_KEYS.users, []);
        const found = users.find((u) => u.email === emailKey && u.passHash === hashLocalPass(password));
        if (!found) {
          setModalMsg("Email hoặc mật khẩu không đúng.", "err");
          return;
        }
        found.last_login_at = new Date().toISOString();
        writeJsonLS(LOCAL_KEYS.users, users);
        applyLocalSession(found);
        modal.style.display = "none";
        return;
      }

      setAuthBusy(true, "Đang xử lý...");
      setModalMsg("Đang đăng nhập...", "info");
      try {
        const { error } = await sb.auth.signInWithPassword({ email, password });
        if (error) {
          setModalMsg(formatAuthError(error), "err");
          return;
        }
        modal.style.display = "none";
      } catch (err) {
        setModalMsg(formatAuthError(err), "err");
      } finally {
        setAuthBusy(false);
      }
    };

    forgotPassBtn.onclick = async () => {
      if (isSubmitting) return;
      if (LOCAL_ONLY_MODE) {
        setModalMsg("Đang ở chế độ Local (không kết nối DB).", "info");
        return;
      }
      if (!sb) return;
      const email = emailInput.value.trim();
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setModalMsg("Vui lòng nhập email hợp lệ để khôi phục mật khẩu.", "err");
        emailInput.focus();
        return;
      }
      setAuthBusy(true, "Đang xử lý...");
      setModalMsg("Đang gửi email khôi phục...", "info");
      try {
        const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: window.location.href });
        if (error) setModalMsg(formatAuthError(error), "err");
        else setModalMsg("Đã gửi liên kết đặt lại mật khẩu. Vui lòng kiểm tra hộp thư.", "ok");
      } catch (err) {
        setModalMsg(formatAuthError(err), "err");
      } finally {
        setAuthBusy(false);
      }
    };

    const errModal = document.createElement("div");
    errModal.id = "csErrModal";
    errModal.style.cssText =
      "display:none;position:fixed;inset:0;z-index:10001;background:rgba(2,6,23,0.75);backdrop-filter:blur(6px);align-items:center;justify-content:center;padding:16px;font-family:system-ui,sans-serif;";
    errModal.innerHTML = `
      <div style="width:100%;max-width:420px;background:#0f172a;color:#f8fafc;border:1px solid rgba(244,63,94,0.45);border-radius:18px;padding:18px;box-shadow:0 20px 50px rgba(0,0,0,0.5);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <strong style="font-size:15px;color:#fda4af;">⚠️ Chi Tiết Lỗi Đồng Bộ (Admin)</strong>
          <button id="csCloseErrModal" type="button" style="background:transparent;border:none;color:#94a3b8;font-size:18px;cursor:pointer;">✕</button>
        </div>
        <pre id="csErrDetailPre" style="margin:0;padding:10px;border-radius:10px;background:#020617;color:#e2e8f0;font-size:12px;line-height:1.45;white-space:pre-wrap;word-break:break-word;max-height:55vh;overflow:auto;"></pre>
      </div>
    `;
    document.body.appendChild(errModal);
    document.getElementById("csCloseErrModal").onclick = () => {
      errModal.style.display = "none";
    };
    errModal.onclick = (e) => {
      if (e.target === errModal) errModal.style.display = "none";
    };
    const statusBadge = document.getElementById("csStatusBadge");
    if (statusBadge) {
      statusBadge.onclick = () => {
        if (!isAdminUser || !(lastSyncError || adminCheckError)) return;
        document.getElementById("csErrDetailPre").textContent = JSON.stringify(
          { lastSyncError, adminCheckError },
          null,
          2,
        );
        errModal.style.display = "flex";
      };
    }
  }

  function applyLocalSession(userRecord) {
    if (userRecord) {
      currentUser = {
        id: userRecord.id,
        email: userRecord.email,
        user_metadata: { display_name: userRecord.display_name || "" },
        app_metadata: { role: userRecord.role || "user" },
      };
      currentDisplayName = (userRecord.display_name || "").trim() || (userRecord.email || "").split("@")[0] || "Local";
      isAdminUser = userRecord.role === "admin";
      writeJsonLS(LOCAL_KEYS.session, { id: userRecord.id });
      refreshAuthButton();
      setStatus(`💾 ${currentDisplayName} • Local`, "ok");
    } else {
      currentUser = null;
      currentDisplayName = "";
      isAdminUser = false;
      try { localStorage.removeItem(LOCAL_KEYS.session); } catch {}
      refreshAuthButton();
    }
    if (typeof cfg.onAuthChange === "function")
      cfg.onAuthChange(currentUser, isAdminUser);
  }

  function refreshAuthButton() {
    const btn = document.getElementById("csAuthBtn");
    if (!btn) return;
    if (currentUser) {
      btn.textContent = "Đăng xuất";
      btn.style.background = "#475569";
    } else {
      btn.textContent = "Đăng nhập";
      btn.style.background = "#10b981";
      setStatus(LOCAL_ONLY_MODE ? "💾 Local" : (isConfigured() ? "💾 Lưu máy" : "💾 Offline"), "slate");
    }
  }

  let lastSessionUid = "__init__";
  async function handleSession(session) {
    currentAccessToken = session?.access_token || null;
    const uid = session?.user?.id || null;
    if (uid === lastSessionUid && currentUser?.id === uid) return;
    const prevUid = lastSessionUid;
    lastSessionUid = uid;
    currentUser = session?.user || null;
    isAdminUser = currentUser ? await checkAdminRole() : false;
    refreshAuthButton();
    if (currentUser) {
      await syncProfileOnLogin();
      await syncFromCloudOnLogin();
    } else {
      currentDisplayName = "";
      if (prevUid && prevUid !== "__init__") {
        clearLocalGameProgress();
        if (typeof cfg.onCloudLoaded === "function") cfg.onCloudLoaded(null);
      }
    }
    if (typeof cfg.onAuthChange === "function")
      cfg.onAuthChange(currentUser, isAdminUser);
  }

  /* ==================== PLAYS, LIVE PRESENCE & STAR RATINGS ==================== */
  function countPresenceState(state) {
    const counts = {};
    if (!state) return counts;
    for (const entries of Object.values(state)) {
      const seen = new Set();
      for (const e of entries || []) {
        const gid = normGameId(e?.game_id);
        const sid = e?.sid || "";
        if (!gid || seen.has(`${gid}:${sid}`)) continue;
        seen.add(`${gid}:${sid}`);
        counts[gid] = (counts[gid] || 0) + 1;
      }
    }
    return counts;
  }

  function startPresence() {
    if (!sb || presenceChannel) return;
    try {
      presenceChannel = sb.channel("gamehub:presence", { config: { presence: { key: tabSessionId } } });
      presenceChannel.on("presence", { event: "sync" }, () => {
        onlineCounts = countPresenceState(presenceChannel.presenceState());
        if (typeof cfg.onPresenceChange === "function") cfg.onPresenceChange({ ...onlineCounts });
      });
      presenceChannel.subscribe(async (status) => {
        if (status === "SUBSCRIBED" && isGamePage()) {
          try { await presenceChannel.track({ game_id: normGameId(cfg.gameId), sid: tabSessionId, ts: Date.now() }); } catch (e) { console.warn("[CloudSave] presence track:", e?.message || e); }
        }
      });
    } catch (e) { console.warn("[CloudSave] presence init:", e?.message || e); }
  }

  async function trackGamePlay(gameId) {
    const gid = normGameId(gameId || cfg.gameId);
    if (!gid || gid === "hub" || gid === "hub-room") return;
    const dedupeKey = `gh_play_ts:${gid}`;
    const lastTs = Number(sessionStorage.getItem(dedupeKey) || 0);
    if (Date.now() - lastTs < 8000) return;
    sessionStorage.setItem(dedupeKey, String(Date.now()));
    if (LOCAL_ONLY_MODE) {
      const stats = readJsonLS(LOCAL_KEYS.stats, {});
      stats[gid] = (Number(stats[gid]) || 0) + 1;
      writeJsonLS(LOCAL_KEYS.stats, stats);
      return;
    }
    if (!sb) return;
    try {
      const { error } = await sb.rpc("increment_game_play", { p_game_id: gid });
      if (error) console.warn("[CloudSave] increment_game_play:", error.message);
    } catch (e) { console.warn("[CloudSave] trackGamePlay:", e?.message || e); }
  }

  async function fetchHubStats() {
    if (LOCAL_ONLY_MODE) {
      const stats = readJsonLS(LOCAL_KEYS.stats, {});
      const ratings = readJsonLS(LOCAL_KEYS.ratings, []);
      const agg = {};
      for (const [k, cnt] of Object.entries(stats || {})) {
        const gid = normGameId(k);
        if (gid) agg[gid] = { playCount: Number(cnt) || 0, sum: 0, ratingCount: 0 };
      }
      for (const r of ratings) {
        const gid = normGameId(r?.game_id);
        if (!gid) continue;
        if (!agg[gid]) agg[gid] = { playCount: 0, sum: 0, ratingCount: 0 };
        agg[gid].sum += Number(r.rating) || 0;
        agg[gid].ratingCount += 1;
      }
      const map = {};
      for (const [gid, v] of Object.entries(agg)) {
        map[gid] = {
          playCount: v.playCount,
          avgRating: v.ratingCount ? v.sum / v.ratingCount : 0,
          ratingCount: v.ratingCount,
        };
      }
      return map;
    }
    if (!sb) return {};
    try {
      const { data, error } = await sb.rpc("get_game_hub_stats");
      if (error) { console.warn("[CloudSave] get_game_hub_stats:", error.message); return {}; }
      const map = {};
      for (const r of data || []) {
        const gid = normGameId(r.game_id);
        if (!gid) continue;
        map[gid] = {
          playCount: Number(r.play_count) || 0,
          avgRating: r.avg_rating !== null && r.avg_rating !== undefined ? Number(r.avg_rating) : 0,
          ratingCount: Number(r.rating_count) || 0,
        };
      }
      return map;
    } catch (e) { console.warn("[CloudSave] fetchHubStats:", e?.message || e); return {}; }
  }

  async function fetchMyGameRating(gameId) {
    const gid = normGameId(gameId || cfg.gameId);
    if (!currentUser || !gid) return null;
    if (LOCAL_ONLY_MODE) {
      const ratings = readJsonLS(LOCAL_KEYS.ratings, []);
      const found = ratings.find((r) => r.user_id === currentUser.id && normGameId(r.game_id) === gid);
      if (found?.rating) localStorage.setItem(ratedCacheKey(currentUser.id, gid), String(found.rating));
      return found ? { rating: found.rating, comment: found.comment || "" } : null;
    }
    if (!sb) return null;
    try {
      const { data, error } = await sb.from("game_ratings").select("rating, comment").eq("user_id", currentUser.id).eq("game_id", gid).maybeSingle();
      if (error) { console.warn("[CloudSave] fetchMyGameRating:", error.message); return null; }
      if (data?.rating) localStorage.setItem(ratedCacheKey(currentUser.id, gid), String(data.rating));
      return data || null;
    } catch { return null; }
  }

  async function hasUserRatedGame(gameId) {
    const gid = normGameId(gameId || cfg.gameId);
    if (!currentUser || !gid) return true;
    if (localStorage.getItem(ratedCacheKey(currentUser.id, gid))) return true;
    const row = await fetchMyGameRating(gid);
    return Boolean(row && row.rating);
  }

  async function submitGameRating(gameId, rating, comment = "") {
    const gid = normGameId(gameId || cfg.gameId);
    const val = Math.max(1, Math.min(5, Math.round(Number(rating) || 0)));
    if (!gid || !val) return { error: { message: "Vui lòng chọn số sao từ 1 đến 5." } };
    if ((!LOCAL_ONLY_MODE && !sb) || !currentUser) return { error: { message: "Vui lòng đăng nhập để gửi đánh giá." } };
    const cleanComment = String(comment || "").trim().slice(0, 300);
    if (LOCAL_ONLY_MODE) {
      const ratings = readJsonLS(LOCAL_KEYS.ratings, []);
      const nowIso = new Date().toISOString();
      const idx = ratings.findIndex((r) => r.user_id === currentUser.id && normGameId(r.game_id) === gid);
      const row = {
        id: idx >= 0 ? ratings[idx].id : makeLocalId(),
        game_id: gid,
        user_id: currentUser.id,
        display_name: currentDisplayName || "Người chơi",
        avatar_url: "",
        rating: val,
        comment: cleanComment,
        updated_at: nowIso,
      };
      if (idx >= 0) ratings[idx] = row;
      else ratings.push(row);
      writeJsonLS(LOCAL_KEYS.ratings, ratings);
      localStorage.setItem(ratedCacheKey(currentUser.id, gid), String(val));
      return { error: null };
    }
    const { error } = await sb.from("game_ratings").upsert(
      { user_id: currentUser.id, game_id: gid, rating: val, comment: cleanComment, updated_at: new Date().toISOString() },
      { onConflict: "user_id,game_id" }
    );
    if (!error) localStorage.setItem(ratedCacheKey(currentUser.id, gid), String(val));
    return { error };
  }

  function showMiniToast(text) {
    let t = document.getElementById("csMiniToast");
    if (!t) {
      t = document.createElement("div");
      t.id = "csMiniToast";
      t.style.cssText = "position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:2147483002;background:#0f172a;color:#ecfdf5;border:1px solid rgba(16,185,129,0.55);padding:10px 16px;border-radius:999px;font:700 13px system-ui,-apple-system,sans-serif;box-shadow:0 12px 30px rgba(0,0,0,0.45);transition:opacity .2s;";
      document.body.appendChild(t);
    }
    t.textContent = text;
    t.style.opacity = "1";
    t.style.display = "block";
    clearTimeout(t._tm);
    t._tm = setTimeout(() => { t.style.opacity = "0"; setTimeout(() => { t.style.display = "none"; }, 220); }, 2600);
  }

  function openRatingModal(gameId, opts = {}) {
    const gid = normGameId(gameId || cfg.gameId);
    if (!gid) return;
    if (!currentUser) {
      if (openAuthModalFn) openAuthModalFn();
      showMiniToast("Hãy đăng nhập để đánh giá game!");
      return;
    }
    let modal = document.getElementById("csRatingModal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "csRatingModal";
      modal.style.cssText = "position:fixed;inset:0;z-index:2147483001;display:none;align-items:center;justify-content:center;background:rgba(2,6,23,0.72);backdrop-filter:blur(6px);padding:16px;font-family:system-ui,-apple-system,sans-serif;";
      modal.innerHTML = `
        <div style="width:100%;max-width:360px;background:#0f172a;color:#f1f5f9;border:1px solid rgba(148,163,184,0.28);border-radius:20px;padding:20px;box-shadow:0 24px 60px rgba(0,0,0,0.55);text-align:center;">
          <div style="font-size:28px;margin-bottom:4px;">🎉</div>
          <h3 id="csRateTitle" style="margin:0;font-size:17px;font-weight:800;">Bạn vừa qua màn!</h3>
          <p id="csRateSub" style="margin:6px 0 14px;font-size:13px;color:#94a3b8;">Đánh giá nhanh trải nghiệm của bạn cho trò chơi này nhé.</p>
          <div id="csRateStars" style="display:flex;justify-content:center;gap:8px;margin-bottom:6px;">
            ${[1, 2, 3, 4, 5].map(n => `<button type="button" data-star="${n}" aria-label="${n} sao" style="background:none;border:none;line-height:1;cursor:pointer;transition:transform .12s;padding:2px;display:inline-flex;align-items:center;justify-content:center;"><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2" stroke-linejoin="round" style="display:block;pointer-events:none;" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg></button>`).join("")}
          </div>
          <div id="csRateLabel" style="font-size:12px;font-weight:700;color:#fbbf24;min-height:18px;margin-bottom:10px;">Chọn số sao</div>
          <textarea id="csRateComment" rows="2" maxlength="300" placeholder="Nhận xét ngắn (không bắt buộc)..." style="width:100%;box-sizing:border-box;background:#1e293b;color:#f8fafc;border:1px solid #334155;border-radius:12px;padding:9px 11px;font-size:13px;resize:none;outline:none;margin-bottom:10px;"></textarea>
          <p id="csRateErr" style="display:none;margin:0 0 8px;font-size:12px;color:#fb7185;"></p>
          <div style="display:flex;gap:8px;">
            <button id="csRateLater" type="button" style="flex:1;padding:10px;border-radius:12px;border:1px solid #334155;background:#1e293b;color:#cbd5e1;font-weight:700;font-size:13px;cursor:pointer;">Để sau</button>
            <button id="csRateSubmit" type="button" style="flex:1.4;padding:10px;border-radius:12px;border:none;background:#059669;color:#fff;font-weight:800;font-size:13px;cursor:pointer;">Gửi đánh giá</button>
          </div>
        </div>`;
      document.body.appendChild(modal);
    }

    const starLabels = { 1: "Rất tệ", 2: "Chưa hay", 3: "Bình thường", 4: "Khá hay", 5: "Tuyệt vời!" };
    let selected = Number(opts.initialRating) || 0;
    const titleEl = modal.querySelector("#csRateTitle");
    const subEl = modal.querySelector("#csRateSub");
    const labelEl = modal.querySelector("#csRateLabel");
    const commentEl = modal.querySelector("#csRateComment");
    const errEl = modal.querySelector("#csRateErr");
    const submitBtn = modal.querySelector("#csRateSubmit");
    const stars = Array.from(modal.querySelectorAll("#csRateStars button"));

    titleEl.textContent = opts.title || "Bạn vừa qua màn!";
    subEl.textContent = opts.subtitle || "Đánh giá sao cho trò chơi để giúp GameHub hoàn thiện hơn.";
    commentEl.value = opts.initialComment || "";
    errEl.style.display = "none";

    const paint = (val) => {
      stars.forEach(btn => {
        const n = Number(btn.dataset.star);
        const active = n <= val;
        const svg = btn.querySelector("svg");
        if (svg) svg.setAttribute("fill", active ? "#f59e0b" : "none");
        btn.style.transform = active ? "scale(1.1)" : "scale(1)";
      });
      labelEl.textContent = val ? `${val}/5 • ${starLabels[val]}` : "Chọn số sao";
    };
    paint(selected);

    stars.forEach(btn => {
      btn.onclick = () => { selected = Number(btn.dataset.star); paint(selected); errEl.style.display = "none"; };
      btn.onmouseenter = () => paint(Number(btn.dataset.star));
      btn.onmouseleave = () => paint(selected);
    });
    modal.querySelector("#csRateLater").onclick = () => {
      sessionStorage.setItem(ratingSkipKey(gid), "1");
      modal.style.display = "none";
    };
    submitBtn.onclick = async () => {
      if (!selected) { errEl.textContent = "Vui lòng chọn từ 1 đến 5 sao."; errEl.style.display = "block"; return; }
      submitBtn.disabled = true;
      submitBtn.textContent = "Đang gửi...";
      const { error } = await submitGameRating(gid, selected, commentEl.value);
      submitBtn.disabled = false;
      submitBtn.textContent = "Gửi đánh giá";
      if (error) { errEl.textContent = error.message || "Không gửi được đánh giá."; errEl.style.display = "block"; return; }
      modal.style.display = "none";
      showMiniToast(`⭐ Cảm ơn bạn đã đánh giá ${selected}/5 sao!`);
      if (typeof opts.onSubmitted === "function") opts.onSubmitted(selected, commentEl.value.trim());
    };
    modal.style.display = "flex";
  }

  async function maybePromptRating(gameId) {
    const gid = normGameId(gameId || cfg.gameId);
    if (!gid || !isGamePage() || !currentUser || ratingPromptedInSession) return;
    if (sessionStorage.getItem(ratingSkipKey(gid)) === "1") return;
    const already = await hasUserRatedGame(gid);
    if (already || ratingPromptedInSession) return;
    ratingPromptedInSession = true;
    setTimeout(() => openRatingModal(gid), 450);
  }

  function setupWinModalObserver() {
    if (!isGamePage() || winObserver || typeof MutationObserver === "undefined") return;
    const ids = new Set(["modal-win", "endLevelModal", "modal-end", "modal-victory", "victory-modal"]);
    let fired = false;
    const check = () => {
      if (fired || ratingPromptedInSession) return;
      for (const id of ids) {
        const el = document.getElementById(id);
        if (!el || el.classList.contains("hidden")) continue;
        const st = window.getComputedStyle ? window.getComputedStyle(el) : null;
        if (st && (st.display === "none" || st.visibility === "hidden" || Number(st.opacity) === 0)) continue;
        const txt = (el.textContent || "").toLowerCase();
        if (/thua|thất bại|game over|3\/3/.test(txt)) continue;
        if (/thắng|hoàn thành|vượt màn|xuất sắc|chiến thắng|victory|win/.test(txt)) {
          fired = true;
          maybePromptRating(cfg.gameId);
          return;
        }
      }
    };
    winObserver = new MutationObserver(check);
    winObserver.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["class", "style"] });
  }

  function wrapLocalStorage() {
    if (storageWrapped) return;
    storageWrapped = true;
    const origSet = localStorage.setItem.bind(localStorage);
    localStorage.setItem = function (k, v) {
      origSet(k, v);
      if (Array.isArray(cfg.storageKeys) && cfg.storageKeys.includes(k)) {
        const tk = localTsKey();
        if (tk) origSet(tk, String(Date.now()));
        const ok = localOwnerKey();
        if (ok && currentUser?.id) origSet(ok, currentUser.id);
        scheduleSave();
        if (isGamePage() && currentUser && baselineProgressScore !== null) {
          const nextScore = readLocalPayload().progressScore;
          if (nextScore > baselineProgressScore) {
            baselineProgressScore = nextScore;
            maybePromptRating(cfg.gameId);
          }
        }
      }
    };
  }

  async function init(options) {
    if (new URLSearchParams(location.search).get("embed") === "1") {
      if (!document.getElementById("gamehub-embed-style")) {
        const s = document.createElement("style");
        s.id = "gamehub-embed-style";
        s.textContent =
          'a[href="index.html"],a[href="./index.html"],a[href="../index.html"]{display:none!important;}';
        document.head.appendChild(s);
      }
      return;
    }
    cfg = { ...cfg, ...options };
    injectUI();
    wrapLocalStorage();
    if (isGamePage()) baselineProgressScore = readLocalPayload().progressScore;
    if (cfg.gameId && cfg.gameId !== "hub" && cfg.gameId !== "hub-room" && cfg.gameId !== "room") {
      try {
        const PS_KEY = "gamehub_play_stats_v1";
        const PS_ALIAS = { "classic-animal": "classic-animal-matching", "classic-animal-matching-game": "classic-animal-matching" };
        const psId = PS_ALIAS[String(cfg.gameId).trim()] || String(cfg.gameId).trim();
        const psDay = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
        const psUpdate = (addSec, addSess) => {
          try {
            const raw = localStorage.getItem(PS_KEY);
            const all = raw ? JSON.parse(raw) : {};
            const map = all && typeof all === "object" && !Array.isArray(all) ? all : {};
            const cur = map[psId] && typeof map[psId] === "object" ? map[psId] : { totalSeconds: 0, sessions: 0, lastPlayedAt: null, daily: {} };
            if (!cur.daily || typeof cur.daily !== "object") cur.daily = {};
            const dk = psDay();
            const day = cur.daily[dk] && typeof cur.daily[dk] === "object" ? cur.daily[dk] : { seconds: 0, sessions: 0 };
            if (addSess > 0) { cur.sessions = (Number(cur.sessions) || 0) + addSess; day.sessions = (Number(day.sessions) || 0) + addSess; }
            if (addSec > 0) { cur.totalSeconds = (Number(cur.totalSeconds) || 0) + addSec; day.seconds = (Number(day.seconds) || 0) + addSec; }
            cur.lastPlayedAt = new Date().toISOString();
            cur.daily[dk] = day;
            map[psId] = cur;
            localStorage.setItem(PS_KEY, JSON.stringify(map));
          } catch {}
        };
        psUpdate(0, 1);
        let psStart = document.visibilityState === "visible" ? Date.now() : 0;
        const psFlush = () => {
          if (!psStart) return;
          const sec = Math.floor((Date.now() - psStart) / 1000);
          if (sec > 0) { psUpdate(sec, 0); psStart = Date.now(); }
        };
        document.addEventListener("visibilitychange", () => {
          if (document.visibilityState === "hidden") { psFlush(); psStart = 0; }
          else if (!psStart) psStart = Date.now();
        });
        window.addEventListener("pagehide", psFlush);
        setInterval(() => { if (document.visibilityState === "visible") psFlush(); }, 15000);
      } catch {}
    }

    if (LOCAL_ONLY_MODE) {
      const sess = readJsonLS(LOCAL_KEYS.session, null);
      const users = readJsonLS(LOCAL_KEYS.users, []);
      const found = sess?.id ? users.find((u) => u.id === sess.id) : null;
      applyLocalSession(found || null);
      if (isGamePage()) {
        trackGamePlay(cfg.gameId);
        setupWinModalObserver();
      }
    } else if (isConfigured()) {
      sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: {
          storageKey: "gamehub_supabase_auth",
          persistSession: true,
          autoRefreshToken: true,
        },
      });
      const { data } = await sb.auth.getSession();
      await handleSession(data?.session || null);
      sb.auth.onAuthStateChange((_evt, session) => {
        handleSession(session);
      });
      startPresence();
      if (isGamePage()) {
        trackGamePlay(cfg.gameId);
        setupWinModalObserver();
      }
    } else {
      refreshAuthButton();
    }

    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden" && pendingSync)
        pushToCloud({ keepalive: true });
    });
    window.addEventListener("beforeunload", () => {
      if (pendingSync) pushToCloud({ keepalive: true });
      if (presenceChannel && sb) try { sb.removeChannel(presenceChannel); } catch {}
    });
  }

  const profileExtraKey = (user) => {
    const k = (user?.id || user?.email || "").toString().trim().toLowerCase();
    return k ? `gamehub_profile_extra:${k}` : null;
  };
  const readProfileExtra = (user) => {
    const k = profileExtraKey(user);
    const raw = k ? readJsonLS(k, {}) : {};
    return {
      bio: typeof raw?.bio === "string" ? raw.bio : "",
      phone: typeof raw?.phone === "string" ? raw.phone : "",
      birthday: typeof raw?.birthday === "string" ? raw.birthday : "",
      gender: ["male", "female", "other"].includes(raw?.gender) ? raw.gender : "",
      location: typeof raw?.location === "string" ? raw.location : "",
    };
  };
  const writeProfileExtra = (user, data) => {
    const k = profileExtraKey(user);
    if (!k) return;
    writeJsonLS(k, data);
  };

  async function getProfile() {
    if (!currentUser) return null;
    const extra = readProfileExtra(currentUser);
    if (LOCAL_ONLY_MODE) {
      const users = readJsonLS(LOCAL_KEYS.users, []);
      const u = users.find((x) => x.id === currentUser.id);
      return {
        display_name: u?.display_name ?? currentDisplayName ?? "",
        avatar_url: u?.avatar_url || "",
        status: u?.status || "active",
        last_login_at: u?.last_login_at || null,
        created_at: u?.created_at || null,
        email: u?.email || currentUser.email || "",
        ...extra,
      };
    }
    if (!sb) return null;
    try {
      const { data, error } = await sb.from("profiles").select("display_name, avatar_url, status, last_login_at, created_at").eq("user_id", currentUser.id).maybeSingle();
      if (error || !data) {
        return {
          display_name: currentDisplayName || currentUser.user_metadata?.display_name || "",
          avatar_url: currentUser.avatar_url || currentUser.user_metadata?.avatar_url || "",
          status: "active",
          last_login_at: null,
          created_at: currentUser.created_at || null,
          email: currentUser.email || "",
          ...extra,
        };
      }
      return { ...data, email: currentUser.email || "", ...extra };
    } catch { return null; }
  }

  async function updateProfile(patch) {
    if (!currentUser) return { ok: false, error: "Bạn cần đăng nhập để cập nhật thông tin." };
    const src = patch && typeof patch === "object" ? patch : {};
    const curExtra = readProfileExtra(currentUser);
    const hasName = Object.prototype.hasOwnProperty.call(src, "display_name");
    let nextName = currentDisplayName || currentUser.user_metadata?.display_name || "";
    if (hasName) {
      nextName = typeof src.display_name === "string" ? src.display_name.trim() : "";
      if (!nextName) return { ok: false, error: "Tên hiển thị không được để trống." };
      if (nextName.length > 40) return { ok: false, error: "Tên hiển thị tối đa 40 ký tự." };
    }
    const nextExtra = { ...curExtra };
    if (Object.prototype.hasOwnProperty.call(src, "bio")) {
      const v = typeof src.bio === "string" ? src.bio.trim() : "";
      if (v.length > 300) return { ok: false, error: "Giới thiệu bản thân tối đa 300 ký tự." };
      nextExtra.bio = v;
    }
    if (Object.prototype.hasOwnProperty.call(src, "phone")) {
      const v = typeof src.phone === "string" ? src.phone.trim() : "";
      if (v.length > 30) return { ok: false, error: "Số điện thoại tối đa 30 ký tự." };
      nextExtra.phone = v;
    }
    if (Object.prototype.hasOwnProperty.call(src, "location")) {
      const v = typeof src.location === "string" ? src.location.trim() : "";
      if (v.length > 120) return { ok: false, error: "Khu vực / Địa chỉ tối đa 120 ký tự." };
      nextExtra.location = v;
    }
    if (Object.prototype.hasOwnProperty.call(src, "gender")) {
      const v = typeof src.gender === "string" ? src.gender.trim() : "";
      if (v && !["male", "female", "other"].includes(v)) return { ok: false, error: "Giới tính không hợp lệ." };
      nextExtra.gender = v;
    }
    if (Object.prototype.hasOwnProperty.call(src, "birthday")) {
      const v = typeof src.birthday === "string" ? src.birthday.trim() : "";
      if (v && !/^\d{4}-\d{2}-\d{2}$/.test(v)) return { ok: false, error: "Ngày sinh không hợp lệ (YYYY-MM-DD)." };
      nextExtra.birthday = v;
    }
    const hasExtraChange = ["bio", "phone", "birthday", "gender", "location"].some((k) => Object.prototype.hasOwnProperty.call(src, k));
    if (LOCAL_ONLY_MODE) {
      if (hasName) {
        const users = readJsonLS(LOCAL_KEYS.users, []);
        const idx = users.findIndex((x) => x.id === currentUser.id);
        if (idx >= 0) { users[idx].display_name = nextName; writeJsonLS(LOCAL_KEYS.users, users); }
        currentDisplayName = nextName;
        currentUser = { ...currentUser, user_metadata: { ...(currentUser.user_metadata || {}), display_name: nextName } };
      }
      writeProfileExtra(currentUser, nextExtra);
      if (typeof cfg.onAuthChange === "function") { try { cfg.onAuthChange(currentUser, isAdminUser); } catch {} }
      return { ok: true, localOnly: true, profile: await getProfile() };
    }
    if (!sb) return { ok: false, error: "Chưa cấu hình Supabase." };
    try {
      if (hasName) {
        const { error } = await sb.from("profiles").update({ display_name: nextName }).eq("user_id", currentUser.id);
        if (error) return { ok: false, error: error.message || "Không thể cập nhật tên hiển thị." };
        currentDisplayName = nextName;
        currentUser = { ...currentUser, user_metadata: { ...(currentUser.user_metadata || {}), display_name: nextName } };
        refreshAuthButton();
      }
      writeProfileExtra(currentUser, nextExtra);
      if (typeof cfg.onAuthChange === "function") { try { cfg.onAuthChange(currentUser, isAdminUser); } catch {} }
      const message = hasExtraChange ? "Đã lưu hồ sơ (thông tin mở rộng được lưu cục bộ trên thiết bị này)." : undefined;
      return { ok: true, localOnly: Boolean(hasExtraChange && !hasName), profile: await getProfile(), ...(message ? { message } : {}) };
    } catch (err) {
      return { ok: false, error: formatAuthError(err) };
    }
  }

  async function changePassword(currentPassword, newPassword) {
    if (!currentUser) return { error: "Bạn cần đăng nhập để đổi mật khẩu." };
    const curPass = typeof currentPassword === "string" ? currentPassword : "";
    const nextPass = typeof newPassword === "string" ? newPassword : "";
    if (!curPass) return { error: "Vui lòng nhập mật khẩu hiện tại." };
    if (nextPass.length < 8 || !/[A-Za-z]/.test(nextPass) || !/\d/.test(nextPass))
      return { error: "Mật khẩu mới phải có ít nhất 8 ký tự, gồm ít nhất 1 chữ cái và 1 chữ số." };
    if (nextPass === curPass) return { error: "Mật khẩu mới phải khác mật khẩu hiện tại." };
    if (LOCAL_ONLY_MODE) {
      const users = readJsonLS(LOCAL_KEYS.users, []);
      const idx = users.findIndex((x) => x.id === currentUser.id);
      if (idx < 0 || users[idx].passHash !== hashLocalPass(curPass))
        return { error: "Mật khẩu hiện tại không đúng." };
      users[idx].passHash = hashLocalPass(nextPass);
      writeJsonLS(LOCAL_KEYS.users, users);
      return { ok: true };
    }
    if (!sb) return { error: "Chưa cấu hình Supabase." };
    const email = (currentUser.email || "").trim();
    if (!email) return { error: "Không tìm thấy email tài khoản." };
    try {
      const { error: reauthErr } = await sb.auth.signInWithPassword({ email, password: curPass });
      if (reauthErr) {
        const low = String(reauthErr.message || "").toLowerCase();
        return { error: low.includes("invalid login credentials") ? "Mật khẩu hiện tại không đúng." : formatAuthError(reauthErr) };
      }
      const { error: updErr } = await sb.auth.updateUser({ password: nextPass });
      if (updErr) return { error: formatAuthError(updErr) };
      return { ok: true };
    } catch (err) {
      return { error: formatAuthError(err) };
    }
  }

  function dataUrlToBlob(dataUrl) {
    const m = /^data:(image\/(png|jpeg|jpg|webp|gif));base64,(.+)$/i.exec(dataUrl);
    if (!m) return null;
    const rawSub = m[2].toLowerCase();
    const ext = rawSub === "jpeg" ? "jpg" : rawSub;
    const mime = rawSub === "jpg" ? "image/jpeg" : m[1].toLowerCase();
    const bin = atob(m[3]);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return { blob: new Blob([bytes], { type: mime }), mime, ext };
  }

  async function updateAvatar(avatarUrl) {
    const val = typeof avatarUrl === "string" ? avatarUrl.trim() : "";
    if (!currentUser) return { error: null, localOnly: true, avatar_url: val || null };
    if (LOCAL_ONLY_MODE) {
      const users = readJsonLS(LOCAL_KEYS.users, []);
      const idx = users.findIndex((x) => x.id === currentUser.id);
      if (idx >= 0) { users[idx].avatar_url = val; writeJsonLS(LOCAL_KEYS.users, users); }
      currentAvatarUrl = val;
      currentUser = { ...currentUser, avatar_url: val, user_metadata: { ...(currentUser.user_metadata || {}), avatar_url: val } };
      if (typeof cfg.onAuthChange === "function") { try { cfg.onAuthChange(currentUser, isAdminUser); } catch {} }
      return { error: null, localOnly: true, avatar_url: val };
    }
    if (!sb) return { error: "Chưa cấu hình Supabase.", localOnly: true, avatar_url: null };
    let finalUrl = val;
    if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(val)) {
      try {
        const parsed = dataUrlToBlob(val);
        if (!parsed) return { error: "Định dạng ảnh không hợp lệ.", localOnly: true, avatar_url: null };
        const path = `${currentUser.id}/avatar.${parsed.ext}`;
        const { error: upErr } = await sb.storage.from("avatars").upload(path, parsed.blob, { upsert: true, contentType: parsed.mime });
        if (upErr) {
          return {
            error: upErr?.message || "Không tải được ảnh lên Storage.",
            localOnly: true,
            avatar_url: null,
            message: "Ảnh đang lưu trên thiết bị (chưa tạo bucket avatars trên Supabase).",
          };
        }
        const pub = sb.storage.from("avatars").getPublicUrl(path);
        const pubUrl = pub?.data?.publicUrl || "";
        if (!pubUrl) return { error: "Không lấy được đường dẫn ảnh công khai.", localOnly: true, avatar_url: null };
        finalUrl = `${pubUrl}${pubUrl.includes("?") ? "&" : "?"}t=${Date.now()}`;
        if (finalUrl.length > 500) return { error: "Đường dẫn ảnh quá dài (giới hạn 500 ký tự).", localOnly: true, avatar_url: null };
      } catch (err) {
        return {
          error: err?.message || "Không tải được ảnh lên Storage.",
          localOnly: true,
          avatar_url: null,
          message: "Ảnh đang lưu trên thiết bị (chưa tạo bucket avatars trên Supabase).",
        };
      }
    } else if (/^data:image\//i.test(val) || val.length > 500) {
      return { error: null, localOnly: true, avatar_url: null, message: "Ảnh tải lên được lưu trên thiết bị này (giới hạn DB avatar_url là 500 ký tự)." };
    }
    try {
      const { error } = await sb.from("profiles").update({ avatar_url: finalUrl }).eq("user_id", currentUser.id);
      if (error) return { error: error.message || String(error), localOnly: true, avatar_url: null };
      currentAvatarUrl = finalUrl;
      currentUser = { ...currentUser, avatar_url: finalUrl, user_metadata: { ...(currentUser.user_metadata || {}), avatar_url: finalUrl } };
      if (typeof cfg.onAuthChange === "function") { try { cfg.onAuthChange(currentUser, isAdminUser); } catch {} }
      return { error: null, localOnly: false, avatar_url: finalUrl };
    } catch (err) {
      return { error: err?.message || String(err), localOnly: true, avatar_url: null };
    }
  }

  async function fetchCloudSavesSummary() {
    if (!currentUser) return [];
    if (LOCAL_ONLY_MODE) {
      const meta = readJsonLS(LOCAL_KEYS.savesMeta, {});
      const out = {};
      for (const [k, ts] of Object.entries(meta || {})) {
        const gid = normGameId(k);
        if (gid && ts) out[gid] = ts;
      }
      try {
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && k.startsWith("gh_ts:")) {
            const gid = normGameId(k.slice(6));
            const ms = Number(localStorage.getItem(k) || 0);
            if (gid && ms > 0 && !out[gid]) out[gid] = new Date(ms).toISOString();
          }
        }
      } catch {}
      return Object.entries(out)
        .map(([game_id, updated_at]) => ({ game_id, updated_at }))
        .sort((a, b) => Date.parse(b.updated_at || 0) - Date.parse(a.updated_at || 0));
    }
    if (!sb) return [];
    try {
      const { data, error } = await sb.from("game_saves").select("game_id, updated_at").eq("user_id", currentUser.id).order("updated_at", { ascending: false });
      if (error || !Array.isArray(data)) return [];
      return data;
    } catch { return []; }
  }

  async function fetchRecentTopRatings(limit = 20) {
    const myLocalAv = () => (typeof window !== "undefined" && window.UserAvatar?.get ? window.UserAvatar.get(currentUser) : (currentUser?.avatar_url || ""));
    if (LOCAL_ONLY_MODE) {
      const users = new Map(readJsonLS(LOCAL_KEYS.users, []).map((u) => [u.id, u]));
      const ratings = readJsonLS(LOCAL_KEYS.ratings, []);
      return ratings
        .filter((r) => Number(r?.rating) >= 4)
        .sort((a, b) => Date.parse(b.updated_at || 0) - Date.parse(a.updated_at || 0))
        .slice(0, limit)
        .map((r) => {
          const u = users.get(r.user_id);
          const isMine = Boolean(currentUser && r.user_id === currentUser.id);
          return { ...r, display_name: r.display_name || u?.display_name || "Người chơi", avatar_url: (isMine ? myLocalAv() : "") || u?.avatar_url || r.avatar_url || "", is_mine: isMine };
        });
    }
    if (!sb) return [];
    try {
      const { data, error } = await sb.rpc("get_recent_top_ratings", { p_limit: limit });
      if (!error && Array.isArray(data)) {
        const myAv = myLocalAv();
        const myName = String(currentDisplayName || "").trim().toLowerCase();
        return data.map((r) => {
          const isMine = Boolean(currentUser && ((r.user_id && r.user_id === currentUser.id) || (!r.user_id && myName && String(r.display_name || "").trim().toLowerCase() === myName)));
          return isMine && myAv ? { ...r, avatar_url: myAv, is_mine: true } : r;
        });
      }
    } catch {}
    try {
      const { data, error } = await sb.from("game_ratings").select("id, game_id, rating, comment, updated_at").gte("rating", 4).order("updated_at", { ascending: false }).limit(limit);
      if (error || !Array.isArray(data)) return [];
      return data;
    } catch { return []; }
  }

  async function fetchGameComments(gameId) {
    const gid = normGameId(gameId);
    if (!gid) return { items: [], error: "Thiếu gameId" };
    const myLocalAv = () => (typeof window !== "undefined" && window.UserAvatar?.get ? window.UserAvatar.get(currentUser) : (currentUser?.avatar_url || ""));
    if (LOCAL_ONLY_MODE) {
      const users = new Map(readJsonLS(LOCAL_KEYS.users, []).map((u) => [u.id, u]));
      const comments = readJsonLS(LOCAL_KEYS.comments, []).filter((c) => normGameId(c.game_id) === gid);
      const likes = readJsonLS(LOCAL_KEYS.commentLikes, []);
      const items = comments
        .map((c) => {
          const cLikes = likes.filter((l) => l.comment_id === c.id);
          const u = users.get(c.user_id);
          const isMine = Boolean(currentUser && c.user_id === currentUser.id);
          return {
            ...c,
            display_name: c.display_name || u?.display_name || "Người chơi",
            avatar_url: (isMine ? myLocalAv() : "") || u?.avatar_url || c.avatar_url || "",
            is_mine: isMine,
            like_count: cLikes.length,
            liked_by_me: Boolean(currentUser && cLikes.some((l) => l.user_id === currentUser.id)),
          };
        })
        .sort((a, b) => Date.parse(a.created_at || 0) - Date.parse(b.created_at || 0));
      return { items, error: null };
    }
    if (!sb) return { items: [], error: "Chưa cấu hình Supabase" };
    try {
      const { data, error } = await sb.rpc("get_game_comments", { p_game_id: gid });
      const rows = Array.isArray(data) ? data : [];
      const myAv = myLocalAv();
      const items = myAv && currentUser
        ? rows.map((c) => (c.user_id === currentUser.id ? { ...c, avatar_url: myAv, is_mine: true } : c))
        : rows;
      return { items, error: error ? error.message : null };
    } catch (err) {
      return { items: [], error: err?.message || String(err) };
    }
  }

  async function addGameComment(gameId, content, parentId = null) {
    if ((!LOCAL_ONLY_MODE && !sb) || !currentUser) return { data: null, error: { message: "Chưa đăng nhập" } };
    const gid = normGameId(gameId);
    const text = String(content || "").trim();
    if (!gid || text.length < 1 || text.length > 500)
      return { data: null, error: { message: "Nội dung bình luận phải từ 1 đến 500 ký tự." } };
    if (LOCAL_ONLY_MODE) {
      const comments = readJsonLS(LOCAL_KEYS.comments, []);
      const nowIso = new Date().toISOString();
      const row = {
        id: makeLocalId(),
        game_id: gid,
        user_id: currentUser.id,
        parent_id: parentId || null,
        content: text,
        display_name: currentDisplayName || "Người chơi",
        avatar_url: "",
        created_at: nowIso,
        updated_at: nowIso,
      };
      comments.push(row);
      writeJsonLS(LOCAL_KEYS.comments, comments);
      return { data: row, error: null };
    }
    try {
      const { data, error } = await sb.from("game_comments").insert({
        game_id: gid,
        user_id: currentUser.id,
        parent_id: parentId || null,
        content: text,
      }).select().maybeSingle();
      return { data: data || null, error: error || null };
    } catch (err) {
      return { data: null, error: { message: err?.message || String(err) } };
    }
  }

  async function deleteGameComment(commentId) {
    if ((!LOCAL_ONLY_MODE && !sb) || !currentUser) return { error: { message: "Chưa đăng nhập" } };
    if (LOCAL_ONLY_MODE) {
      const comments = readJsonLS(LOCAL_KEYS.comments, []);
      const target = comments.find((c) => c.id === commentId && c.user_id === currentUser.id);
      if (!target) return { error: null };
      const removedIds = new Set([commentId]);
      for (const c of comments) {
        if (c.parent_id === commentId) removedIds.add(c.id);
      }
      writeJsonLS(LOCAL_KEYS.comments, comments.filter((c) => !removedIds.has(c.id)));
      const likes = readJsonLS(LOCAL_KEYS.commentLikes, []);
      writeJsonLS(LOCAL_KEYS.commentLikes, likes.filter((l) => !removedIds.has(l.comment_id)));
      return { error: null };
    }
    try {
      const { error } = await sb.from("game_comments").delete().eq("id", commentId).eq("user_id", currentUser.id);
      return { error: error || null };
    } catch (err) {
      return { error: { message: err?.message || String(err) } };
    }
  }

  async function adminFetchComments(gameId = "") {
    if ((!LOCAL_ONLY_MODE && !sb) || !currentUser || !isAdminUser) return { items: [], error: "Chỉ dành cho Admin" };
    const gid = normalizeGameId(gameId);
    if (LOCAL_ONLY_MODE) {
      const users = new Map(readJsonLS(LOCAL_KEYS.users, []).map((u) => [u.id, u]));
      const items = readJsonLS(LOCAL_KEYS.comments, [])
        .filter((c) => !gid || c.game_id === gid)
        .map((c) => ({ ...c, display_name: users.get(c.user_id)?.display_name || "Người chơi" }))
        .sort((a, b) => Date.parse(b.created_at || 0) - Date.parse(a.created_at || 0));
      return { items, error: null };
    }
    try {
      let q = sb.from("game_comments").select("id, game_id, user_id, parent_id, content, created_at, updated_at").order("created_at", { ascending: false }).limit(200);
      if (gid) q = q.eq("game_id", gid);
      const { data, error } = await q;
      if (error) return { items: [], error: error.message };
      const rows = Array.isArray(data) ? data : [];
      const uids = [...new Set(rows.map((r) => r.user_id).filter(Boolean))];
      let pMap = {};
      if (uids.length) {
        const { data: profs } = await sb.from("profiles").select("user_id, display_name").in("user_id", uids);
        if (Array.isArray(profs)) pMap = Object.fromEntries(profs.map((p) => [p.user_id, p.display_name || "Người chơi"]));
      }
      return { items: rows.map((r) => ({ ...r, display_name: pMap[r.user_id] || "Người chơi" })), error: null };
    } catch (err) {
      return { items: [], error: err?.message || String(err) };
    }
  }

  async function adminDeleteComment(commentId) {
    if ((!LOCAL_ONLY_MODE && !sb) || !currentUser || !isAdminUser) return { error: { message: "Chỉ dành cho Admin" } };
    if (LOCAL_ONLY_MODE) {
      const comments = readJsonLS(LOCAL_KEYS.comments, []);
      const removedIds = new Set([commentId]);
      for (const c of comments) if (c.parent_id === commentId) removedIds.add(c.id);
      writeJsonLS(LOCAL_KEYS.comments, comments.filter((c) => !removedIds.has(c.id)));
      writeJsonLS(LOCAL_KEYS.commentLikes, readJsonLS(LOCAL_KEYS.commentLikes, []).filter((l) => !removedIds.has(l.comment_id)));
      return { error: null };
    }
    try {
      const { data, error } = await sb.from("game_comments").delete().eq("id", commentId).select("id");
      if (error) return { error };
      if (!Array.isArray(data) || !data.length) return { error: { message: "Không xóa được bản ghi (chưa có RLS policy DELETE cho Admin)." } };
      return { error: null };
    } catch (err) {
      return { error: { message: err?.message || String(err) } };
    }
  }

  async function adminFetchRatings(gameId = "") {
    if ((!LOCAL_ONLY_MODE && !sb) || !currentUser || !isAdminUser) return { items: [], error: "Chỉ dành cho Admin" };
    const gid = normalizeGameId(gameId);
    if (LOCAL_ONLY_MODE) {
      const users = new Map(readJsonLS(LOCAL_KEYS.users, []).map((u) => [u.id, u]));
      const items = readJsonLS(LOCAL_KEYS.ratings, [])
        .filter((r) => !gid || r.game_id === gid)
        .map((r) => ({ ...r, display_name: users.get(r.user_id)?.display_name || "Người chơi" }))
        .sort((a, b) => Date.parse(b.updated_at || b.created_at || 0) - Date.parse(a.updated_at || a.created_at || 0));
      return { items, error: null };
    }
    try {
      let q = sb.from("game_ratings").select("id, game_id, user_id, rating, comment, created_at, updated_at").order("updated_at", { ascending: false }).limit(200);
      if (gid) q = q.eq("game_id", gid);
      const { data, error } = await q;
      if (error) return { items: [], error: error.message };
      const rows = Array.isArray(data) ? data : [];
      const uids = [...new Set(rows.map((r) => r.user_id).filter(Boolean))];
      let pMap = {};
      if (uids.length) {
        const { data: profs } = await sb.from("profiles").select("user_id, display_name").in("user_id", uids);
        if (Array.isArray(profs)) pMap = Object.fromEntries(profs.map((p) => [p.user_id, p.display_name || "Người chơi"]));
      }
      return { items: rows.map((r) => ({ ...r, display_name: pMap[r.user_id] || "Người chơi" })), error: null };
    } catch (err) {
      return { items: [], error: err?.message || String(err) };
    }
  }

  async function adminDeleteRating(ratingId) {
    if ((!LOCAL_ONLY_MODE && !sb) || !currentUser || !isAdminUser) return { error: { message: "Chỉ dành cho Admin" } };
    if (LOCAL_ONLY_MODE) {
      writeJsonLS(LOCAL_KEYS.ratings, readJsonLS(LOCAL_KEYS.ratings, []).filter((r) => r.id !== ratingId));
      return { error: null };
    }
    try {
      const { data, error } = await sb.from("game_ratings").delete().eq("id", ratingId).select("id");
      if (error) return { error };
      if (!Array.isArray(data) || !data.length) return { error: { message: "Không xóa được bản ghi (chưa có RLS policy DELETE cho Admin)." } };
      return { error: null };
    } catch (err) {
      return { error: { message: err?.message || String(err) } };
    }
  }

  async function toggleCommentLike(commentId) {
    if ((!LOCAL_ONLY_MODE && !sb) || !currentUser) return { liked: false, like_count: 0, error: { message: "Chưa đăng nhập" } };
    if (LOCAL_ONLY_MODE) {
      const likes = readJsonLS(LOCAL_KEYS.commentLikes, []);
      const idx = likes.findIndex((l) => l.comment_id === commentId && l.user_id === currentUser.id);
      let liked = false;
      if (idx >= 0) {
        likes.splice(idx, 1);
        liked = false;
      } else {
        likes.push({ comment_id: commentId, user_id: currentUser.id, created_at: new Date().toISOString() });
        liked = true;
      }
      writeJsonLS(LOCAL_KEYS.commentLikes, likes);
      const like_count = likes.filter((l) => l.comment_id === commentId).length;
      return { liked, like_count, error: null };
    }
    try {
      const { data, error } = await sb.rpc("toggle_comment_like", { p_comment_id: commentId });
      if (error) return { liked: false, like_count: 0, error };
      const row = Array.isArray(data) ? data[0] : data;
      return { liked: Boolean(row?.liked), like_count: Number(row?.like_count ?? 0), error: null };
    } catch (err) {
      return { liked: false, like_count: 0, error: { message: err?.message || String(err) } };
    }
  }

  window.CloudSave = {
    init,
    scheduleSave,
    pushToCloud,
    checkAdminRole,
    isConfigured,
    fetchHubStats,
    fetchMyGameRating,
    submitGameRating,
    openRatingModal,
    openAuthModal: () => { if (openAuthModalFn) openAuthModalFn(); },
    signOut: async () => { if (LOCAL_ONLY_MODE) { applyLocalSession(null); return null; } return sb ? sb.auth.signOut() : null; },
    getSyncInfo: () => ({ configured: isConfigured(), localOnly: LOCAL_ONLY_MODE, user: currentUser, isAdmin: isAdminUser, displayName: currentDisplayName, lastSyncError: LOCAL_ONLY_MODE ? null : lastSyncError, adminCheckError: LOCAL_ONLY_MODE ? null : adminCheckError }),
    getProfile,
    updateProfile,
    changePassword,
    updateAvatar,
    fetchCloudSavesSummary,
    fetchRecentTopRatings,
    fetchGameComments,
    addGameComment,
    deleteGameComment,
    adminFetchComments,
    adminDeleteComment,
    adminFetchRatings,
    adminDeleteRating,
    toggleCommentLike,
    notifyStageClear: (gid) => maybePromptRating(gid || cfg.gameId),
    getOnlineCounts: () => ({ ...onlineCounts }),
    getUser: () => currentUser,
    isAdmin: () => isAdminUser,
    signInWithEmail: async (email, password) => {
      if (LOCAL_ONLY_MODE) {
        const emailKey = String(email || "").trim().toLowerCase();
        const users = readJsonLS(LOCAL_KEYS.users, []);
        const found = users.find((u) => u.email === emailKey && u.passHash === hashLocalPass(password));
        if (!found) return { error: { message: "Email hoặc mật khẩu không đúng." } };
        found.last_login_at = new Date().toISOString();
        writeJsonLS(LOCAL_KEYS.users, users);
        applyLocalSession(found);
        return { data: { user: currentUser }, error: null };
      }
      return sb
        ? sb.auth.signInWithPassword({ email, password })
        : { error: { message: "Chưa cấu hình Supabase" } };
    },
  };
  function syncNativeTheme(fromObserver) {
    try {
      const isDark = fromObserver
        ? document.documentElement.classList.contains("dark")
        : document.documentElement.classList.contains("dark") || localStorage.getItem("gamehub_theme") === "dark";
      if (window.GameHubNative && typeof window.GameHubNative.setDarkMode === "function")
        window.GameHubNative.setDarkMode(Boolean(isDark));
    } catch {}
  }

  syncNativeTheme(false);
  try {
    if (typeof MutationObserver !== "undefined" && document.documentElement) {
      new MutationObserver(() => syncNativeTheme(true)).observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["class"],
      });
    }
  } catch {}
})();
