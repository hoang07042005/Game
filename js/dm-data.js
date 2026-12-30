/* Thợ Mỏ Địa Tầng 3D - Shared Game Data */
(function (root) {
  'use strict';

  const ORES = {
    coal:    { id: 'coal',    name: 'Than Đá',      color: 0x27272a, emissive: 0x111115, hp: 32,  tier: 1, val: 22,   value: 22,   wt: 1, weight: 1, xp: 8,   minFloor: 1 },
    copper:  { id: 'copper',  name: 'Quặng Đồng',   color: 0xd97736, emissive: 0x7c2d12, hp: 42,  tier: 1, val: 38,   value: 38,   wt: 2, weight: 2, xp: 12,  minFloor: 1 },
    iron:    { id: 'iron',    name: 'Quặng Sắt',    color: 0xcbd5e1, emissive: 0x475569, hp: 55,  tier: 1, val: 58,   value: 58,   wt: 3, weight: 3, xp: 16,  minFloor: 1 },
    silver:  { id: 'silver',  name: 'Quặng Bạc',    color: 0xe2e8f0, emissive: 0x64748b, hp: 82,  tier: 2, val: 105,  value: 105,  wt: 3, weight: 3, xp: 24,  minFloor: 2 },
    gold:    { id: 'gold',    name: 'Quặng Vàng',   color: 0xfacc15, emissive: 0xa16207, hp: 105, tier: 2, val: 175,  value: 175,  wt: 4, weight: 4, xp: 34,  minFloor: 2 },
    emerald: { id: 'emerald', name: 'Ngọc Lục Bảo', color: 0x10b981, emissive: 0x065f46, hp: 145, tier: 3, val: 310,  value: 310,  wt: 3, weight: 3, xp: 52,  minFloor: 3 },
    diamond: { id: 'diamond', name: 'Kim Cương',    color: 0x38bdf8, emissive: 0x0284c7, hp: 185, tier: 3, val: 490,  value: 490,  wt: 2, weight: 2, xp: 78,  minFloor: 4 },
    uranium: { id: 'uranium', name: 'Uranium',      color: 0x84cc16, emissive: 0x4d7c0f, hp: 230, tier: 4, val: 780,  value: 780,  wt: 5, weight: 5, xp: 110, minFloor: 5 },
    core:    { id: 'core',    name: 'Lõi Cổ Đại',   color: 0xff5722, emissive: 0xff3d00, hp: 360, tier: 4, val: 2500, value: 2500, wt: 6, weight: 6, xp: 220, minFloor: 6 },
    barrier: { id: 'barrier', name: 'Vách Đá Cứng', color: 0x64748b, emissive: 0x1e293b, hp: 90,  tier: 1, val: 0,    value: 0,    wt: 0, weight: 0, xp: 0,   minFloor: 1 }
  };

  const CHARACTERS = [
    {
      id: 'kael', name: 'Kael', title: 'Thợ Mỏ Tiên Phong', icon: '⛏️',
      color: 0xf59e0b, accent: 0x38bdf8, unlockByDefault: true,
      hp: 120, speed: 7.4, minePower: 1.0, atkPower: 1.0, o2Bonus: 0,
      desc: 'Cân bằng giữa khai thác và chiến đấu, phù hợp mọi hầm mỏ.',
      skills: [
        { id: 'kael_sweep', name: 'Quét Mũi Khoan', key: '1', icon: '🌀', cooldown: 5, o2Cost: 4,
          desc: 'Xoay vũ khí quét vòng quanh, phá quặng & đẩy lùi quái.', type: 'aoe_cleave', power: 1.6, range: 4.8, duration: 0.45 },
        { id: 'kael_surge', name: 'Xung Lực Khai Khoáng', key: '2', icon: '⚡', cooldown: 9, o2Cost: 6,
          desc: 'Tăng tốc đào, sát thương và tốc chạy trong 5 giây.', type: 'buff_surge', power: 1.55, range: 0, duration: 5.0 },
        { id: 'kael_o2', name: 'Bơm Oxi Cứu Nguy', key: '3', icon: '🫧', cooldown: 14, o2Cost: 0,
          desc: 'Hồi ngay 28% Oxi, 24 HP và hất văng quái áp sát.', type: 'heal_o2_nova', power: 24, range: 4.2, duration: 0.6 }
      ]
    },
    {
      id: 'nova', name: 'Nova', title: 'Kỹ Sư Địa Chấn', icon: '🔮',
      color: 0x06b6d4, accent: 0xf472b6, unlockByDefault: false,
      hp: 110, speed: 7.6, minePower: 1.2, atkPower: 0.95, o2Bonus: 15,
      desc: 'Chuyên gia sóng địa chấn, phá nhiều mạch quặng cùng lúc và khống chế diện rộng.',
      skills: [
        { id: 'nova_pulse', name: 'Sóng Địa Chấn', key: '1', icon: '〰️', cooldown: 6, o2Cost: 5,
          desc: 'Phóng sóng xung kích 360° nứt vỡ quặng và làm choáng quái.', type: 'seismic_aoe', power: 1.8, range: 6.5, duration: 1.8 },
        { id: 'nova_beam', name: 'Tia Cộng Hưởng', key: '2', icon: '💠', cooldown: 8, o2Cost: 6,
          desc: 'Bắn chùm năng lượng xuyên thẳng qua quặng & mục tiêu phía trước.', type: 'line_beam', power: 2.3, range: 10.5, duration: 0.5 },
        { id: 'nova_dome', name: 'Mái Vòm Ổn Định', key: '3', icon: '🛡️', cooldown: 15, o2Cost: 4,
          desc: 'Tạo khiên hấp thụ sát thương, giảm rút Oxi & gây sát thương xung quanh.', type: 'shield_pulse', power: 1.2, range: 5.5, duration: 4.5 }
      ]
    },
    {
      id: 'ryn', name: 'Ryn', title: 'Sát Thủ Tinh Thể', icon: '💎',
      color: 0xa855f7, accent: 0x22d3ee, unlockByDefault: false,
      hp: 100, speed: 8.6, minePower: 1.05, atkPower: 1.3, o2Bonus: 10,
      desc: 'Tốc độ cao, lướt xuyên đội hình quái và chém chí mạng tinh thể.',
      skills: [
        { id: 'ryn_dash', name: 'Lướt Ảnh Pha Lê', key: '1', icon: '💨', cooldown: 4.5, o2Cost: 4,
          desc: 'Lướt nhanh về trước, chém xuyên quái và đập nứt quặng trên đường đi.', type: 'dash_slash', power: 1.9, range: 7.2, duration: 0.3 },
        { id: 'ryn_shards', name: 'Mưa Tinh Thể', key: '2', icon: '✨', cooldown: 7.5, o2Cost: 6,
          desc: 'Phóng loạt mảnh tinh thể sắc bén xung quanh, chí mạng cao.', type: 'crystal_barrage', power: 2.2, range: 8.0, duration: 0.7 },
        { id: 'ryn_focus', name: 'Nhịp Tim Thợ Săn', key: '3', icon: '👁️', cooldown: 13, o2Cost: 3,
          desc: 'Tăng mạnh chí mạng, tốc đánh và tốc độ đào quặng trong 5 giây.', type: 'buff_crit', power: 2.0, range: 0, duration: 5.0 }
      ]
    },
    {
      id: 'borm', name: 'Borm', title: 'Vệ Binh Dung Nham', icon: '🛡️',
      color: 0xef4444, accent: 0xfb923c, unlockByDefault: false,
      hp: 165, speed: 6.9, minePower: 1.15, atkPower: 1.15, o2Bonus: 20,
      desc: 'Chống chịu vượt trội, đòn đập dung nham mạnh và lá chắn lửa kiên cố.',
      skills: [
        { id: 'borm_slam', name: 'Nện Đất Dung Nham', key: '1', icon: '🔥', cooldown: 6.5, o2Cost: 5,
          desc: 'Đập mạnh xuống sàn gây nổ nhiệt, phá đá/quặng & thiêu đốt quái.', type: 'magma_slam', power: 2.35, range: 5.6, duration: 0.8 },
        { id: 'borm_shield', name: 'Giáp Hắc Diện', key: '2', icon: '🪨', cooldown: 12, o2Cost: 4,
          desc: 'Bật giáp giảm 60% sát thương & phản đòn bằng tia lửa trong 5 giây.', type: 'shield_thorns', power: 1.4, range: 4.5, duration: 5.0 },
        { id: 'borm_roar', name: 'Tiếng Gầm Lõi Đất', key: '3', icon: '🌋', cooldown: 15, o2Cost: 5,
          desc: 'Hồi HP, phục hồi Oxi nhẹ và làm choáng mọi quái gần bạn.', type: 'war_cry', power: 36, range: 7.0, duration: 2.0 }
      ]
    }
  ];

  const MONSTERS = [
    { id: 'cave_bat',     name: 'Dơi Hầm',         icon: '🦇', hp: 38,  atk: 9,  speed: 4.9, xp: 20,  gold: 18,  color: 0x6b21a8, scale: 0.85, behavior: 'flier',   aggroRange: 13, atkRange: 1.9, cooldown: 1.25, floorMin: 1 },
    { id: 'stone_spider', name: 'Nhện Đá',         icon: '🕷️', hp: 58,  atk: 12, speed: 4.1, xp: 30,  gold: 28,  color: 0x78716c, scale: 1.0,  behavior: 'crawler', aggroRange: 12, atkRange: 2.0, cooldown: 1.35, floorMin: 1 },
    { id: 'toxic_slime',  name: 'Slime Độc',       icon: '🟢', hp: 72,  atk: 14, speed: 2.9, xp: 38,  gold: 36,  color: 0x22c55e, scale: 1.05, behavior: 'hopper',  aggroRange: 11, atkRange: 2.2, cooldown: 1.5,  floorMin: 2 },
    { id: 'crystal_wisp', name: 'Tinh Linh Pha Lê',icon: '🔷', hp: 88,  atk: 18, speed: 4.5, xp: 52,  gold: 54,  color: 0x38bdf8, scale: 0.95, behavior: 'ranged',  aggroRange: 15, atkRange: 6.5, cooldown: 1.85, floorMin: 2 },
    { id: 'ore_golem',    name: 'Golem Quặng',     icon: '🗿', hp: 145, atk: 24, speed: 2.6, xp: 75,  gold: 80,  color: 0x94a3b8, scale: 1.35, behavior: 'brute',   aggroRange: 11, atkRange: 2.6, cooldown: 1.8,  floorMin: 3 },
    { id: 'magma_worm',   name: 'Sâu Dung Nham',   icon: '🐛', hp: 185, atk: 29, speed: 3.7, xp: 98,  gold: 110, color: 0xf97316, scale: 1.3,  behavior: 'charger', aggroRange: 14, atkRange: 2.7, cooldown: 1.55, floorMin: 4 }
  ];

  const BOSSES = [
    {
      id: 'boss_stone_warden', name: 'Hộ Vệ Đá Cổ', title: 'Chúa Tể Hầm Than', icon: '🪨',
      hp: 460, atk: 22, speed: 2.8, xp: 240, gold: 320, color: 0x78716c, accent: 0xf59e0b, scale: 2.2,
      skills: [
        { name: 'Chấn Động Đá', type: 'slam_ring', cooldown: 5.5, damage: 30, range: 6.5 },
        { name: 'Mưa Đá Rơi',   type: 'barrage',   cooldown: 8.0, damage: 24, range: 11 }
      ]
    },
    {
      id: 'boss_crystal_queen', name: 'Nữ Hoàng Thạch Anh', title: 'Kẻ Thống Trị Pha Lê', icon: '👑',
      hp: 760, atk: 28, speed: 3.4, xp: 390, gold: 560, color: 0x06b6d4, accent: 0xe879f9, scale: 2.35,
      skills: [
        { name: 'Vòng Gai Pha Lê', type: 'slam_ring', cooldown: 5.0, damage: 36, range: 7.5 },
        { name: 'Tia Tán Xạ',      type: 'projectile_fan', cooldown: 6.2, damage: 28, range: 13 }
      ]
    },
    {
      id: 'boss_void_golem', name: 'Cự Nhân Hắc Thạch', title: 'Người Gác Vực Sâu', icon: '🌑',
      hp: 1180, atk: 36, speed: 3.1, xp: 580, gold: 880, color: 0x3b0764, accent: 0xa855f7, scale: 2.6,
      skills: [
        { name: 'Sóng Hư Không',   type: 'slam_ring', cooldown: 4.8, damage: 46, range: 8.5 },
        { name: 'Lao Xung Kích',   type: 'charge',    cooldown: 6.8, damage: 42, range: 12 },
        { name: 'Cầu Bóng Tối',    type: 'barrage',   cooldown: 7.5, damage: 34, range: 14 }
      ]
    },
    {
      id: 'boss_magma_sovereign', name: 'Chúa Tể Dung Nham', title: 'Trái Tim Núi Lửa', icon: '🌋',
      hp: 1720, atk: 45, speed: 3.5, xp: 900, gold: 1450, color: 0x991b1b, accent: 0xf97316, scale: 2.85,
      skills: [
        { name: 'Vòng Lửa Hủy Diệt', type: 'slam_ring',      cooldown: 4.4, damage: 56, range: 9.2 },
        { name: 'Cột Nham Thạch',    type: 'barrage',        cooldown: 6.0, damage: 44, range: 15 },
        { name: 'Quạt Lửa Rồng',     type: 'projectile_fan', cooldown: 5.5, damage: 40, range: 14 }
      ]
    }
  ];

  const MINES = [
    {
      id: 'coal_hollow', name: 'Hầm Than Cổ', floors: 3, diff: 'Dễ', unlockGold: 0, recommendedLv: 1,
      desc: 'Đường hầm cổ đầy Than, Đồng, Sắt và lũ Dơi Hầm. Tầng 3 là sào huyệt Hộ Vệ Đá Cổ.',
      palette: { bg: 0x110e0d, fog: 0x110e0d, ground: 0x3b2f26, rock: 0x52453b, accent: 0xf59e0b, light: 0xffd8b0 },
      oreWeights: { coal: 42, copper: 32, iron: 26 },
      monsterPool: ['cave_bat', 'stone_spider'],
      bossId: 'boss_stone_warden', rewardGold: 220, rewardXp: 160
    },
    {
      id: 'quartz_cavern', name: 'Động Thạch Anh', floors: 4, diff: 'Vừa', unlockGold: 280, recommendedLv: 3,
      desc: 'Hang pha lê rực rỡ với Bạc, Vàng và Slime Độc. Đối mặt Nữ Hoàng Thạch Anh ở tầng 4.',
      palette: { bg: 0x0b1017, fog: 0x0b1017, ground: 0x263242, rock: 0x3f4e63, accent: 0x38bdf8, light: 0x7dd3fc },
      oreWeights: { iron: 24, silver: 38, gold: 30, emerald: 8 },
      monsterPool: ['stone_spider', 'toxic_slime', 'crystal_wisp'],
      bossId: 'boss_crystal_queen', rewardGold: 480, rewardXp: 320
    },
    {
      id: 'obsidian_abyss', name: 'Vực Hắc Thạch', floors: 5, diff: 'Khó', unlockGold: 720, recommendedLv: 6,
      desc: 'Vực sâu áp suất lớn giàu Ngọc Lục Bảo, Kim Cương. Cự Nhân Hắc Thạch trấn giữ tầng 5.',
      palette: { bg: 0x090812, fog: 0x090812, ground: 0x1e1b2e, rock: 0x312c47, accent: 0xa855f7, light: 0xc084fc },
      oreWeights: { gold: 22, emerald: 34, diamond: 32, uranium: 12 },
      monsterPool: ['toxic_slime', 'crystal_wisp', 'ore_golem'],
      bossId: 'boss_void_golem', rewardGold: 860, rewardXp: 540
    },
    {
      id: 'magma_core', name: 'Lõi Dung Nham', floors: 6, diff: 'Cực khó', unlockGold: 1450, recommendedLv: 9,
      desc: 'Trái tim núi lửa 6 tầng rực cháy chứa Uranium & Lõi Cổ Đại. Hạ Chúa Tể Dung Nham ở tầng cuối!',
      palette: { bg: 0x140705, fog: 0x140705, ground: 0x2b1512, rock: 0x422019, accent: 0xf97316, light: 0xff7847 },
      oreWeights: { emerald: 18, diamond: 32, uranium: 34, core: 16 },
      monsterPool: ['ore_golem', 'magma_worm', 'crystal_wisp'],
      bossId: 'boss_magma_sovereign', rewardGold: 1500, rewardXp: 880
    }
  ];

  const WEAPONS = [
    { id: 'rusty_pick',      name: 'Cuốc Sắt Cũ',        icon: '⛏️', tier: 1, price: 0,    minePower: 28,  atkPower: 20,  range: 3.1, swingSpeed: 1.0,  color: 0x94a3b8, desc: 'Trang bị khởi đầu, đào cơ bản và tự vệ trước quái nhỏ.', starter: true },
    { id: 'iron_cleaver',    name: 'Cuốc Chiến Thép',    icon: '🪓', tier: 1, price: 140,  minePower: 42,  atkPower: 34,  range: 3.4, swingSpeed: 1.08, color: 0xe2e8f0, desc: 'Lưỡi thép rèn sắc, đào nhanh hơn và chém quái mạnh hơn.' },
    { id: 'bronze_drill',    name: 'Mũi Khoan Đồng',     icon: '🔩', tier: 2, price: 320,  minePower: 62,  atkPower: 48,  range: 3.6, swingSpeed: 1.15, color: 0xf59e0b, desc: 'Xoay phá quặng bạc/vàng hiệu quả và xuyên giáp tốt.' },
    { id: 'cobalt_pike',     name: 'Thương Khoan Cobalt',icon: '🔱', tier: 2, price: 580,  minePower: 84,  atkPower: 72,  range: 4.1, swingSpeed: 1.2,  color: 0x38bdf8, desc: 'Tầm đánh xa, kết hợp tốt với quái bay và quặng cứng.' },
    { id: 'quartz_blade',    name: 'Đao Tinh Thể',       icon: '🗡️', tier: 3, price: 960,  minePower: 112, atkPower: 102, range: 4.2, swingSpeed: 1.32, color: 0x22d3ee, desc: 'Nhanh và sắc bén, chẻ đôi ngọc lục bảo lẫn giáp Golem.' },
    { id: 'obsidian_hammer', name: 'Búa Hắc Diện',       icon: '🔨', tier: 3, price: 1480, minePower: 150, atkPower: 138, range: 4.5, swingSpeed: 1.12, color: 0xa855f7, desc: 'Sức đập khổng lồ, dọn kim cương & đánh bật boss hiệu quả.' },
    { id: 'magma_reaper',    name: 'Lưỡi Hái Dung Nham', icon: '⚔️', tier: 4, price: 2300, minePower: 210, atkPower: 195, range: 4.9, swingSpeed: 1.28, color: 0xf97316, desc: 'Vũ khí tối thượng rèn từ lõi núi lửa, nghiền nát mọi thứ.' }
  ];

  const UPGRADES = [
    { id: 'oxygen', name: 'Bình Oxi Áp Suất', icon: '🫧', base: 90,  max: 6, priceMult: 1.55,
      desc: lv => `Oxi tối đa: ${100 + (lv - 1) * 35} • Kháng áp suất +${(lv - 1) * 8}%` },
    { id: 'cargo',  name: 'Ba Lô Quặng',      icon: '🎒', base: 85,  max: 6, priceMult: 1.5,
      desc: lv => `Sức chứa: ${26 + (lv - 1) * 14} kg • Giảm chậm khi mang nặng` },
    { id: 'lamp',   name: 'Đèn Pin & Radar',  icon: '🔦', base: 90,  max: 5, priceMult: 1.55,
      desc: lv => `Tầm chiếu sáng: ${13 + (lv - 1) * 3.5}m • Hiện mạch quặng rõ hơn` },
    { id: 'exo',    name: 'Giáp & Giày Exo',  icon: '🥾', base: 100, max: 5, priceMult: 1.6,
      desc: lv => `HP tối đa +${(lv - 1) * 28} • Tốc chạy +${(lv - 1) * 8}%` }
  ];

  const LEVELING = {
    maxLevel: 25,
    xpForLevel(lv) { return Math.round(90 + (Math.max(1, lv) - 1) * 75 + Math.pow(Math.max(1, lv) - 1, 1.55) * 18); },
    o2DrainMultiplier(lv) {
      const clamped = Math.max(1, Math.min(this.maxLevel, lv || 1));
      return Math.max(0.35, +(Math.pow(0.945, clamped - 1)).toFixed(3));
    },
    bonusHp(lv) { return Math.max(0, (lv - 1) * 12); },
    bonusAtk(lv) { return Math.max(0, (lv - 1) * 4); },
    bonusMine(lv) { return Math.max(0, (lv - 1) * 4); }
  };

  const HELPERS = {
    getCharacterById: id => CHARACTERS.find(c => c.id === id) || CHARACTERS[0],
    getMineById: id => MINES.find(m => m.id === id) || MINES[0],
    getMonsterById: id => MONSTERS.find(m => m.id === id) || MONSTERS[0],
    getBossById: id => BOSSES.find(b => b.id === id) || BOSSES[0],
    getWeaponById: id => WEAPONS.find(w => w.id === id) || WEAPONS[0],
    getUpgradePrice: (def, lv) => Math.round(def.base * Math.pow(def.priceMult || 1.55, Math.max(0, lv - 1))),
    getOreList: () => Object.values(ORES).filter(o => o.id !== 'barrier'),
    o2ReductionPct: lv => Math.round((1 - LEVELING.o2DrainMultiplier(lv)) * 100),
    pickRandomLockedCharacter(unlockedIds) {
      const set = new Set(unlockedIds || []);
      const locked = CHARACTERS.filter(c => !set.has(c.id));
      if (!locked.length) return null;
      return locked[Math.floor(Math.random() * locked.length)];
    }
  };

  root.DM_DATA = { CHARACTERS, MINES, WEAPONS, ORES, MONSTERS, BOSSES, LEVELING, UPGRADES, HELPERS };
})(window);
