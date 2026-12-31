(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (typeof root !== "undefined") root.UserAvatar = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const STORAGE_KEY = "gamehub_avatar_v1";
  const MAX_DATA_URL_LEN = 120 * 1024;
  const PRESETS = [
    { id: "fox", label: "Cáo lửa", emoji: "🦊", bg: "linear-gradient(135deg,#ff9a56,#ff5e3a)" },
    { id: "cat", label: "Mèo neon", emoji: "🐱", bg: "linear-gradient(135deg,#a78bfa,#ec4899)" },
    { id: "panda", label: "Gấu trúc", emoji: "🐼", bg: "linear-gradient(135deg,#64748b,#334155)" },
    { id: "dragon", label: "Rồng xanh", emoji: "🐉", bg: "linear-gradient(135deg,#10b981,#047857)" },
    { id: "alien", label: "Người ngoài hành tinh", emoji: "👽", bg: "linear-gradient(135deg,#22d3ee,#0284c7)" },
    { id: "robot", label: "Robot", emoji: "🤖", bg: "linear-gradient(135deg,#60a5fa,#4f46e5)" },
    { id: "rocket", label: "Tên lửa", emoji: "🚀", bg: "linear-gradient(135deg,#f97316,#dc2626)" },
    { id: "crown", label: "Vương miện", emoji: "👑", bg: "linear-gradient(135deg,#facc15,#f59e0b)" },
    { id: "gamepad", label: "Game thủ", emoji: "🎮", bg: "linear-gradient(135deg,#14b8a6,#0f766e)" },
    { id: "lightning", label: "Tia chớp", emoji: "⚡", bg: "linear-gradient(135deg,#fde047,#ea580c)" },
    { id: "unicorn", label: "Kỳ lân", emoji: "🦄", bg: "linear-gradient(135deg,#f472b6,#818cf8)" },
    { id: "ninja", label: "Ninja", emoji: "🥷", bg: "linear-gradient(135deg,#475569,#0f172a)" },
  ];
  const PRESET_MAP = new Map(PRESETS.map((p) => [p.id, p]));
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function isValidValue(val) {
    if (typeof val !== "string") return false;
    const v = val.trim();
    if (!v) return true;
    if (v.startsWith("preset:")) return PRESET_MAP.has(v.slice(7));
    if (/^https:\/\//i.test(v)) return v.length <= 500;
    if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(v)) return v.length <= MAX_DATA_URL_LEN;
    return false;
  }

  function readLocal() {
    try {
      const raw = typeof localStorage !== "undefined" ? localStorage.getItem(STORAGE_KEY) : "";
      const v = typeof raw === "string" ? raw.trim() : "";
      return v && isValidValue(v) ? v : "";
    } catch (_err) {
      return "";
    }
  }

  function get(user) {
    const remote = typeof user?.avatar_url === "string" ? user.avatar_url.trim()
      : (typeof user?.user_metadata?.avatar_url === "string" ? user.user_metadata.avatar_url.trim() : "");
    if (remote && (remote.startsWith("preset:") || /^https:\/\//i.test(remote)) && isValidValue(remote)) return remote;
    const local = readLocal();
    if (local) return local;
    return remote && isValidValue(remote) ? remote : "";
  }

  function set(val) {
    const v = typeof val === "string" ? val.trim() : "";
    if (!isValidValue(v)) return { ok: false, error: "Ảnh đại diện không hợp lệ hoặc vượt quá 120KB." };
    try {
      if (typeof localStorage !== "undefined") {
        if (v) localStorage.setItem(STORAGE_KEY, v);
        else localStorage.removeItem(STORAGE_KEY);
      }
    } catch (_err) {
      return { ok: false, error: "Không thể lưu vào bộ nhớ thiết bị." };
    }
    try {
      if (typeof window !== "undefined" && typeof CustomEvent === "function") {
        window.dispatchEvent(new CustomEvent("gamehub:avatar-changed", { detail: { avatar: v } }));
      }
    } catch (_err) {}
    return { ok: true, value: v };
  }

  function clear() {
    return set("");
  }

  function compressImageFile(file, size = 160) {
    return new Promise((resolve, reject) => {
      if (!file || !/^image\//i.test(file.type || "")) return reject(new Error("Vui lòng chọn file ảnh hợp lệ."));
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Không thể đọc file ảnh."));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("Ảnh bị lỗi hoặc không hỗ trợ."));
        img.onload = () => {
          try {
            const canvas = document.createElement("canvas");
            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext("2d");
            const side = Math.min(img.width, img.height);
            const sx = Math.max(0, (img.width - side) / 2);
            const sy = Math.max(0, (img.height - side) / 2);
            ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
            let url = canvas.toDataURL("image/jpeg", 0.82);
            if (url.length > MAX_DATA_URL_LEN) url = canvas.toDataURL("image/jpeg", 0.6);
            if (url.length > MAX_DATA_URL_LEN) return reject(new Error("Ảnh sau khi nén vẫn lớn hơn 120KB."));
            resolve(url);
          } catch (_err) {
            reject(new Error("Không thể xử lý ảnh trên trình duyệt này."));
          }
        };
        img.src = String(reader.result || "");
      };
      reader.readAsDataURL(file);
    });
  }

  function toHtml({ name = "G", avatar = "", size = 32, sizeClass = "" } = {}) {
    const label = String(name || "G").trim() || "G";
    const initial = esc(label.charAt(0).toUpperCase() || "G");
    const v = typeof avatar === "string" ? avatar.trim() : "";
    const dim = size ? `width:${size}px;height:${size}px;` : "";
    const cls = sizeClass ? ` ${esc(sizeClass)}` : "";
    if (v.startsWith("preset:") && PRESET_MAP.has(v.slice(7))) {
      const p = PRESET_MAP.get(v.slice(7));
      const fs = Math.round((size || 32) * 0.52);
      return `<span class="rounded-full shrink-0 inline-flex items-center justify-center${cls}" role="img" aria-label="${esc(label)}" style="${dim}background:${p.bg};font-size:${fs}px;line-height:1;">${p.emoji}</span>`;
    }
    if ((/^https:\/\//i.test(v) || /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(v)) && v.length <= MAX_DATA_URL_LEN) {
      return `<img src="${esc(v)}" alt="${esc(label)}" class="rounded-full shrink-0 object-cover${cls}" style="${dim}object-fit:cover;" loading="lazy" />`;
    }
    const fs = Math.round((size || 32) * 0.44);
    return `<span class="rounded-full font-bold shrink-0 inline-flex items-center justify-center${cls}" style="${dim}font-size:${fs}px;background:rgba(1,135,95,0.14);color:#01875f;">${initial}</span>`;
  }

  function renderInto(el, { name = "G", avatar = "" } = {}) {
    if (!el) return;
    const label = String(name || "G").trim() || "G";
    const initial = label.charAt(0).toUpperCase() || "G";
    const v = typeof avatar === "string" ? avatar.trim() : "";
    el.innerHTML = "";
    el.style.background = "";
    if (v.startsWith("preset:") && PRESET_MAP.has(v.slice(7))) {
      const p = PRESET_MAP.get(v.slice(7));
      el.style.background = p.bg;
      const sp = document.createElement("span");
      sp.textContent = p.emoji;
      sp.style.cssText = "font-size:1.25em;line-height:1;display:flex;align-items:center;justify-content:center;width:100%;height:100%;";
      sp.setAttribute("role", "img");
      sp.setAttribute("aria-label", label);
      el.appendChild(sp);
      return;
    }
    if ((/^https:\/\//i.test(v) || /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(v)) && v.length <= MAX_DATA_URL_LEN) {
      const img = document.createElement("img");
      img.src = v;
      img.alt = label;
      img.style.cssText = "width:100%;height:100%;object-fit:cover;border-radius:999px;display:block;";
      img.onerror = () => { el.innerHTML = ""; el.textContent = initial; };
      el.appendChild(img);
      return;
    }
    el.textContent = initial;
  }

  return { STORAGE_KEY, MAX_DATA_URL_LEN, PRESETS, isValidValue, get, set, clear, compressImageFile, toHtml, renderInto };
});
