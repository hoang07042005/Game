(function (global) {
  'use strict';
  const VC = (global.VortexCity = global.VortexCity || {});
  const STORAGE_KEY = 'vortex_city_3d_v1';

  const MODES = {
    classic: { id: 'classic', name: 'Cổ Điển', desc: '2 phút nuốt càng nhiều càng tốt, tự hồi sinh khi bị nuốt', duration: 120, respawn: true, shrinkingZone: false, goalClear: false },
    royale: { id: 'royale', name: 'Sinh Tồn', desc: 'Vòng bo thu hẹp, loại bỏ đối thủ để trở thành người cuối cùng', duration: 0, respawn: false, shrinkingZone: true, goalClear: false },
    solo: { id: 'solo', name: 'Dọn Sạch', desc: '2 phút dọn sạch 100% thành phố một mình', duration: 120, respawn: true, shrinkingZone: false, goalClear: true }
  };

  const MAPS = {
    city: { id: 'city', name: 'Thành Phố', icon: '🏙️', desc: 'Đô thị rực rỡ nắng vàng', price: 0, unlockType: 'free', unlockText: 'Miễn phí', layoutType: 'grid', sky: 0x76bce0, fog: 0xc2e2f4, fogNear: 155, fogFar: 360, ground: 0xb5bbc4, road: 0x3b4250, sidewalk: 0xd6cfc2, grass: 0x4b8a3b, sunColor: 0xfff0d4, sunIntensity: 0.96, hemiSky: 0xaad6f5, hemiGround: 0x485244, accent: 0x22c55e },
    park: { id: 'park', name: 'Công Viên', icon: '🌳', desc: 'Vườn cây xanh mát & quảng trường', price: 150, unlockType: 'coins', unlockText: '150 Xu', layoutType: 'grid', sky: 0x84c9e8, fog: 0xc8e8f7, fogNear: 155, fogFar: 355, ground: 0x4e8c3e, road: 0x5c544b, sidewalk: 0xd8d0c0, grass: 0x458036, sunColor: 0xfff4d8, sunIntensity: 0.94, hemiSky: 0xb4e0f7, hemiGround: 0x3e5438, accent: 0x10b981 },
    industrial: { id: 'industrial', name: 'Khu CN', icon: '🏭', desc: 'Nhà máy & bến cảng hoàng hôn', price: 250, unlockType: 'coins', unlockText: '250 Xu', layoutType: 'grid', sky: 0xd98f64, fog: 0xe8b594, fogNear: 140, fogFar: 340, ground: 0x7a808a, road: 0x363b45, sidewalk: 0xa8adb8, grass: 0x596b44, sunColor: 0xffb880, sunIntensity: 1.02, hemiSky: 0xffcca6, hemiGround: 0x453f3a, accent: 0xf97316 },
    beach: { id: 'beach', name: 'Bãi Biển', icon: '🏖️', desc: 'Cát vàng, hàng dừa & biển xanh ngọc', price: 350, unlockType: 'coins', unlockText: '350 Xu', layoutType: 'coastal', sky: 0x60c5f1, fog: 0xb8e8fb, fogNear: 155, fogFar: 365, ground: 0xe4cc96, road: 0x9c7b56, sidewalk: 0xd9be8a, grass: 0x5ca353, water: 0x2ba8d9, sunColor: 0xfff6dc, sunIntensity: 0.98, hemiSky: 0x9ee2ff, hemiGround: 0x8a7954, accent: 0x06b6d4 },
    farm: { id: 'farm', name: 'Nông Trại', icon: '🚜', desc: 'Đồng cỏ xanh, ruộng lúa & cối xay gió', price: 450, unlockType: 'coins', unlockText: '450 Xu', layoutType: 'organic', sky: 0x86c8e8, fog: 0xcbe8f6, fogNear: 155, fogFar: 360, ground: 0x689e47, road: 0x8c6848, sidewalk: 0xc7ad89, grass: 0x5c913e, sunColor: 0xfff1cf, sunIntensity: 0.96, hemiSky: 0xbce4f7, hemiGround: 0x595e3a, accent: 0x84cc16 },
    snow: { id: 'snow', name: 'Thị Trấn Tuyết', icon: '❄️', desc: 'Làng tuyết trắng & sân băng trung tâm', price: 600, unlockType: 'coins', unlockText: '600 Xu', layoutType: 'snow_grid', sky: 0x9ec8e6, fog: 0xd8eaf7, fogNear: 150, fogFar: 350, ground: 0xdce6f0, road: 0x697687, sidewalk: 0xc7d4e3, grass: 0xcfe0ee, ice: 0x8ed2f0, sunColor: 0xf4f9ff, sunIntensity: 0.92, hemiSky: 0xd0e8fa, hemiGround: 0x738599, accent: 0x38bdf8 }
  };
  const MAP_IDS = Object.keys(MAPS);

  const LEVELS = [
    { level: 1, minScore: 0, label: 'Hố Nhỏ', radiusBonus: 0 },
    { level: 2, minScore: 25, label: 'Hố Phố', radiusBonus: 0.6 },
    { level: 3, minScore: 70, label: 'Xoáy Lớn', radiusBonus: 1.3 },
    { level: 4, minScore: 150, label: 'Hố Đô Thị', radiusBonus: 2.2 },
    { level: 5, minScore: 300, label: 'Cơn Lốc', radiusBonus: 3.4 },
    { level: 6, minScore: 550, label: 'Siêu Xoáy', radiusBonus: 4.9 },
    { level: 7, minScore: 950, label: 'Hố Đen', radiusBonus: 6.8 },
    { level: 8, minScore: 1600, label: 'Chúa Tể', radiusBonus: 9.2 }
  ];

  const SKINS = [
    { id: 'ruby-red', name: 'Ruby Red', category: 'neon', price: 0, unlockType: 'free', unlockReq: 0, unlockText: 'Miễn phí', coreColor: '#120308', rimColor: '#ff2e55', glowColor: '#ff5c7c', accentColor: '#ff9eb1', style: 'neon' },
    { id: 'cyan-pulse', name: 'Cyan Pulse', category: 'neon', price: 150, unlockType: 'coins', unlockReq: 150, unlockText: '150 Xu', coreColor: '#02131c', rimColor: '#00e5ff', glowColor: '#4df3ff', accentColor: '#b3fcff', style: 'pulse' },
    { id: 'emerald-pulse', name: 'Xanh Ngọc', category: 'neon', price: 180, unlockType: 'coins', unlockReq: 180, unlockText: '180 Xu', coreColor: '#021a10', rimColor: '#10b981', glowColor: '#34d399', accentColor: '#a7f3d0', style: 'neon' },
    { id: 'void-purple', name: 'Void Purple', category: 'neon', price: 250, unlockType: 'coins', unlockReq: 250, unlockText: '250 Xu', coreColor: '#0c031a', rimColor: '#a855f7', glowColor: '#c084fc', accentColor: '#e9d5ff', style: 'vortex' },
    { id: 'solar-gold', name: 'Solar Gold', category: 'neon', price: 300, unlockType: 'coins', unlockReq: 300, unlockText: '300 Xu', coreColor: '#1a1002', rimColor: '#facc15', glowColor: '#fde047', accentColor: '#fef08a', style: 'solar' },
    { id: 'cat-neko', name: 'Mèo Cam Neko', category: 'animal', price: 100, unlockType: 'coins', unlockReq: 100, unlockText: '100 Xu', coreColor: '#1a0a02', rimColor: '#f97316', glowColor: '#fb923c', accentColor: '#fda4af', style: 'cat' },
    { id: 'shiba-dog', name: 'Chó Shiba', category: 'animal', price: 200, unlockType: 'coins', unlockReq: 200, unlockText: '200 Xu', coreColor: '#1a1004', rimColor: '#d97706', glowColor: '#fde68a', accentColor: '#fef3c7', style: 'shiba' },
    { id: 'frog-king', name: 'Ếch Xanh', category: 'animal', price: 250, unlockType: 'coins', unlockReq: 250, unlockText: '250 Xu', coreColor: '#051a08', rimColor: '#22c55e', glowColor: '#86efac', accentColor: '#fb7185', style: 'frog' },
    { id: 'panda-cute', name: 'Gấu Trúc Panda', category: 'animal', price: 350, unlockType: 'coins', unlockReq: 350, unlockText: '350 Xu', coreColor: '#09090b', rimColor: '#f8fafc', glowColor: '#cbd5e1', accentColor: '#18181b', style: 'panda' },
    { id: 'bunny-pink', name: 'Thỏ Hồng', category: 'animal', price: 400, unlockType: 'coins', unlockReq: 400, unlockText: '400 Xu', coreColor: '#1a0512', rimColor: '#f472b6', glowColor: '#fbcfe8', accentColor: '#ffffff', style: 'bunny' },
    { id: 'shark-jaws', name: 'Cá Mập Trắng', category: 'animal', price: 500, unlockType: 'coins', unlockReq: 500, unlockText: '500 Xu', coreColor: '#04121f', rimColor: '#3b82f6', glowColor: '#93c5fd', accentColor: '#f8fafc', style: 'shark' },
    { id: 'lion-mane', name: 'Sư Tử Vàng', category: 'animal', price: 650, unlockType: 'coins', unlockReq: 650, unlockText: '650 Xu', coreColor: '#1c0f02', rimColor: '#f59e0b', glowColor: '#fcd34d', accentColor: '#b45309', style: 'lion' },
    { id: 'dragon-fire', name: 'Rồng Lửa', category: 'animal', price: 900, unlockType: 'coins', unlockReq: 900, unlockText: '900 Xu', coreColor: '#190303', rimColor: '#dc2626', glowColor: '#f97316', accentColor: '#facc15', style: 'dragon' },
    { id: 'accretion-blackhole', name: 'Accretion Blackhole', category: 'scifi', price: 500, unlockType: 'coins', unlockReq: 500, unlockText: '500 Xu', coreColor: '#000000', rimColor: '#ff7b00', glowColor: '#ffb703', accentColor: '#ffffff', style: 'blackhole' },
    { id: 'cyber-matrix', name: 'Ma Trận Cyber', category: 'scifi', price: 600, unlockType: 'coins', unlockReq: 600, unlockText: '600 Xu', coreColor: '#021406', rimColor: '#22c55e', glowColor: '#4ade80', accentColor: '#bbf7d0', style: 'portal' },
    { id: 'quantum-portal', name: 'Quantum Portal', category: 'scifi', price: 750, unlockType: 'coins', unlockReq: 750, unlockText: '750 Xu', coreColor: '#021614', rimColor: '#14f195', glowColor: '#00d2ff', accentColor: '#9945ff', style: 'portal' },
    { id: 'nebula-galaxy', name: 'Nebula Galaxy', category: 'scifi', price: 1000, unlockType: 'coins', unlockReq: 1000, unlockText: '1000 Xu', coreColor: '#09031f', rimColor: '#ec4899', glowColor: '#6366f1', accentColor: '#38bdf8', style: 'galaxy' },
    { id: 'magma-rift', name: 'Magma Rift', category: 'elemental', price: 1500, unlockType: 'coins', unlockReq: 1500, unlockText: '1500 Xu', coreColor: '#1a0500', rimColor: '#ff4500', glowColor: '#ff8c00', accentColor: '#ffe066', style: 'magma' },
    { id: 'frost-core', name: 'Frost Core', category: 'elemental', price: 0, unlockType: 'wins', unlockReq: 3, unlockText: 'Thắng 3 trận', coreColor: '#031524', rimColor: '#38bdf8', glowColor: '#bae6fd', accentColor: '#ffffff', style: 'frost' },
    { id: 'storm-bolt', name: 'Storm Bolt', category: 'elemental', price: 1500, unlockType: 'coins', unlockReq: 1500, unlockText: '1500 Xu', coreColor: '#080b1f', rimColor: '#60a5fa', glowColor: '#facc15', accentColor: '#e0f2fe', style: 'storm' },
    { id: 'pizza-cheese', name: 'Pizza Phô Mai', category: 'fun', price: 450, unlockType: 'coins', unlockReq: 450, unlockText: '450 Xu', coreColor: '#1f0e03', rimColor: '#eab308', glowColor: '#fde047', accentColor: '#ef4444', style: 'pizza' },
    { id: 'monster-jaws', name: 'Monster Jaws', category: 'fun', price: 0, unlockType: 'cars', unlockReq: 100, unlockText: 'Nuốt 100 xe', coreColor: '#1c040b', rimColor: '#ef4444', glowColor: '#f43f5e', accentColor: '#fffbeb', style: 'jaws' },
    { id: 'glazed-donut', name: 'Glazed Donut', category: 'fun', price: 600, unlockType: 'coins', unlockReq: 600, unlockText: '600 Xu', coreColor: '#26140c', rimColor: '#f472b6', glowColor: '#fbcfe8', accentColor: '#fde047', style: 'donut' },
    { id: 'royal-gold', name: 'Royal Gold', category: 'fun', price: 0, unlockType: 'royale_win', unlockReq: 1, unlockText: 'Thắng 1 trận Sinh Tồn', coreColor: '#1c1203', rimColor: '#f59e0b', glowColor: '#fef08a', accentColor: '#ef4444', style: 'royal' }
  ];

  const BOT_NAMES = [
    'Xoáy Thần', 'Hố Đen 99', 'Nuốt Chửng', 'Bão Tố', 'Vua Phố', 'Lốc Xoáy', 'Siêu Hút', 'Cơn Lốc',
    'ApexVoid', 'NovaSwirl', 'TurboHole', 'MegaChomp', 'PixelVortex', 'CyberSink', 'GigaPit', 'OrbitX'
  ];

  const DEFAULT_SAVE = {
    coins: 0, bestScore: 0, wins: 0, totalEaten: 0, carsEaten: 0, royaleWins: 0,
    unlockedSkins: ['ruby-red'], selectedSkin: 'ruby-red',
    unlockedMaps: ['city'], selectedMap: 'city',
    playerName: 'Player', sound: true, vibrate: true
  };

  function getSkinById(id) { return SKINS.find((s) => s.id === id) || SKINS[0]; }
  function getMapById(id) { return MAPS[id] || MAPS.city; }

  function getLevelForScore(score) {
    let cur = LEVELS[0];
    for (let i = 1; i < LEVELS.length; i++) {
      if (score >= LEVELS[i].minScore) cur = LEVELS[i];
      else break;
    }
    return cur;
  }

  function meetsAchievement(skin, data) {
    if (skin.unlockType === 'wins') return (data.wins || 0) >= skin.unlockReq;
    if (skin.unlockType === 'cars') return (data.carsEaten || 0) >= skin.unlockReq;
    if (skin.unlockType === 'royale_win') return (data.royaleWins || 0) >= skin.unlockReq;
    return skin.unlockType === 'free';
  }

  const Storage = {
    key: STORAGE_KEY,
    load() {
      try {
        const raw = global.localStorage && global.localStorage.getItem(STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : {};
        const data = Object.assign({}, DEFAULT_SAVE, parsed);
        if (!Array.isArray(data.unlockedSkins) || !data.unlockedSkins.length) data.unlockedSkins = ['ruby-red'];
        if (!data.unlockedSkins.includes('ruby-red')) data.unlockedSkins.unshift('ruby-red');
        if (!data.unlockedSkins.includes(data.selectedSkin)) data.selectedSkin = 'ruby-red';
        if (!Array.isArray(data.unlockedMaps) || !data.unlockedMaps.length) data.unlockedMaps = ['city'];
        if (!data.unlockedMaps.includes('city')) data.unlockedMaps.unshift('city');
        const allMaps = MAP_IDS.every((id) => data.unlockedMaps.includes(id));
        if (data.selectedMap === 'random' && !allMaps) data.selectedMap = 'city';
        else if (data.selectedMap !== 'random' && !data.unlockedMaps.includes(data.selectedMap)) data.selectedMap = 'city';
        return data;
      } catch (_) {
        return Object.assign({}, DEFAULT_SAVE, { unlockedSkins: ['ruby-red'], unlockedMaps: ['city'] });
      }
    },
    save(data) {
      try { if (global.localStorage) global.localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch (_) {}
      return data;
    },
    unlockSkin(id) {
      const skin = SKINS.find((s) => s.id === id);
      const data = this.load();
      if (!skin) return { ok: false, reason: 'not_found', data };
      if (data.unlockedSkins.includes(id)) return { ok: true, reason: 'already_unlocked', data };
      if (skin.unlockType === 'coins') {
        if (data.coins < skin.price) return { ok: false, reason: 'insufficient_coins', data };
        data.coins -= skin.price;
      } else if (!meetsAchievement(skin, data)) {
        return { ok: false, reason: 'locked_achievement', data };
      }
      data.unlockedSkins.push(id);
      this.save(data);
      return { ok: true, reason: 'unlocked', data };
    },
    selectSkin(id) {
      const data = this.load();
      if (data.unlockedSkins.includes(id)) {
        data.selectedSkin = id;
        this.save(data);
      }
      return data;
    },
    isMapUnlocked(id) {
      return this.load().unlockedMaps.includes(id);
    },
    isAllMapsUnlocked(data) {
      const d = data || this.load();
      return MAP_IDS.every((id) => Array.isArray(d.unlockedMaps) && d.unlockedMaps.includes(id));
    },
    unlockMap(id) {
      const map = MAPS[id];
      const data = this.load();
      if (!map) return { ok: false, reason: 'not_found', data, allUnlocked: this.isAllMapsUnlocked(data) };
      if (data.unlockedMaps.includes(id)) return { ok: true, reason: 'already_unlocked', data, allUnlocked: this.isAllMapsUnlocked(data) };
      if (map.unlockType === 'coins') {
        if (data.coins < map.price) return { ok: false, reason: 'insufficient_coins', data, allUnlocked: false };
        data.coins -= map.price;
      }
      data.unlockedMaps.push(id);
      const allUnlocked = this.isAllMapsUnlocked(data);
      if (allUnlocked) data.selectedMap = 'random';
      this.save(data);
      return { ok: true, reason: 'unlocked', data, allUnlocked };
    },
    selectMap(id) {
      const data = this.load();
      if (id === 'random' && this.isAllMapsUnlocked(data)) {
        data.selectedMap = 'random';
        this.save(data);
      } else if (data.unlockedMaps.includes(id)) {
        data.selectedMap = id;
        this.save(data);
      }
      return data;
    },
    pickRandomMapId(excludeId) {
      const pool = excludeId && MAP_IDS.length > 1 ? MAP_IDS.filter((id) => id !== excludeId) : MAP_IDS;
      return pool[Math.floor(Math.random() * pool.length)];
    },
    recordMatch(stats) {
      const s = stats || {};
      const data = this.load();
      const score = Math.max(0, Math.floor(s.score || 0));
      const coinsEarned = Math.max(0, Math.floor(s.coinsEarned || 0));
      const eatenCount = Math.max(0, Math.floor(s.eatenCount || 0));
      const carsEaten = Math.max(0, Math.floor(s.carsEaten || 0));
      const isWin = Boolean(s.isWin || s.rank === 1);
      data.coins += coinsEarned;
      if (score > data.bestScore) data.bestScore = score;
      if (isWin) data.wins += 1;
      if (isWin && s.mode === 'royale') data.royaleWins += 1;
      data.totalEaten += eatenCount;
      data.carsEaten += carsEaten;
      const newlyUnlocked = [];
      for (let i = 0; i < SKINS.length; i++) {
        const sk = SKINS[i];
        if (sk.unlockType !== 'coins' && !data.unlockedSkins.includes(sk.id) && meetsAchievement(sk, data)) {
          data.unlockedSkins.push(sk.id);
          newlyUnlocked.push(sk.id);
        }
      }
      this.save(data);
      data.newlyUnlocked = newlyUnlocked;
      return data;
    }
  };

  VC.Config = {
    WORLD_SIZE: 640, WORLD_HALF: 320, GRID_CELL_SIZE: 24,
    MODES, MAPS, MAP_IDS, LEVELS, SKINS, BOT_NAMES, Storage,
    getSkinById, getMapById, getLevelForScore
  };
  VC.Storage = Storage;
})(typeof window !== 'undefined' ? window : globalThis);
