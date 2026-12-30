(function () {
  const STORAGE_KEY = "gamehub_layout_v1";
  const CATALOG = [
    { id: "promo", title: "Đề xuất cho bạn", desc: "Thẻ trò chơi nổi bật dạng cuộn ngang", selector: "#promoSection", core: true, orderable: true },
    { id: "charts", title: "Bảng xếp hạng trò chơi", desc: "Danh sách xếp hạng theo lượt chơi & đánh giá", selector: "#chartsSection", core: true, orderable: true },
    { id: "shelf", title: "Chơi nhanh không cần tải", desc: "Kệ biểu tượng truy cập nhanh các game", selector: "#shelfSection", core: true, orderable: true },
    { id: "recentRatings", title: "Đánh giá nổi bật (4–5★)", desc: "20 đánh giá tích cực mới nhất từ người chơi", selector: "#recentTopRatingsSection", core: false, orderable: true },
    { id: "footer", title: "Chân trang thông tin", desc: "Dải giới thiệu nhanh & thông tin GameHub", selector: "#hubFooter", core: false, orderable: true },
    { id: "categoryTabs", title: "Thanh tab danh mục", desc: "Thanh lọc thể loại ngay dưới tiêu đề (chỉ bật/tắt)", selector: "#storeTabsBar", core: false, orderable: false },
  ];
  const BY_ID = Object.fromEntries(CATALOG.map((item) => [item.id, item]));
  const CORE_IDS = CATALOG.filter((item) => item.core).map((item) => item.id);
  const ORDERABLE_IDS = CATALOG.filter((item) => item.orderable).map((item) => item.id);
  const DEFAULT_CONFIG = { version: 1, order: [...ORDERABLE_IDS], hidden: [] };

  function isCore(id) { return CORE_IDS.includes(id); }

  function sanitize(raw) {
    const src = raw && typeof raw === "object" ? raw : {};
    const seen = new Set();
    const order = [];
    for (const id of Array.isArray(src.order) ? src.order : []) {
      if (typeof id === "string" && BY_ID[id]?.orderable && !seen.has(id)) { seen.add(id); order.push(id); }
    }
    for (const id of ORDERABLE_IDS) { if (!seen.has(id)) order.push(id); }
    const hiddenSet = new Set();
    for (const id of Array.isArray(src.hidden) ? src.hidden : []) {
      if (typeof id === "string" && BY_ID[id] && !isCore(id)) hiddenSet.add(id);
    }
    return { version: 1, order, hidden: [...hiddenSet] };
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? sanitize(JSON.parse(raw)) : sanitize(DEFAULT_CONFIG);
    } catch { return sanitize(DEFAULT_CONFIG); }
  }

  function save(config) {
    const clean = sanitize(config);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(clean)); } catch {}
    return clean;
  }

  function reset() {
    try { localStorage.removeItem(STORAGE_KEY); } catch {}
    return sanitize(DEFAULT_CONFIG);
  }

  function isHidden(id) {
    if (isCore(id)) return false;
    return load().hidden.includes(id);
  }

  function applyHubLayout() {
    const cfg = load();
    const hiddenSet = new Set(cfg.hidden);
    const storeView = document.getElementById("hubStoreView");
    if (storeView) {
      for (const id of cfg.order) {
        const el = document.querySelector(BY_ID[id].selector);
        if (el && el.parentElement === storeView) storeView.appendChild(el);
      }
    }
    for (const item of CATALOG) {
      if (item.core) continue;
      const el = document.querySelector(item.selector);
      if (el) el.classList.toggle("hidden", hiddenSet.has(item.id));
    }
    return cfg;
  }

  window.LayoutConfig = { STORAGE_KEY, CATALOG, CORE_IDS, ORDERABLE_IDS, load, save, reset, isHidden, isCore, applyHubLayout };
})();
