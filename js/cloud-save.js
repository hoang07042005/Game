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

  let sb = null;
  let currentUser = null;
  let currentAccessToken = null;
  let currentDisplayName = "";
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
    if (!sb || !currentUser) { currentDisplayName = ""; return; }
    const fallback = (currentUser.user_metadata?.display_name || "").trim() || (currentUser.email || "").split("@")[0] || "Cloud";
    currentDisplayName = fallback;
    try { await sb.rpc("touch_last_login"); } catch {}
    try {
      const { data, error } = await sb.from("profiles").select("display_name").eq("user_id", currentUser.id).maybeSingle();
      if (!error && data?.display_name && data.display_name.trim()) currentDisplayName = data.display_name.trim();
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

    const modal = document.createElement("div");
    modal.id = "csAuthModal";
    modal.style.cssText =
      "display:none;position:fixed;inset:0;z-index:10000;background:rgba(2,6,23,0.75);backdrop-filter:blur(6px);align-items:center;justify-content:center;padding:16px;font-family:system-ui,sans-serif;";
    modal.innerHTML = `
      <div style="width:100%;max-width:360px;background:#0f172a;color:#f8fafc;border:1px solid rgba(255,255,255,0.14);border-radius:20px;padding:20px;box-shadow:0 20px 50px rgba(0,0,0,0.5);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <strong style="font-size:16px;">☁️ Tài Khoản Đồng Bộ</strong>
          <button id="csCloseModal" type="button" style="background:transparent;border:none;color:#94a3b8;font-size:18px;cursor:pointer;">✕</button>
        </div>
        <p id="csConfigWarn" style="display:none;font-size:12px;color:#fbbf24;background:rgba(245,158,11,0.12);padding:8px 10px;border-radius:10px;margin-bottom:10px;">Chưa điền SUPABASE_URL và SUPABASE_ANON_KEY trong cloud-save.js.</p>
        <div style="display:flex;gap:6px;margin-bottom:12px;background:#1e293b;padding:4px;border-radius:12px;">
          <button id="csLoginTabBtn" type="button" style="flex:1;padding:7px;border-radius:9px;border:none;background:#10b981;color:#fff;font-weight:800;font-size:13px;cursor:pointer;">Đăng nhập</button>
          <button id="csSignupBtn" type="button" style="flex:1;padding:7px;border-radius:9px;border:none;background:transparent;color:#94a3b8;font-weight:700;font-size:13px;cursor:pointer;">Đăng ký</button>
        </div>
        <form id="csEmailForm" style="display:flex;flex-direction:column;gap:8px;">
          <div id="csDisplayNameWrap" style="display:none;">
            <input id="csDisplayNameInput" type="text" maxlength="40" placeholder="Tên hiển thị (tùy chọn, tối đa 40 ký tự)..." style="width:100%;box-sizing:border-box;padding:9px 12px;border-radius:10px;border:1px solid #334155;background:#1e293b;color:#fff;font-size:13px;" />
          </div>
          <input id="csEmailInput" type="email" required placeholder="Email..." style="padding:9px 12px;border-radius:10px;border:1px solid #334155;background:#1e293b;color:#fff;font-size:13px;" />
          <div style="position:relative;display:flex;align-items:center;">
            <input id="csPassInput" type="password" required placeholder="Mật khẩu..." style="width:100%;box-sizing:border-box;padding:9px 36px 9px 12px;border-radius:10px;border:1px solid #334155;background:#1e293b;color:#fff;font-size:13px;" />
            <button id="csTogglePassBtn" type="button" aria-label="Hiện/ẩn mật khẩu" style="position:absolute;right:8px;background:transparent;border:none;color:#94a3b8;font-size:14px;cursor:pointer;padding:2px 4px;">👁️</button>
          </div>
          <p id="csPassHint" style="display:none;margin:0;font-size:11px;color:#94a3b8;">Tối thiểu 8 ký tự, gồm ít nhất 1 chữ cái và 1 chữ số.</p>
          <div id="csPassConfirmWrap" style="display:none;">
            <input id="csPassConfirmInput" type="password" placeholder="Xác nhận mật khẩu..." style="width:100%;box-sizing:border-box;padding:9px 12px;border-radius:10px;border:1px solid #334155;background:#1e293b;color:#fff;font-size:13px;" />
          </div>
          <div style="display:flex;justify-content:flex-end;">
            <button id="csForgotPassBtn" type="button" style="background:transparent;border:none;color:#38bdf8;font-size:12px;cursor:pointer;padding:0;">Quên mật khẩu?</button>
          </div>
          <button id="csAuthSubmitBtn" type="submit" style="width:100%;padding:9px;border-radius:10px;border:none;background:#10b981;color:#fff;font-weight:800;font-size:13px;cursor:pointer;">Đăng nhập</button>
        </form>
        <button id="csGoogleBtn" type="button" style="margin-top:10px;width:100%;padding:9px;border-radius:10px;border:1px solid #334155;background:#fff;color:#0f172a;font-weight:800;font-size:13px;cursor:pointer;">G Đăng nhập bằng Google</button>
        <p id="csModalMsg" style="margin-top:10px;font-size:12px;color:#cbd5e1;min-height:16px;"></p>
      </div>
    `;
    document.body.appendChild(modal);

    const authBtn = document.getElementById("csAuthBtn");
    const msgEl = document.getElementById("csModalMsg");
    const loginTabBtn = document.getElementById("csLoginTabBtn");
    const signupTabBtn = document.getElementById("csSignupBtn");
    const displayNameWrap = document.getElementById("csDisplayNameWrap");
    const displayNameInput = document.getElementById("csDisplayNameInput");
    const emailInput = document.getElementById("csEmailInput");
    const passInput = document.getElementById("csPassInput");
    const passHint = document.getElementById("csPassHint");
    const passConfirmWrap = document.getElementById("csPassConfirmWrap");
    const passConfirmInput = document.getElementById("csPassConfirmInput");
    const forgotPassBtn = document.getElementById("csForgotPassBtn");
    const submitBtn = document.getElementById("csAuthSubmitBtn");
    const googleBtn = document.getElementById("csGoogleBtn");
    let authMode = "login";
    let isSubmitting = false;

    const setModalMsg = (text, kind) => {
      msgEl.textContent = text || "";
      msgEl.style.color = kind === "err" ? "#fca5a5" : kind === "ok" ? "#86efac" : "#cbd5e1";
    };
    const setAuthBusy = (busy, label) => {
      isSubmitting = busy;
      submitBtn.disabled = busy;
      forgotPassBtn.disabled = busy;
      googleBtn.disabled = busy;
      submitBtn.style.opacity = busy ? "0.65" : "1";
      submitBtn.textContent = busy ? (label || "Đang xử lý...") : (authMode === "login" ? "Đăng nhập" : "Đăng ký");
    };
    const setAuthMode = (mode) => {
      authMode = mode === "register" ? "register" : "login";
      const isReg = authMode === "register";
      loginTabBtn.style.background = isReg ? "transparent" : "#10b981";
      loginTabBtn.style.color = isReg ? "#94a3b8" : "#fff";
      signupTabBtn.style.background = isReg ? "#10b981" : "transparent";
      signupTabBtn.style.color = isReg ? "#fff" : "#94a3b8";
      displayNameWrap.style.display = isReg ? "block" : "none";
      passHint.style.display = isReg ? "block" : "none";
      passConfirmWrap.style.display = isReg ? "block" : "none";
      passConfirmInput.required = isReg;
      forgotPassBtn.style.display = isReg ? "none" : "inline-block";
      submitBtn.textContent = isReg ? "Đăng ký" : "Đăng nhập";
      setModalMsg("", "info");
    };

    loginTabBtn.onclick = () => { if (!isSubmitting) setAuthMode("login"); };
    signupTabBtn.onclick = () => { if (!isSubmitting) setAuthMode("register"); };
    document.getElementById("csTogglePassBtn").onclick = () => {
      const show = passInput.type === "password";
      passInput.type = show ? "text" : "password";
      passConfirmInput.type = show ? "text" : "password";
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

    googleBtn.onclick = async () => {
      if (isSubmitting) return;
      if (LOCAL_ONLY_MODE) {
        setModalMsg("Đăng nhập Google cần kết nối DB (hiện đang ở chế độ Local).", "info");
        return;
      }
      if (!sb) return;
      setAuthBusy(true, "Đang xử lý...");
      setModalMsg("Đang chuyển tới Google...", "info");
      try {
        const { error } = await sb.auth.signInWithOAuth({
          provider: "google",
          options: { redirectTo: window.location.href },
        });
        if (error) setModalMsg(formatAuthError(error), "err");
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

  async function getProfile() {
    if (!currentUser) return null;
    if (LOCAL_ONLY_MODE) {
      const users = readJsonLS(LOCAL_KEYS.users, []);
      const u = users.find((x) => x.id === currentUser.id);
      return {
        display_name: u?.display_name ?? currentDisplayName ?? "",
        avatar_url: u?.avatar_url || "",
        status: u?.status || "active",
        last_login_at: u?.last_login_at || null,
        created_at: u?.created_at || null,
      };
    }
    if (!sb) return null;
    try {
      const { data, error } = await sb.from("profiles").select("display_name, avatar_url, status, last_login_at, created_at").eq("user_id", currentUser.id).maybeSingle();
      if (error) return null;
      return data || null;
    } catch { return null; }
  }

  async function updateAvatar(avatarUrl) {
    const val = typeof avatarUrl === "string" ? avatarUrl.trim() : "";
    if (!currentUser) return { error: null, localOnly: true };
    if (LOCAL_ONLY_MODE) {
      const users = readJsonLS(LOCAL_KEYS.users, []);
      const idx = users.findIndex((x) => x.id === currentUser.id);
      if (idx >= 0) { users[idx].avatar_url = val; writeJsonLS(LOCAL_KEYS.users, users); }
      currentUser = { ...currentUser, avatar_url: val, user_metadata: { ...(currentUser.user_metadata || {}), avatar_url: val } };
      if (typeof cfg.onAuthChange === "function") { try { cfg.onAuthChange(currentUser, isAdminUser); } catch {} }
      return { error: null, localOnly: true };
    }
    if (/^data:image\//i.test(val) || val.length > 500) {
      return { error: null, localOnly: true, message: "Ảnh tải lên được lưu trên thiết bị này (giới hạn DB avatar_url là 500 ký tự)." };
    }
    if (!sb) return { error: { message: "Chưa cấu hình Supabase" } };
    try {
      const { error } = await sb.from("profiles").update({ avatar_url: val }).eq("user_id", currentUser.id);
      if (error) return { error };
      currentUser = { ...currentUser, avatar_url: val, user_metadata: { ...(currentUser.user_metadata || {}), avatar_url: val } };
      if (typeof cfg.onAuthChange === "function") { try { cfg.onAuthChange(currentUser, isAdminUser); } catch {} }
      return { error: null };
    } catch (err) {
      return { error: { message: err?.message || String(err) } };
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
