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
    { id: "mini-auto-chess", title: "Cờ Nhân Phẩm Mini 3D", category: "Chiến thuật", badge: "20 Cấp · 200 Màn", url: "games/mini-auto-chess.html", logo: "images/hub/logo-mini-auto-chess.jpg", banner: "images/hub/banner-mini-auto-chess.jpg", icon: "images/hub/logo-mini-auto-chess.jpg", image: "images/hub/banner-mini-auto-chess.jpg" },
    { id: "deep-miner", title: "Thợ Mỏ Địa Tầng 3D", category: "Chiến thuật", badge: "4 Địa Tầng", url: "games/deep-miner.html", logo: "images/hub/logo-deep-miner.svg", banner: "images/hub/banner-deep-miner.svg", icon: "images/hub/logo-deep-miner.svg", image: "images/hub/banner-deep-miner.svg" },
    { id: "quiz-arena", title: "Quiz Arena — Đấu Trường Trắc Nghiệm", category: "Trí tuệ", badge: "PIN • AI", url: "games/quiz-arena.html", logo: "images/hub/logo-quiz-arena.svg", banner: "images/hub/banner-quiz-arena.svg", icon: "images/hub/logo-quiz-arena.svg", image: "images/hub/banner-quiz-arena.svg" },
    { id: "slither-io", title: "Xà Vương — Đại Chiến Săn Mồi", category: "Hành động", badge: "Bot AI • Top 10", url: "games/slither-io.html", logo: "images/hub/logo-slither-io.svg", banner: "images/hub/banner-slither-io.svg", icon: "images/hub/logo-slither-io.svg", image: "images/hub/banner-slither-io.svg" },
    { id: "vortex-city-3d", title: "Vortex City 3D — Hố Đen Nuốt Thành Phố", category: "Hành động", badge: "3 Chế Độ • 12 Skin", url: "games/vortex-city-3d.html", logo: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 128 128'><defs><radialGradient id='g' cx='50%25' cy='50%25' r='55%25'><stop offset='0%25' stop-color='%23040612'/><stop offset='56%25' stop-color='%230b1026'/><stop offset='78%25' stop-color='%237c3aed'/><stop offset='94%25' stop-color='%2306b6d4'/><stop offset='100%25' stop-color='%230f172a'/></radialGradient></defs><rect width='128' height='128' rx='28' fill='%230f172a'/><circle cx='64' cy='64' r='48' fill='url(%23g)'/><circle cx='64' cy='64' r='34' fill='none' stroke='%2322d3ee' stroke-width='4' stroke-dasharray='18 8'/><circle cx='64' cy='64' r='24' fill='%23030712' stroke='%23f472b6' stroke-width='3'/><circle cx='26' cy='30' r='5' fill='%23facc15'/><circle cx='102' cy='96' r='4' fill='%2338bdf8'/><rect x='92' y='24' width='12' height='18' rx='2' fill='%23fb7185' transform='rotate(18 98 33)'/></svg>", banner: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 640 360'><defs><linearGradient id='sky' x1='0' y1='0' x2='0' y2='1'><stop offset='0%25' stop-color='%2338bdf8'/><stop offset='60%25' stop-color='%237dd3fc'/><stop offset='100%25' stop-color='%23e0f2fe'/></linearGradient><radialGradient id='hole' cx='50%25' cy='50%25' r='50%25'><stop offset='0%25' stop-color='%23020617'/><stop offset='62%25' stop-color='%230f172a'/><stop offset='82%25' stop-color='%23a855f7'/><stop offset='100%25' stop-color='%2322d3ee'/></radialGradient></defs><rect width='640' height='360' fill='url(%23sky)'/><rect y='210' width='640' height='150' fill='%23475569'/><rect y='225' width='640' height='120' fill='%23334155'/><g fill='%23fbbf24' opacity='0.85'><rect x='24' y='282' width='56' height='8' rx='3'/><rect x='116' y='282' width='56' height='8' rx='3'/><rect x='468' y='282' width='56' height='8' rx='3'/><rect x='560' y='282' width='56' height='8' rx='3'/></g><rect x='44' y='96' width='64' height='126' rx='6' fill='%23f97316'/><rect x='122' y='64' width='74' height='158' rx='6' fill='%230ea5e9'/><rect x='446' y='52' width='78' height='170' rx='6' fill='%238b5cf6'/><rect x='538' y='104' width='64' height='118' rx='6' fill='%2310b981'/><ellipse cx='320' cy='274' rx='132' ry='54' fill='url(%23hole)'/><ellipse cx='320' cy='274' rx='106' ry='40' fill='none' stroke='%2322d3ee' stroke-width='5' stroke-dasharray='26 12'/><ellipse cx='320' cy='274' rx='76' ry='28' fill='%23020617' stroke='%23f472b6' stroke-width='3'/><g transform='translate(286 154) rotate(16)'><rect width='44' height='78' rx='4' fill='%23ec4899'/><rect x='8' y='10' width='10' height='12' fill='%23fef08a'/><rect x='24' y='10' width='10' height='12' fill='%23fef08a'/><rect x='8' y='30' width='10' height='12' fill='%23fef08a'/><rect x='24' y='30' width='10' height='12' fill='%23fef08a'/></g><g transform='translate(210 218) rotate(22)'><rect width='44' height='22' rx='6' fill='%23ef4444'/><circle cx='11' cy='22' r='5' fill='%231e293b'/><circle cx='33' cy='22' r='5' fill='%231e293b'/></g><text x='320' y='44' text-anchor='middle' font-family='sans-serif' font-weight='900' font-size='28' fill='%230f172a' stroke='%23ffffff' stroke-width='5' paint-order='stroke'>VORTEX CITY 3D</text></svg>", icon: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 128 128'><defs><radialGradient id='g' cx='50%25' cy='50%25' r='55%25'><stop offset='0%25' stop-color='%23040612'/><stop offset='56%25' stop-color='%230b1026'/><stop offset='78%25' stop-color='%237c3aed'/><stop offset='94%25' stop-color='%2306b6d4'/><stop offset='100%25' stop-color='%230f172a'/></radialGradient></defs><rect width='128' height='128' rx='28' fill='%230f172a'/><circle cx='64' cy='64' r='48' fill='url(%23g)'/><circle cx='64' cy='64' r='34' fill='none' stroke='%2322d3ee' stroke-width='4' stroke-dasharray='18 8'/><circle cx='64' cy='64' r='24' fill='%23030712' stroke='%23f472b6' stroke-width='3'/><circle cx='26' cy='30' r='5' fill='%23facc15'/><circle cx='102' cy='96' r='4' fill='%2338bdf8'/><rect x='92' y='24' width='12' height='18' rx='2' fill='%23fb7185' transform='rotate(18 98 33)'/></svg>", image: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 640 360'><defs><linearGradient id='sky' x1='0' y1='0' x2='0' y2='1'><stop offset='0%25' stop-color='%2338bdf8'/><stop offset='60%25' stop-color='%237dd3fc'/><stop offset='100%25' stop-color='%23e0f2fe'/></linearGradient><radialGradient id='hole' cx='50%25' cy='50%25' r='50%25'><stop offset='0%25' stop-color='%23020617'/><stop offset='62%25' stop-color='%230f172a'/><stop offset='82%25' stop-color='%23a855f7'/><stop offset='100%25' stop-color='%2322d3ee'/></radialGradient></defs><rect width='640' height='360' fill='url(%23sky)'/><rect y='210' width='640' height='150' fill='%23475569'/><rect y='225' width='640' height='120' fill='%23334155'/><g fill='%23fbbf24' opacity='0.85'><rect x='24' y='282' width='56' height='8' rx='3'/><rect x='116' y='282' width='56' height='8' rx='3'/><rect x='468' y='282' width='56' height='8' rx='3'/><rect x='560' y='282' width='56' height='8' rx='3'/></g><rect x='44' y='96' width='64' height='126' rx='6' fill='%23f97316'/><rect x='122' y='64' width='74' height='158' rx='6' fill='%230ea5e9'/><rect x='446' y='52' width='78' height='170' rx='6' fill='%238b5cf6'/><rect x='538' y='104' width='64' height='118' rx='6' fill='%2310b981'/><ellipse cx='320' cy='274' rx='132' ry='54' fill='url(%23hole)'/><ellipse cx='320' cy='274' rx='106' ry='40' fill='none' stroke='%2322d3ee' stroke-width='5' stroke-dasharray='26 12'/><ellipse cx='320' cy='274' rx='76' ry='28' fill='%23020617' stroke='%23f472b6' stroke-width='3'/><g transform='translate(286 154) rotate(16)'><rect width='44' height='78' rx='4' fill='%23ec4899'/><rect x='8' y='10' width='10' height='12' fill='%23fef08a'/><rect x='24' y='10' width='10' height='12' fill='%23fef08a'/><rect x='8' y='30' width='10' height='12' fill='%23fef08a'/><rect x='24' y='30' width='10' height='12' fill='%23fef08a'/></g><g transform='translate(210 218) rotate(22)'><rect width='44' height='22' rx='6' fill='%23ef4444'/><circle cx='11' cy='22' r='5' fill='%231e293b'/><circle cx='33' cy='22' r='5' fill='%231e293b'/></g><text x='320' y='44' text-anchor='middle' font-family='sans-serif' font-weight='900' font-size='28' fill='%230f172a' stroke='%23ffffff' stroke-width='5' paint-order='stroke'>VORTEX CITY 3D</text></svg>" },
    { id: "wood-bolts", title: "Gỡ Đinh Ốc Gỗ - Wood Nuts & Bolts", category: "Giải đố", badge: "15+ Màn", url: "games/wood-bolts.html", logo: "images/hub/logo-wood-bolts.svg", banner: "images/hub/banner-wood-bolts.svg", icon: "images/hub/logo-wood-bolts.svg", image: "images/hub/banner-wood-bolts.svg" },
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

  function runDeepDebug(html, game) {
    const src = String(html || "");
    const ts = Date.now();
    const logs = [];
    const pushLog = (level, phase, message) => logs.push({ level, phase, message, ts });
    try {
      const openCount = (src.match(/<script\b/gi) || []).length;
      const closeCount = (src.match(/<\/script\s*>/gi) || []).length;
      const scriptTagBalanced = openCount === closeCount;
      let inlineScriptCount = 0;
      const syntaxErrors = [];
      const inlineBodies = [];
      const scriptRe = /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi;
      let m;
      while ((m = scriptRe.exec(src)) !== null) {
        const attrs = m[1] || "";
        if (/\bsrc\s*=/i.test(attrs) || /type\s*=\s*["']application\/ld\+json["']/i.test(attrs)) continue;
        inlineScriptCount++;
        const code = m[2] || "";
        inlineBodies.push(code);
        if (code.trim() && !/type\s*=\s*["']module["']/i.test(attrs)) {
          try { new Function(code); }
          catch (err) { syntaxErrors.push({ scriptIndex: inlineScriptCount, message: err?.message || "SyntaxError" }); }
        }
      }
      const stripped = src.replace(/<script\b[\s\S]*?<\/script\s*>/gi, "").replace(/<style\b[\s\S]*?<\/style\s*>/gi, "").replace(/<!--[\s\S]*?-->/g, "");
      const idCounts = Object.create(null);
      const idRe = /\bid\s*=\s*["']([^"']+)["']/gi;
      while ((m = idRe.exec(stripped)) !== null) {
        const id = m[1];
        idCounts[id] = (idCounts[id] || 0) + 1;
      }
      const duplicateIds = Object.keys(idCounts).filter((id) => idCounts[id] > 1);
      const missingSet = Object.create(null);
      const getByIdRe = /document\.getElementById\(\s*["']([^"']+)["']\s*\)\s*\./g;
      for (const body of inlineBodies) {
        while ((m = getByIdRe.exec(body)) !== null) {
          const id = m[1];
          if (!idCounts[id]) missingSet[id] = true;
        }
      }
      const missingElementIds = Object.keys(missingSet);
      const hasDoctype = /<!doctype\s+html/i.test(src);
      const hasTitle = /<title[^>]*>[\s\S]*?<\/title>/i.test(src);
      const hasDescription = /<meta[^>]+name=["']description["']/i.test(src);
      const hasFavicon = /<link[^>]+rel=["'][^"']*icon[^"']*["']/i.test(src);
      const hasTailwindCss = /tailwind\.css/i.test(src);
      const hasBackLink = /index\.html/i.test(src);
      const hasLegacyTailwindCdn = /cdn\.tailwindcss\.com/i.test(src);
      const missingMeta = [
        !hasDoctype && "DOCTYPE", !hasTitle && "<title>", !hasDescription && "meta description",
        !hasFavicon && "favicon", !hasTailwindCss && "tailwind.css", !hasBackLink && "liên kết index.html",
      ].filter(Boolean);
      const issueCount = syntaxErrors.length + (scriptTagBalanced ? 0 : 1) + duplicateIds.length + missingElementIds.length + (hasLegacyTailwindCdn ? 1 : 0) + missingMeta.length;

      if (!scriptTagBalanced) pushLog("error", "script", `Thẻ <script> không cân bằng (${openCount} mở / ${closeCount} đóng)`);
      if (syntaxErrors.length) syntaxErrors.forEach((e) => pushLog("error", "js", `Lỗi cú pháp script #${e.scriptIndex}: ${e.message}`));
      else pushLog("ok", "js", `Đã kiểm tra ${inlineScriptCount} inline script, không lỗi cú pháp`);
      if (duplicateIds.length) pushLog("warn", "dom", `Trùng DOM ID: ${duplicateIds.join(", ")}`);
      if (missingElementIds.length) pushLog("error", "dom", `getElementById thiếu phần tử: ${missingElementIds.join(", ")}`);
      if (hasLegacyTailwindCdn) pushLog("warn", "asset", "Đang dùng cdn.tailwindcss.com (nên dùng styles/tailwind.css)");
      if (missingMeta.length) pushLog("warn", "meta", `Thiếu: ${missingMeta.join(", ")}`);
      if (!issueCount) pushLog("ok", "deep", `${game?.id || "game"}: HTML/JS/DOM sạch`);

      return { scriptTagBalanced, inlineScriptCount, syntaxErrors, duplicateIds, missingElementIds, hasDoctype, hasTitle, hasDescription, hasFavicon, hasTailwindCss, hasBackLink, hasLegacyTailwindCdn, issueCount, logs };
    } catch (err) {
      pushLog("error", "deep", `Lỗi phân tích sâu: ${err?.message || "unknown"}`);
      return { scriptTagBalanced: false, inlineScriptCount: 0, syntaxErrors: [{ scriptIndex: 0, message: err?.message || "unknown" }], duplicateIds: [], missingElementIds: [], hasDoctype: false, hasTitle: false, hasDescription: false, hasFavicon: false, hasTailwindCss: false, hasBackLink: false, hasLegacyTailwindCdn: false, issueCount: 1, logs };
    }
  }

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
      engSev = (ratingCount > 0 && ratingAvg < 3.5) ? "warn" : (engPts >= 12 ? "ok" : "info");
      engDetail = `${plays} lượt chơi · ${online} online · ${ratingCount > 0 ? `${round(ratingAvg, 1)}★ (${ratingCount})` : "chưa có đánh giá"}`;
      if (ratingCount > 0 && ratingAvg < 3.5) issues.push(`Đánh giá thấp (${round(ratingAvg, 1)}★ / ${ratingCount} lượt)`);
    } else {
      issues.push("Thông tin: Chưa có dữ liệu thống kê Supabase (tính điểm trung tính)");
    }
    checks.push({ key: "engagement", label: "Tương tác & Đánh giá", passed: engPts >= 12, points: engPts, maxPoints: 20, detail: engDetail, severity: engSev });

    let penalty = 0;
    const dd = metrics.deepDebug;
    if (dd && typeof dd === "object") {
      const ddIssues = [];
      const synCount = Array.isArray(dd.syntaxErrors) ? dd.syntaxErrors.length : 0;
      if (synCount > 0) { penalty += synCount * 15; ddIssues.push(`Lỗi cú pháp JS (${synCount} script)`); }
      if (dd.scriptTagBalanced === false) { penalty += 8; ddIssues.push("Thẻ <script> không cân bằng"); }
      const dupIds = Array.isArray(dd.duplicateIds) ? dd.duplicateIds : [];
      if (dupIds.length > 0) { penalty += Math.min(15, dupIds.length * 5); ddIssues.push(`Trùng DOM ID (${dupIds.slice(0, 4).join(", ")}${dupIds.length > 4 ? "…" : ""})`); }
      const missIds = Array.isArray(dd.missingElementIds) ? dd.missingElementIds : [];
      if (missIds.length > 0) { penalty += Math.min(15, missIds.length * 5); ddIssues.push(`getElementById thiếu phần tử (${missIds.slice(0, 4).join(", ")}${missIds.length > 4 ? "…" : ""})`); }
      if (dd.hasLegacyTailwindCdn) { penalty += 5; ddIssues.push("Đang dùng cdn.tailwindcss.com cũ"); }
      const missTags = [
        dd.hasDoctype === false && "DOCTYPE", dd.hasTitle === false && "<title>", dd.hasDescription === false && "description",
        dd.hasFavicon === false && "favicon", dd.hasTailwindCss === false && "tailwind.css", dd.hasBackLink === false && "index.html",
      ].filter(Boolean);
      if (missTags.length > 0) { penalty += Math.min(10, missTags.length * 3); ddIssues.push(`Thiếu thẻ/liên kết (${missTags.join(", ")})`); }
      ddIssues.forEach((msg) => issues.push(msg));
      const ddOk = penalty === 0;
      checks.push({
        key: "deepDebug", label: "Debug ngầm (HTML/JS/DOM)", passed: ddOk, points: -penalty, maxPoints: 0,
        detail: ddOk ? `Sạch (${dd.inlineScriptCount || 0} inline script)` : `${ddIssues.length} vấn đề (-${penalty}đ)`,
        severity: synCount > 0 || dd.scriptTagBalanced === false || missIds.length > 0 ? "error" : (ddOk ? "ok" : "warn"),
      });
    }

    const score = Math.max(0, Math.min(100, Math.round(httpPts + latPts + sizePts + iconPts + csPts + vpPts + engPts - penalty)));
    const hasCriticalError = checks.some((c) => c.severity === "error");
    const hasWarning = issues.some((it) => !/^thông tin:/i.test(String(it || "").trim())) || checks.some((c) => c.severity === "warn");
    const status = (score < 50 || hasCriticalError) ? "critical" : (score < 80 || hasWarning) ? "warning" : "healthy";
    const label = status === "healthy" ? "Khỏe mạnh" : status === "warning" ? "Cần chú ý" : "Cảnh báo";
    return { score, status, label, issues, checks };
  }

  const classifyIssue = (text) => {
    const s = String(text || "").trim();
    if (/^thông tin:/i.test(s)) return "info";
    if (/^lỗi|không tải được|lỗi|rất chậm|rất lớn|http\s*[45]|thiếu|cú pháp|không cân bằng/i.test(s)) return "error";
    return "warn";
  };

  function summarize(results = []) {
    const list = Array.isArray(results) ? results : [];
    const total = list.length;
    let healthy = 0, warning = 0, critical = 0, scoreSum = 0, totalPlays = 0, totalOnline = 0;
    let ratingWeighted = 0, ratingTotalCount = 0;
    let gamesWithIssues = 0, totalIssues = 0, errorIssues = 0, infoIssues = 0;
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
      const itemIssues = Array.isArray(h.issues) ? h.issues : [];
      if (itemIssues.length > 0) gamesWithIssues++;
      totalIssues += itemIssues.length;
      for (const issue of itemIssues) {
        const sev = classifyIssue(issue);
        if (sev === "info") infoIssues++;
        else if (sev === "error") errorIssues++;
      }
    }
    return {
      total, healthy, warning, critical,
      avgScore: total ? Math.round(scoreSum / total) : 0,
      totalPlays, totalOnline,
      avgRating: ratingTotalCount ? round(ratingWeighted / ratingTotalCount, 2) : 0,
      gamesWithIssues, totalIssues, errorIssues,
      warnIssues: totalIssues - errorIssues - infoIssues,
      infoIssues,
    };
  }

  const resolveUrl = (u) => {
    if (!u || /^(https?:|data:|\/|\.\.\/)/.test(u)) return u;
    return typeof location !== "undefined" && /\/pages\//.test(location.pathname || "") ? `../${u}` : u;
  };

  async function probeAsset(url, fetchFn) {
    if (!url || !fetchFn) return null;
    const target = resolveUrl(url);
    try {
      const res = await fetchFn(target, { method: "HEAD", cache: "no-cache" });
      if (res && res.ok) return true;
      if (res && res.status !== 405 && res.status !== 501) return false;
    } catch (_) { /* fallback to GET */ }
    try {
      const res = await fetchFn(target, { method: "GET", cache: "no-cache" });
      return Boolean(res && res.ok);
    } catch (_) { return false; }
  }

  async function probeGame(game, fetchFn, onDebugLog) {
    const fn = typeof fetchFn === "function" ? fetchFn : (typeof fetch === "function" ? fetch : null);
    const debugLogs = [];
    const emit = (level, phase, message) => {
      const entry = { gameId: game?.id || "", gameTitle: game?.title || game?.id || "", level, phase, message, ts: Date.now() };
      debugLogs.push(entry);
      if (typeof onDebugLog === "function") onDebugLog(entry);
    };
    const base = { statusCode: 0, httpOk: false, latencyMs: null, sizeKB: null, iconOk: null, bannerOk: null, hasCloudSave: false, hasResponsiveViewport: false, error: null, deepDebug: null, debugLogs };
    if (!game?.url || !fn) {
      const msg = !game?.url ? "Thiếu URL game" : "Không có fetch";
      emit("error", "probe", msg);
      return { ...base, error: msg };
    }
    emit("info", "http", `Đang quét ${game.url}`);
    const start = nowMs();
    try {
      const res = await fn(resolveUrl(game.url), { method: "GET", cache: "no-cache" });
      const latencyMs = round(nowMs() - start, 0);
      const statusCode = Number(res?.status) || 0;
      const httpOk = Boolean(res?.ok || (statusCode >= 200 && statusCode < 400));
      let html = "", sizeKB = null;
      if (res && typeof res.text === "function") {
        html = await res.text();
        sizeKB = round(byteSize(html) / 1024, 1);
      }
      emit(httpOk ? "ok" : "error", "http", `HTTP ${statusCode || "ERR"} · ${Math.round(latencyMs)}ms · ${sizeKB ?? "?"}KB`);
      const assetUrl = game.logo || game.icon || game.banner || game.image || "";
      const iconOk = assetUrl ? await probeAsset(assetUrl, fn) : null;
      if (iconOk === false) emit("error", "asset", `Lỗi tải logo: ${assetUrl}`);
      const bannerUrl = game.banner || game.image || "";
      const bannerOk = bannerUrl ? (bannerUrl === assetUrl ? iconOk : await probeAsset(bannerUrl, fn)) : null;
      if (bannerOk === false && bannerUrl !== assetUrl) emit("warn", "asset", `Lỗi tải banner: ${bannerUrl}`);
      const deepDebug = httpOk && html ? runDeepDebug(html, game) : null;
      if (deepDebug) deepDebug.logs.forEach((l) => emit(l.level, l.phase, l.message));
      return {
        statusCode, httpOk, latencyMs, sizeKB, iconOk, bannerOk,
        hasCloudSave: /cloud-save\.js/i.test(html),
        hasResponsiveViewport: /<meta[^>]+name=["']viewport["']/i.test(html),
        error: httpOk ? null : `HTTP ${statusCode || "ERR"}`,
        deepDebug, debugLogs,
      };
    } catch (err) {
      const msg = err?.message || "Lỗi mạng";
      emit("error", "http", `Lỗi kết nối: ${msg}`);
      return { ...base, latencyMs: round(nowMs() - start, 0), error: msg };
    }
  }

  async function probeAll(games = GAMES, options = {}) {
    const list = Array.isArray(games) ? games : GAMES;
    const { statsMap = {}, onlineMap = {}, onProgress, onDebugLog, fetchFn, concurrency = 4 } = options || {};
    const results = new Array(list.length);
    const hasStatsMap = statsMap && typeof statsMap === "object" && Object.keys(statsMap).length > 0;
    let nextIdx = 0, done = 0;

    async function worker() {
      while (nextIdx < list.length) {
        const idx = nextIdx++;
        const game = list[idx];
        const probed = await probeGame(game, fetchFn, onDebugLog);
        const rawStat = statsMap?.[game.id];
        const statsAvailable = Boolean(rawStat) || hasStatsMap;
        const plays = rawStat ? Number(rawStat.playCount ?? rawStat.plays ?? 0) : (statsAvailable ? 0 : null);
        const ratingAvg = rawStat ? Number(rawStat.avgRating ?? rawStat.ratingAvg ?? 0) : (statsAvailable ? 0 : null);
        const ratingCount = rawStat ? Number(rawStat.ratingCount ?? 0) : (statsAvailable ? 0 : null);
        const online = onlineMap && Object.prototype.hasOwnProperty.call(onlineMap, game.id) ? Math.max(0, Number(onlineMap[game.id]) || 0) : (statsAvailable ? 0 : null);
        const metrics = { ...probed, plays, online, ratingAvg, ratingCount, statsAvailable };
        const health = computeHealth(metrics);
        if (typeof onDebugLog === "function" && Array.isArray(health.checks)) {
          for (const c of health.checks) {
            if (c.key === "deepDebug" || c.key === "http" || c.key === "icon") continue;
            if (c.severity === "warn" || c.severity === "error") {
              onDebugLog({ gameId: game.id, gameTitle: game.title || game.id, level: c.severity, phase: c.key, message: `${c.label}: ${c.detail}`, ts: Date.now() });
            }
          }
        }
        const record = { ...game, metrics, health };
        results[idx] = record;
        done++;
        if (typeof onProgress === "function") onProgress(done, list.length, record);
      }
    }

    const workers = Array.from({ length: Math.max(1, Math.min(concurrency, list.length)) }, () => worker());
    await Promise.all(workers);
    if (typeof onDebugLog === "function") {
      const ddIssues = results.reduce((sum, r) => sum + (r?.metrics?.deepDebug?.issueCount || 0), 0);
      const totalHealthIssues = results.reduce((sum, r) => sum + (Array.isArray(r?.health?.issues) ? r.health.issues.length : 0), 0);
      const hasAnyWarn = ddIssues > 0 || totalHealthIssues > 0;
      onDebugLog({ gameId: "hub", gameTitle: "Tổng kết", level: hasAnyWarn ? "warn" : "ok", phase: "summary", message: `Hoàn tất debug ngầm ${list.length} game · ${ddIssues} lỗi HTML/JS/DOM · ${totalHealthIssues} lưu ý sức khỏe`, ts: Date.now() });
    }
    return results;
  }

  return { GAMES, runDeepDebug, computeHealth, summarize, probeGame, probeAll };
});
