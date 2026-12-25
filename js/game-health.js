(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (typeof root !== "undefined") root.GameHealth = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const GAMES = [
    { id: "fruit-ninja", title: "Chém Hoa Quả - Fruit Slash Dojo", category: "Hành động", badge: "50 Màn", url: "games/fruit-ninja.html", logo: "images/hub/logo-fruit-ninja.jpg", banner: "images/hub/banner-fruit-ninja.jpg", icon: "images/hub/logo-fruit-ninja.jpg", image: "images/hub/banner-fruit-ninja.jpg" },
    { id: "arrow-escape", title: "Arrow Escape", category: "Giải đố", badge: "2.000 Màn", url: "games/arrow-escape.html", logo: "images/hub/logo-arrow-escape.svg", banner: "images/hub/banner-arrow-escape.jpg", icon: "images/hub/logo-arrow-escape.svg", image: "images/hub/banner-arrow-escape.jpg" },
    { id: "candy-kingdom", title: "Candy Kingdom", category: "Giải đố", badge: "2.000 Màn", url: "games/candy-kingdom.html", logo: "images/hub/logo-candy-kingdom.svg", banner: "images/hub/banner-candy-kingdom.jpg", icon: "images/hub/logo-candy-kingdom.svg", image: "images/hub/banner-candy-kingdom.jpg" },
    { id: "classic-animal-matching", title: "Nối Thú Cổ Điển", category: "Cổ điển", badge: "1.000 Level", url: "games/classic-animal-matching-game.html", logo: "images/hub/logo-classic-animal.svg", banner: "images/hub/banner-classic-animal.svg", icon: "images/hub/logo-classic-animal.svg", image: "images/hub/banner-classic-animal.svg" },
    { id: "blockudoku", title: "Xếp Khối Gỗ - Blockudoku", category: "Giải đố", badge: "50 Màn + Cổ Điển", url: "games/blockudoku.html", logo: "images/hub/logo-blockudoku.svg", banner: "images/hub/banner-blockudoku.svg", icon: "images/hub/logo-blockudoku.svg", image: "images/hub/banner-blockudoku.svg" },
    { id: "parking-jam", title: "Mở Khóa Bãi Đỗ Xe - Parking Jam", category: "Giải đố", badge: "50 Bãi Đỗ", url: "games/parking-jam.html", logo: "images/hub/logo-parking-jam.jpg", banner: "images/hub/banner-parking-jam.jpg", icon: "images/hub/logo-parking-jam.jpg", image: "images/hub/banner-parking-jam.jpg" },
    { id: "water-sort", title: "Đổ Nước Phân Loại Màu - Water Sort", category: "Giải đố", badge: "300 Cấp Độ", url: "games/water-sort.html", logo: "images/hub/logo-water-sort.svg", banner: "images/hub/banner-water-sort.svg", icon: "images/hub/logo-water-sort.svg", image: "images/hub/banner-water-sort.svg" },
    { id: "tower-defense", title: "Thành Cổ Sa Mạc 3D - Tower Defense", category: "Chiến thuật", badge: "20 Màn", url: "games/tower-defense.html", logo: "images/hub/logo-tower-defense.png", banner: "images/tower-defense/td-bg-campaign.webp", icon: "images/hub/logo-tower-defense.png", image: "images/tower-defense/td-bg-campaign.webp" },
    { id: "vua-tu-vung", title: "Vua Từ Vựng — Nối Từ & Điền Từ", category: "Trí tuệ", badge: "2 Chế độ", url: "games/vua-tu-vung.html", logo: "images/hub/logo-vua-tu-vung.jpg", banner: "images/hub/banner-vua-tu-vung.jpg", icon: "images/hub/logo-vua-tu-vung.jpg", image: "images/hub/banner-vua-tu-vung.jpg" },
    { id: "knife-hit", title: "Knife Hit — Phóng Dao Khúc Gỗ", category: "Hành động", badge: "36 Skin Dao", url: "games/knife-hit.html", logo: "images/hub/logo-knife-hit.jpg", banner: "images/hub/banner-knife-hit.jpg", icon: "images/hub/logo-knife-hit.jpg", image: "images/hub/banner-knife-hit.jpg" },
    { id: "suika-merge", title: "Suika Merge — Ghép Hoa Quả Vật Lý", category: "Giải đố", badge: "16 Bậc Quả", url: "games/suika-merge.html", logo: "images/hub/logo-suika-merge.jpg", banner: "images/hub/banner-suika-merge.jpg", icon: "images/hub/logo-suika-merge.jpg", image: "images/hub/banner-suika-merge.jpg" },
    { id: "evoclash", title: "EvoClash VN — Đấu Trường Tiến Hóa", category: "Hành động", badge: "36 Cấp Độ", url: "games/evoclash.html", logo: "images/hub/logo-evoclash.jpg", banner: "images/hub/banner-evoclash.jpg", icon: "images/hub/logo-evoclash.jpg", image: "images/hub/banner-evoclash.jpg" },
  ];

  const nowMs = () => (typeof performance !== "undefined" && typeof performance.now === "function" ? performance.now() : Date.now());
  const round = (n, d = 1) => { const f = Math.pow(10, d); return Math.round((Number(n) || 0) * f) / f; };
  const isNum = (v) => v !== null && v !== undefined && Number.isFinite(Number(v));
  const byteSize = (text) => {
    const s = String(text || "");
    if (typeof TextEncoder !== "undefined") return new TextEncoder().encode(s).length;
    if (typeof Buffer !== "undefined") return Buffer.byteLength(s, "utf8");
    return s.length;
  };

  function computeHealth(metrics = {}) {
    const issues = [];
    const checks = [];
    const statusCode = isNum(metrics.statusCode) ? Number(metrics.statusCode) : null;
    const httpOk = typeof metrics.httpOk === "boolean" ? metrics.httpOk : (statusCode !== null && statusCode >= 200 && statusCode < 400);
    const latencyMs = isNum(metrics.latencyMs) ? Number(metrics.latencyMs) : null;
    const sizeKB = isNum(metrics.sizeKB) ? Number(metrics.sizeKB) : null;

    // 1. Availability (30 pts)
    const httpPts = httpOk ? 30 : (statusCode !== null && statusCode >= 400 && statusCode < 500 ? 5 : 0);
    checks.push({ key: "http", label: "Truy cập HTTP", passed: httpOk, points: httpPts, maxPoints: 30, detail: statusCode ? `HTTP ${statusCode}` : (metrics.error || "Không phản hồi"), severity: httpOk ? "ok" : "error" });
    if (!httpOk) issues.push(`Lỗi tải trang (${statusCode ? `HTTP ${statusCode}` : (metrics.error || "mất kết nối")})`);

    // 2. Load speed (15 pts)
    let latPts = 0, latSev = "error", latDetail = "Chưa đo được";
    if (httpOk && latencyMs !== null) {
      latDetail = `${Math.round(latencyMs)} ms`;
      if (latencyMs < 500) { latPts = 15; latSev = "ok"; }
      else if (latencyMs < 1000) { latPts = 10; latSev = "warn"; issues.push(`Tốc độ tải trung bình (${latDetail})`); }
      else if (latencyMs < 1800) { latPts = 5; latSev = "warn"; issues.push(`Tốc độ tải chậm (${latDetail})`); }
      else { latPts = 2; latSev = "error"; issues.push(`Tốc độ tải rất chậm (${latDetail})`); }
    }
    checks.push({ key: "latency", label: "Tốc độ tải", passed: latPts >= 10, points: latPts, maxPoints: 15, detail: latDetail, severity: latSev });

    // 3. Payload weight (10 pts)
    let sizePts = 0, sizeSev = "error", sizeDetail = "Chưa đo được";
    if (httpOk && sizeKB !== null) {
      sizeDetail = `${round(sizeKB, 1)} KB`;
      if (sizeKB < 250) { sizePts = 10; sizeSev = "ok"; }
      else if (sizeKB < 450) { sizePts = 7; sizeSev = "warn"; issues.push(`Dung lượng HTML hơi lớn (${sizeDetail})`); }
      else if (sizeKB < 750) { sizePts = 4; sizeSev = "warn"; issues.push(`Dung lượng HTML lớn (${sizeDetail})`); }
      else { sizePts = 1; sizeSev = "error"; issues.push(`Dung lượng HTML rất lớn (${sizeDetail})`); }
    }
    checks.push({ key: "size", label: "Dung lượng HTML", passed: sizePts >= 7, points: sizePts, maxPoints: 10, detail: sizeDetail, severity: sizeSev });

    // 4. Icon/asset reachability (10 pts)
    let iconPts = 5, iconSev = "info", iconDetail = "Chưa kiểm tra";
    if (metrics.iconOk === true) { iconPts = 10; iconSev = "ok"; iconDetail = "Tải bình thường"; }
    else if (metrics.iconOk === false) { iconPts = 0; iconSev = "error"; iconDetail = "Lỗi tải ảnh"; issues.push("Không tải được ảnh đại diện (icon/logo)"); }
    checks.push({ key: "icon", label: "Ảnh đại diện", passed: metrics.iconOk === true, points: iconPts, maxPoints: 10, detail: iconDetail, severity: iconSev });

    // 5. Integration checks: CloudSave + Responsive viewport (15 pts)
    const hasCloudSave = Boolean(metrics.hasCloudSave);
    const hasViewport = Boolean(metrics.hasResponsiveViewport);
    const csPts = hasCloudSave ? 8 : 0;
    const vpPts = hasViewport ? 7 : 0;
    if (!hasCloudSave) issues.push("Thiếu tích hợp cloud-save.js");
    if (!hasViewport) issues.push('Thiếu thẻ <meta name="viewport">');
    checks.push({ key: "cloudSave", label: "Tích hợp Cloud Save", passed: hasCloudSave, points: csPts, maxPoints: 8, detail: hasCloudSave ? "Đã gắn cloud-save.js" : "Chưa phát hiện", severity: hasCloudSave ? "ok" : "warn" });
    checks.push({ key: "viewport", label: "Tương thích di động", passed: hasViewport, points: vpPts, maxPoints: 7, detail: hasViewport ? "Có meta viewport" : "Thiếu meta viewport", severity: hasViewport ? "ok" : "warn" });

    // 6. Engagement & rating (20 pts) — neutral baseline when Supabase stats unavailable
    const hasStatsFlag = metrics.statsAvailable;
    const anyStat = isNum(metrics.plays) || isNum(metrics.online) || isNum(metrics.ratingAvg) || isNum(metrics.ratingCount);
    const statsAvailable = typeof hasStatsFlag === "boolean" ? hasStatsFlag : anyStat;
    let engPts = 14, engSev = "info", engDetail = "Chưa có dữ liệu Supabase (điểm trung tính)";
    if (statsAvailable) {
      const plays = Math.max(0, Number(metrics.plays) || 0);
      const online = Math.max(0, Number(metrics.online) || 0);
      const ratingCount = Math.max(0, Number(metrics.ratingCount) || 0);
      const ratingAvg = Math.max(0, Number(metrics.ratingAvg) || 0);
      const playPts = plays >= 500 ? 8 : plays >= 100 ? 6 : plays >= 20 ? 4 : plays >= 1 ? 2 : 1;
      const onlinePts = online >= 1 ? 2 : 0;
      const ratePts = ratingCount === 0 ? 6 : (ratingAvg >= 4.5 ? 10 : ratingAvg >= 4 ? 8 : ratingAvg >= 3.5 ? 6 : ratingAvg >= 3 ? 4 : 2);
      engPts = Math.min(20, playPts + onlinePts + ratePts);
      engSev = engPts >= 14 ? "ok" : engPts >= 9 ? "warn" : "error";
      engDetail = `${plays} lượt chơi · ${online} online · ${ratingCount > 0 ? `${round(ratingAvg, 1)}★ (${ratingCount})` : "chưa có đánh giá"}`;
      if (ratingCount > 0 && ratingAvg < 3.5) issues.push(`Đánh giá thấp (${round(ratingAvg, 1)}★ / ${ratingCount} lượt)`);
    } else {
      issues.push("Thông tin: Chưa có dữ liệu thống kê Supabase (tính điểm trung tính)");
    }
    checks.push({ key: "engagement", label: "Tương tác & Đánh giá", passed: engPts >= 12, points: engPts, maxPoints: 20, detail: engDetail, severity: engSev });

    const score = Math.max(0, Math.min(100, Math.round(httpPts + latPts + sizePts + iconPts + csPts + vpPts + engPts)));
    const status = score >= 80 ? "healthy" : score >= 50 ? "warning" : "critical";
    const label = status === "healthy" ? "Khỏe mạnh" : status === "warning" ? "Cần chú ý" : "Cảnh báo";
    return { score, status, label, issues, checks };
  }

  function summarize(results = []) {
    const list = Array.isArray(results) ? results : [];
    const total = list.length;
    let healthy = 0, warning = 0, critical = 0, scoreSum = 0, totalPlays = 0, totalOnline = 0;
    let ratingWeighted = 0, ratingTotalCount = 0;
    for (const item of list) {
      const h = item?.health || computeHealth(item?.metrics || item || {});
      const m = item?.metrics || item || {};
      if (h.status === "healthy") healthy++;
      else if (h.status === "warning") warning++;
      else critical++;
      scoreSum += Number(h.score) || 0;
      totalPlays += Math.max(0, Number(m.plays) || 0);
      totalOnline += Math.max(0, Number(m.online) || 0);
      const rc = Math.max(0, Number(m.ratingCount) || 0);
      const ra = Number(m.ratingAvg) || 0;
      if (rc > 0 && ra > 0) { ratingWeighted += ra * rc; ratingTotalCount += rc; }
    }
    return {
      total, healthy, warning, critical,
      avgScore: total ? Math.round(scoreSum / total) : 0,
      totalPlays, totalOnline,
      avgRating: ratingTotalCount ? round(ratingWeighted / ratingTotalCount, 2) : 0,
    };
  }

  async function probeAsset(url, fetchFn) {
    if (!url || !fetchFn) return null;
    try {
      const res = await fetchFn(url, { method: "HEAD", cache: "no-cache" });
      if (res && res.ok) return true;
      if (res && res.status !== 405 && res.status !== 501) return false;
    } catch (_) { /* fallback to GET */ }
    try {
      const res = await fetchFn(url, { method: "GET", cache: "no-cache" });
      return Boolean(res && res.ok);
    } catch (_) { return false; }
  }

  async function probeGame(game, fetchFn) {
    const fn = typeof fetchFn === "function" ? fetchFn : (typeof fetch === "function" ? fetch : null);
    const base = { statusCode: 0, httpOk: false, latencyMs: null, sizeKB: null, iconOk: null, hasCloudSave: false, hasResponsiveViewport: false, error: null };
    if (!game?.url || !fn) return { ...base, error: !game?.url ? "Thiếu URL game" : "Không có fetch" };
    const start = nowMs();
    try {
      const res = await fn(game.url, { method: "GET", cache: "no-cache" });
      const latencyMs = round(nowMs() - start, 0);
      const statusCode = Number(res?.status) || 0;
      const httpOk = Boolean(res?.ok || (statusCode >= 200 && statusCode < 400));
      let html = "", sizeKB = null;
      if (res && typeof res.text === "function") {
        html = await res.text();
        sizeKB = round(byteSize(html) / 1024, 1);
      }
      const assetUrl = game.logo || game.icon || game.banner || game.image || "";
      const iconOk = assetUrl ? await probeAsset(assetUrl, fn) : null;
      return {
        statusCode, httpOk, latencyMs, sizeKB, iconOk,
        hasCloudSave: /cloud-save\.js/i.test(html),
        hasResponsiveViewport: /<meta[^>]+name=["']viewport["']/i.test(html),
        error: httpOk ? null : `HTTP ${statusCode || "ERR"}`,
      };
    } catch (err) {
      return { ...base, latencyMs: round(nowMs() - start, 0), error: err?.message || "Lỗi mạng" };
    }
  }

  async function probeAll(games = GAMES, options = {}) {
    const list = Array.isArray(games) ? games : GAMES;
    const { statsMap = {}, onlineMap = {}, onProgress, fetchFn, concurrency = 4 } = options || {};
    const results = new Array(list.length);
    const hasStatsMap = statsMap && typeof statsMap === "object" && Object.keys(statsMap).length > 0;
    let nextIdx = 0, done = 0;

    async function worker() {
      while (nextIdx < list.length) {
        const idx = nextIdx++;
        const game = list[idx];
        const probed = await probeGame(game, fetchFn);
        const rawStat = statsMap?.[game.id];
        const statsAvailable = Boolean(rawStat) || hasStatsMap;
        const plays = rawStat ? Number(rawStat.playCount ?? rawStat.plays ?? 0) : (statsAvailable ? 0 : null);
        const ratingAvg = rawStat ? Number(rawStat.avgRating ?? rawStat.ratingAvg ?? 0) : (statsAvailable ? 0 : null);
        const ratingCount = rawStat ? Number(rawStat.ratingCount ?? 0) : (statsAvailable ? 0 : null);
        const online = onlineMap && Object.prototype.hasOwnProperty.call(onlineMap, game.id) ? Math.max(0, Number(onlineMap[game.id]) || 0) : (statsAvailable ? 0 : null);
        const metrics = { ...probed, plays, online, ratingAvg, ratingCount, statsAvailable };
        const health = computeHealth(metrics);
        const record = { ...game, metrics, health };
        results[idx] = record;
        done++;
        if (typeof onProgress === "function") onProgress(done, list.length, record);
      }
    }

    const workers = Array.from({ length: Math.max(1, Math.min(concurrency, list.length)) }, () => worker());
    await Promise.all(workers);
    return results;
  }

  return { GAMES, computeHealth, summarize, probeGame, probeAll };
});
