(function () {
  if (window.UIHelpers) return;
  let toastEl = null;
  let toastTimer = null;

  function ensureStyles() {
    if (document.getElementById("gh-ui-helpers-style")) return;
    const s = document.createElement("style");
    s.id = "gh-ui-helpers-style";
    s.textContent = [
      ".gh-toast{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:9999;max-width:92vw;padding:10px 18px;border-radius:999px;background:#0f172a;color:#f8fafc;border:1px solid rgba(148,163,184,.35);font:600 13px/1.35 system-ui,sans-serif;box-shadow:0 10px 28px rgba(0,0,0,.35);pointer-events:none;transition:opacity .18s ease}",
      ".gh-toast.gh-ok{background:#064e3b;border-color:rgba(16,185,129,.6)}",
      ".gh-toast.gh-err{background:#7f1d1d;border-color:rgba(248,113,113,.65)}",
      ".gh-toast.gh-warn{background:#78350f;border-color:rgba(251,191,36,.6)}",
      ".gh-modal-bg{position:fixed;inset:0;z-index:10000;background:rgba(2,6,23,.65);display:flex;align-items:center;justify-content:center;padding:16px}",
      ".gh-modal{width:100%;max-width:380px;background:#0f172a;color:#f8fafc;border:1px solid rgba(148,163,184,.28);border-radius:18px;padding:20px;font-family:system-ui,sans-serif;box-shadow:0 18px 48px rgba(0,0,0,.45)}",
      ".gh-modal h3{margin:0 0 8px;font-size:16px;font-weight:800}",
      ".gh-modal p{margin:0 0 18px;font-size:13px;color:#cbd5e1;line-height:1.5}",
      ".gh-modal-actions{display:flex;justify-content:flex-end;gap:8px}",
      ".gh-btn{border:none;border-radius:10px;padding:8px 14px;font-size:13px;font-weight:700;cursor:pointer}",
      ".gh-btn-cancel{background:#1e293b;color:#e2e8f0}",
      ".gh-btn-ok{background:#01875f;color:#fff}",
      ".gh-btn-danger{background:#dc2626;color:#fff}",
    ].join("");
    document.head.appendChild(s);
  }

  function toast(message, tone = "info", duration = 2600) {
    ensureStyles();
    if (!toastEl) {
      toastEl = document.createElement("div");
      document.body.appendChild(toastEl);
    }
    toastEl.className = "gh-toast" + (tone === "ok" ? " gh-ok" : tone === "err" ? " gh-err" : tone === "warn" ? " gh-warn" : "");
    toastEl.textContent = String(message ?? "");
    toastEl.style.opacity = "1";
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { if (toastEl) toastEl.style.opacity = "0"; }, duration);
  }

  function confirmModal(opts) {
    ensureStyles();
    const cfg = typeof opts === "string" ? { message: opts } : (opts || {});
    return new Promise((resolve) => {
      const bg = document.createElement("div");
      bg.className = "gh-modal-bg";
      const box = document.createElement("div");
      box.className = "gh-modal";
      const title = document.createElement("h3");
      title.textContent = cfg.title || "Xác nhận";
      const msg = document.createElement("p");
      msg.textContent = cfg.message || "";
      const actions = document.createElement("div");
      actions.className = "gh-modal-actions";
      const cancelBtn = document.createElement("button");
      cancelBtn.type = "button";
      cancelBtn.className = "gh-btn gh-btn-cancel";
      cancelBtn.textContent = cfg.cancelText || "Huỷ";
      const okBtn = document.createElement("button");
      okBtn.type = "button";
      okBtn.className = "gh-btn " + (cfg.danger ? "gh-btn-danger" : "gh-btn-ok");
      okBtn.textContent = cfg.confirmText || "Đồng ý";
      const close = (val) => { bg.remove(); resolve(val); };
      cancelBtn.onclick = () => close(false);
      okBtn.onclick = () => close(true);
      bg.onclick = (e) => { if (e.target === bg) close(false); };
      actions.append(cancelBtn, okBtn);
      box.append(title, msg, actions);
      bg.appendChild(box);
      document.body.appendChild(bg);
      okBtn.focus();
    });
  }

  window.UIHelpers = { toast, confirm: confirmModal };
})();
