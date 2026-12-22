(function () {
  // Điền URL và Anon Key từ Supabase Project Settings -> API
  const SUPABASE_URL =
    window.SUPABASE_URL || "https://tbehcuhseqffekgsgmod.supabase.co";
  const SUPABASE_ANON_KEY =
    window.SUPABASE_ANON_KEY ||
    "sb_publishable_HOyUfI181TvBFbq0Iabx_g_cZMaotli";

  let sb = null;
  let currentUser = null;
  let currentAccessToken = null;
  let isAdminUser = false;
  let storageWrapped = false;
  let cfg = {
    gameId: null,
    storageKeys: [],
    getProgressScore: null,
    onCloudLoaded: null,
    onAuthChange: null,
  };
  let saveTimer = null;
  let pendingSync = false;
  let lastSyncError = null;
  let adminCheckError = null;

  const isConfigured = () =>
    Boolean(SUPABASE_URL && SUPABASE_ANON_KEY && window.supabase);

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

  async function syncFromCloudOnLogin() {
    if (!sb || !currentUser) return;
    const tag = (currentUser.email || "").split("@")[0] || "Cloud";
    if (!shouldSyncGame()) {
      setStatus(`☁️ ${tag}`, "ok");
      return;
    }
    setStatus("⏳ Đang đồng bộ...", "warn");
    try {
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
    if (!sb || !currentUser || !shouldSyncGame()) return;
    pendingSync = true;
    setStatus("⏳ Chờ lưu...", "warn");
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => pushToCloud(), 2500);
  }

  function injectUI() {
    if (document.getElementById("csFloatingBar")) return;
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
        <form id="csEmailForm" style="display:flex;flex-direction:column;gap:8px;">
          <input id="csEmailInput" type="email" required placeholder="Email..." style="padding:9px 12px;border-radius:10px;border:1px solid #334155;background:#1e293b;color:#fff;font-size:13px;" />
          <input id="csPassInput" type="password" required minlength="6" placeholder="Mật khẩu (tối thiểu 6 ký tự)..." style="padding:9px 12px;border-radius:10px;border:1px solid #334155;background:#1e293b;color:#fff;font-size:13px;" />
          <div style="display:flex;gap:8px;">
            <button type="submit" data-mode="login" style="flex:1;padding:9px;border-radius:10px;border:none;background:#10b981;color:#fff;font-weight:800;font-size:13px;cursor:pointer;">Đăng nhập</button>
            <button id="csSignupBtn" type="button" style="flex:1;padding:9px;border-radius:10px;border:1px solid #334155;background:#1e293b;color:#e2e8f0;font-weight:700;font-size:13px;cursor:pointer;">Đăng ký</button>
          </div>
        </form>
        <button id="csGoogleBtn" type="button" style="margin-top:10px;width:100%;padding:9px;border-radius:10px;border:1px solid #334155;background:#fff;color:#0f172a;font-weight:800;font-size:13px;cursor:pointer;">G Đăng nhập bằng Google</button>
        <p id="csModalMsg" style="margin-top:10px;font-size:12px;color:#cbd5e1;min-height:16px;"></p>
      </div>
    `;
    document.body.appendChild(modal);

    const authBtn = document.getElementById("csAuthBtn");
    const msgEl = document.getElementById("csModalMsg");
    authBtn.onclick = async () => {
      if (currentUser && sb) {
        await sb.auth.signOut();
        return;
      }
      document.getElementById("csConfigWarn").style.display = isConfigured()
        ? "none"
        : "block";
      msgEl.textContent = "";
      modal.style.display = "flex";
    };
    document.getElementById("csCloseModal").onclick = () => {
      modal.style.display = "none";
    };
    modal.onclick = (e) => {
      if (e.target === modal) modal.style.display = "none";
    };

    document.getElementById("csEmailForm").onsubmit = async (e) => {
      e.preventDefault();
      if (!sb) return;
      msgEl.textContent = "Đang đăng nhập...";
      const { error } = await sb.auth.signInWithPassword({
        email: document.getElementById("csEmailInput").value.trim(),
        password: document.getElementById("csPassInput").value,
      });
      if (error) {
        msgEl.textContent = error.message;
        return;
      }
      modal.style.display = "none";
    };
    document.getElementById("csSignupBtn").onclick = async () => {
      if (!sb) return;
      const form = document.getElementById("csEmailForm");
      if (form && !form.reportValidity()) return;
      msgEl.textContent = "Đang tạo tài khoản...";
      const { error } = await sb.auth.signUp({
        email: document.getElementById("csEmailInput").value.trim(),
        password: document.getElementById("csPassInput").value,
      });
      msgEl.textContent = error
        ? error.message
        : "Đăng ký thành công! Kiểm tra email hoặc đăng nhập ngay.";
    };
    document.getElementById("csGoogleBtn").onclick = async () => {
      if (!sb) return;
      msgEl.textContent = "Đang chuyển tới Google...";
      const { error } = await sb.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: window.location.href },
      });
      if (error) msgEl.textContent = error.message;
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
    document.getElementById("csStatusBadge").onclick = () => {
      if (!isAdminUser || !(lastSyncError || adminCheckError)) return;
      document.getElementById("csErrDetailPre").textContent = JSON.stringify(
        { lastSyncError, adminCheckError },
        null,
        2,
      );
      errModal.style.display = "flex";
    };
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
      setStatus(isConfigured() ? "💾 Lưu máy" : "💾 Offline", "slate");
    }
  }

  let lastSessionUid = "__init__";
  async function handleSession(session) {
    currentAccessToken = session?.access_token || null;
    const uid = session?.user?.id || null;
    if (uid === lastSessionUid && currentUser?.id === uid) return;
    lastSessionUid = uid;
    currentUser = session?.user || null;
    isAdminUser = currentUser ? await checkAdminRole() : false;
    refreshAuthButton();
    if (currentUser) await syncFromCloudOnLogin();
    if (typeof cfg.onAuthChange === "function")
      cfg.onAuthChange(currentUser, isAdminUser);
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
        scheduleSave();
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

    if (isConfigured()) {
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
    } else {
      refreshAuthButton();
    }

    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden" && pendingSync)
        pushToCloud({ keepalive: true });
    });
    window.addEventListener("beforeunload", () => {
      if (pendingSync) pushToCloud({ keepalive: true });
    });
  }

  window.CloudSave = {
    init,
    scheduleSave,
    pushToCloud,
    checkAdminRole,
    isConfigured,
    getUser: () => currentUser,
    isAdmin: () => isAdminUser,
    signInWithEmail: async (email, password) =>
      sb
        ? sb.auth.signInWithPassword({ email, password })
        : { error: { message: "Chưa cấu hình Supabase" } },
  };
})();
