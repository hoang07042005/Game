(() => {
  const VERSION_URL = 'https://hoang07042005.github.io/Game/ota/version.json';
  const FALLBACK_VERSION = '0.0.0';

  const cap = window.Capacitor;
  const updater = cap?.Plugins?.CapacitorUpdater;
  if (!cap?.isNativePlatform?.() || !updater) return;

  // Notify immediately so CapacitorUpdater does not roll back the active bundle.
  Promise.resolve(updater.notifyAppReady()).catch(() => {});

  const parseVersion = (v) => String(v || '').replace(/^v/i, '').split(/[+-]/)[0].split('.').map((n) => parseInt(n, 10) || 0);
  const isNewer = (remote, current) => {
    const a = parseVersion(remote);
    const b = parseVersion(current);
    const len = Math.max(a.length, b.length, 3);
    for (let i = 0; i < len; i++) {
      const diff = (a[i] || 0) - (b[i] || 0);
      if (diff !== 0) return diff > 0;
    }
    return false;
  };

  const escapeHtml = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const showUpdateModal = (data, isApk = false) => {
    if (document.getElementById('ota-update-modal')) return;
    const rawVer = isApk ? data.apkVersion : data.version;
    const versionLabel = String(rawVer || '').replace(/^v/i, '');
    const title = isApk ? `Có phiên bản app mới (v${versionLabel})` : `Có bản cập nhật mới (v${versionLabel})`;
    const apkHintHtml = isApk
      ? '<p style="margin:8px 0 0;font-size:13px;line-height:1.5;color:var(--play-text,#202124);">Bản cập nhật này có thay đổi ở phần ứng dụng (native). Nhấn Cập nhật để tải file .apk mới về cài đặt (dữ liệu của bạn vẫn được giữ nguyên).</p>'
      : '';
    const notesHtml = data.notes
      ? `<p style="margin:8px 0 0;font-size:13px;line-height:1.5;color:var(--play-muted,#5f6368);white-space:pre-line;">${escapeHtml(data.notes)}</p>`
      : '';

    const overlay = document.createElement('div');
    overlay.id = 'ota-update-modal';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(0,0,0,0.55);backdrop-filter:blur(2px);';
    overlay.innerHTML = `
      <div style="width:100%;max-width:360px;background:var(--play-bg,#ffffff);color:var(--play-text,#202124);border:1px solid var(--play-border,#e0e3e7);border-radius:18px;padding:20px;box-shadow:0 16px 40px rgba(0,0,0,0.22);">
        <div style="font-size:17px;font-weight:700;line-height:1.35;">${escapeHtml(title)}</div>
        ${apkHintHtml}
        ${notesHtml}
        <div id="ota-update-status" style="display:none;margin-top:12px;font-size:13px;color:var(--play-muted,#5f6368);"></div>
        <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:18px;">
          <button id="ota-later-btn" type="button" style="padding:9px 14px;border-radius:10px;border:1px solid var(--play-border,#e0e3e7);background:var(--play-surface,#f0f4f9);color:var(--play-text,#202124);font-size:14px;font-weight:600;cursor:pointer;">Để sau</button>
          <button id="ota-update-btn" type="button" style="padding:9px 16px;border-radius:10px;border:none;background:var(--play-green,#01875f);color:#ffffff;font-size:14px;font-weight:600;cursor:pointer;">Cập nhật</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);

    const laterBtn = overlay.querySelector('#ota-later-btn');
    const updateBtn = overlay.querySelector('#ota-update-btn');
    const statusEl = overlay.querySelector('#ota-update-status');

    laterBtn.addEventListener('click', () => overlay.remove());

    updateBtn.addEventListener('click', async () => {
      if (isApk) {
        window.open(data.apkUrl, '_blank', 'noopener');
        overlay.remove();
        return;
      }

      laterBtn.disabled = true;
      updateBtn.disabled = true;
      updateBtn.textContent = 'Đang tải...';
      statusEl.style.display = 'block';
      statusEl.textContent = 'Đang tải bản cập nhật (0%)...';

      let listener = null;
      try {
        try {
          if (typeof updater.addListener === 'function') {
            listener = await updater.addListener('download', (ev) => {
              const pct = typeof ev?.percent === 'number' ? Math.max(0, Math.min(100, Math.round(ev.percent))) : null;
              if (pct !== null) statusEl.textContent = `Đang tải bản cập nhật (${pct}%)...`;
            });
          }
        } catch (_le) {}
        const opts = { url: data.url, version: data.version };
        if (data.checksum) opts.checksum = data.checksum;
        const bundle = await updater.download(opts);
        statusEl.textContent = 'Đang áp dụng bản cập nhật...';
        await updater.set({ id: bundle.id });
      } catch (err) {
        const detail = [err?.code, err?.message].filter(Boolean).join(': ') || (err ? String(err) : '');
        statusEl.style.color = '#d93025';
        statusEl.textContent = detail
          ? `Không thể cập nhật lúc này (${detail}).`
          : 'Không thể cập nhật lúc này. Vui lòng thử lại sau.';
        console.error('[OTA] update failed:', err);
        laterBtn.disabled = false;
        updateBtn.disabled = false;
        updateBtn.textContent = 'Thử lại';
      } finally {
        if (listener && typeof listener.remove === 'function') listener.remove().catch(() => {});
      }
    });
  };

  const checkForUpdate = async () => {
    try {
      let nativeVersion = '';
      let currentVersion = FALLBACK_VERSION;
      try {
        const info = await updater.current();
        nativeVersion = info?.native || '';
        const bundleVer = info?.bundle?.version;
        currentVersion = bundleVer && bundleVer !== 'builtin' ? bundleVer : FALLBACK_VERSION;
      } catch (_e) {}

      const res = await fetch(`${VERSION_URL}?t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (!data) return;

      const hasApkUpdate = Boolean(data.apkVersion && data.apkUrl && nativeVersion && isNewer(data.apkVersion, nativeVersion));
      if (!hasApkUpdate && (!data.version || !data.url || !isNewer(data.version, currentVersion))) return;

      const openModal = () => showUpdateModal(data, hasApkUpdate);
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', openModal, { once: true });
      } else {
        openModal();
      }
    } catch (_err) {
      // Fail silently on network/parse errors so startup is never blocked.
    }
  };

  checkForUpdate();
})();
