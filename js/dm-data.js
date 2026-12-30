/* Thợ Mỏ Địa Tầng 3D - Shared Game Data */
(function (root) {
  'use strict';

  const ORES = {
    coal:    { id: 'coal',    name: 'Than Đá',      color: 0x27272a, emissive: 0x111115, hp: 32,  tier: 1, val: 22,   value: 22,   wt: 1, weight: 1, xp: 8,   minFloor: 1, shape: 'chunk',      sound: 'dull_rock' },
    copper:  { id: 'copper',  name: 'Quặng Đồng',   color: 0xd97736, emissive: 0x7c2d12, hp: 42,  tier: 1, val: 38,   value: 38,   wt: 2, weight: 2, xp: 12,  minFloor: 1, shape: 'vein',       sound: 'copper_clang' },
    iron:    { id: 'iron',    name: 'Quặng Sắt',    color: 0xcbd5e1, emissive: 0x475569, hp: 55,  tier: 1, val: 58,   value: 58,   wt: 3, weight: 3, xp: 16,  minFloor: 1, shape: 'slab',       sound: 'iron_ring' },
    silver:  { id: 'silver',  name: 'Quặng Bạc',    color: 0xe2e8f0, emissive: 0x64748b, hp: 82,  tier: 2, val: 105,  value: 105,  wt: 3, weight: 3, xp: 24,  minFloor: 2, shape: 'cluster',    sound: 'silver_bell' },
    gold:    { id: 'gold',    name: 'Quặng Vàng',   color: 0xfacc15, emissive: 0xa16207, hp: 105, tier: 2, val: 175,  value: 175,  wt: 4, weight: 4, xp: 34,  minFloor: 2, shape: 'nugget',     sound: 'gold_chime' },
    quartz:  { id: 'quartz',  name: 'Thạch Anh',    color: 0xfbcfe8, emissive: 0x9d174d, hp: 128, tier: 2, val: 235,  value: 235,  wt: 2, weight: 2, xp: 42,  minFloor: 2, shape: 'prism',      sound: 'crystal_ping' },
    emerald: { id: 'emerald', name: 'Ngọc Lục Bảo', color: 0x10b981, emissive: 0x065f46, hp: 145, tier: 3, val: 310,  value: 310,  wt: 3, weight: 3, xp: 52,  minFloor: 3, shape: 'spire',      sound: 'crystal_ping' },
    diamond: { id: 'diamond', name: 'Kim Cương',    color: 0x38bdf8, emissive: 0x0284c7, hp: 185, tier: 3, val: 490,  value: 490,  wt: 2, weight: 2, xp: 78,  minFloor: 4, shape: 'octahedron', sound: 'diamond_ting' },
    uranium: { id: 'uranium', name: 'Uranium',      color: 0x84cc16, emissive: 0x4d7c0f, hp: 230, tier: 4, val: 780,  value: 780,  wt: 5, weight: 5, xp: 110, minFloor: 5, shape: 'rod',        sound: 'geiger_hum' },
    core:    { id: 'core',    name: 'Lõi Cổ Đại',   color: 0xff5722, emissive: 0xff3d00, hp: 360, tier: 4, val: 2500, value: 2500, wt: 6, weight: 6, xp: 220, minFloor: 6, shape: 'geode',      sound: 'magma_crack' },
    barrier: { id: 'barrier', name: 'Vách Đá Cứng', color: 0x64748b, emissive: 0x1e293b, hp: 90,  tier: 1, val: 0,    value: 0,    wt: 0, weight: 0, xp: 0,   minFloor: 1, shape: 'wall',       sound: 'heavy_thud' }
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
      id: 'boss_stone_warden', name: 'Hộ Vệ Đá Cổ', title: 'Chúa Tể Mỏ Than', icon: '🪨',
      hp: 420, atk: 20, speed: 2.8, xp: 220, gold: 300, color: 0x78716c, accent: 0xf59e0b, scale: 2.15,
      skills: [
        { name: 'Chấn Động Đá', type: 'slam_ring', cooldown: 5.5, damage: 28, range: 6.5 },
        { name: 'Mưa Đá Rơi',   type: 'barrage',   cooldown: 8.0, damage: 22, range: 11 }
      ]
    },
    {
      id: 'boss_copper_beetle', name: 'Bọ Hung Đồng Cổ', title: 'Kẻ Khoét Mỏ Đồng', icon: '🪲',
      hp: 560, atk: 24, speed: 3.3, xp: 280, gold: 400, color: 0xb45309, accent: 0x2dd4bf, scale: 2.2,
      skills: [
        { name: 'Húc Sừng Đồng', type: 'charge',    cooldown: 5.4, damage: 30, range: 10.5 },
        { name: 'Vòng Rung Giáp',type: 'slam_ring', cooldown: 6.5, damage: 26, range: 6.8 }
      ]
    },
    {
      id: 'boss_iron_juggernaut', name: 'Cự Giáp Sắt', title: 'Pháo Đài Thép Ngầm', icon: '⚙️',
      hp: 720, atk: 27, speed: 2.7, xp: 340, gold: 520, color: 0x64748b, accent: 0xfbbf24, scale: 2.35,
      skills: [
        { name: 'Búa Thép Giáng', type: 'slam_ring', cooldown: 5.2, damage: 34, range: 7.4 },
        { name: 'Mảnh Sắt Phun',  type: 'projectile_fan', cooldown: 6.4, damage: 26, range: 12.5 }
      ]
    },
    {
      id: 'boss_silver_wyrm', name: 'Xà Vương Bạc', title: 'Thần Xà Mạch Bạc', icon: '🐉',
      hp: 880, atk: 31, speed: 3.5, xp: 420, gold: 660, color: 0xcbd5e1, accent: 0x38bdf8, scale: 2.4,
      skills: [
        { name: 'Quạt Lưỡi Bạc', type: 'projectile_fan', cooldown: 5.4, damage: 32, range: 13.5 },
        { name: 'Lao Xoáy',      type: 'charge',         cooldown: 6.6, damage: 36, range: 12 }
      ]
    },
    {
      id: 'boss_gold_colossus', name: 'Tượng Thần Hoàng Kim', title: 'Chúa Kho Báu Vàng', icon: '🏆',
      hp: 1080, atk: 34, speed: 3.0, xp: 520, gold: 840, color: 0xd97706, accent: 0xfef08a, scale: 2.55,
      skills: [
        { name: 'Địa Chấn Vàng', type: 'slam_ring', cooldown: 4.9, damage: 40, range: 8.2 },
        { name: 'Mưa Kim Loại',  type: 'barrage',   cooldown: 6.8, damage: 34, range: 13 }
      ]
    },
    {
      id: 'boss_crystal_queen', name: 'Nữ Hoàng Thạch Anh', title: 'Kẻ Thống Trị Đá Quý', icon: '👑',
      hp: 1260, atk: 38, speed: 3.4, xp: 640, gold: 1020, color: 0x06b6d4, accent: 0xe879f9, scale: 2.5,
      skills: [
        { name: 'Vòng Gai Pha Lê', type: 'slam_ring',      cooldown: 4.8, damage: 42, range: 8.0 },
        { name: 'Tia Tán Xạ',      type: 'projectile_fan', cooldown: 5.8, damage: 36, range: 13.5 }
      ]
    },
    {
      id: 'boss_diamond_sentinel', name: 'Vệ Thần Kim Cương', title: 'Khiên Pha Lê Vĩnh Cửu', icon: '💎',
      hp: 1480, atk: 42, speed: 3.3, xp: 760, gold: 1240, color: 0x0ea5e9, accent: 0xe0f2fe, scale: 2.65,
      skills: [
        { name: 'Lăng Kính Hủy Diệt', type: 'projectile_fan', cooldown: 5.0, damage: 44, range: 14.5 },
        { name: 'Sóng Khúc Xạ',       type: 'slam_ring',      cooldown: 5.4, damage: 46, range: 8.8 },
        { name: 'Lao Xuyên Giáp',     type: 'charge',         cooldown: 7.0, damage: 44, range: 12.5 }
      ]
    },
    {
      id: 'boss_void_golem', name: 'Cự Nhân Hắc Thạch', title: 'Người Gác Vực Sâu', icon: '🌑',
      hp: 1360, atk: 40, speed: 3.1, xp: 680, gold: 1100, color: 0x3b0764, accent: 0xa855f7, scale: 2.6,
      skills: [
        { name: 'Sóng Hư Không', type: 'slam_ring', cooldown: 4.8, damage: 46, range: 8.5 },
        { name: 'Lao Xung Kích', type: 'charge',    cooldown: 6.8, damage: 42, range: 12 },
        { name: 'Cầu Bóng Tối',  type: 'barrage',   cooldown: 7.5, damage: 34, range: 14 }
      ]
    },
    {
      id: 'boss_magma_sovereign', name: 'Chúa Tể Dung Nham', title: 'Trái Tim Lõi Địa Cầu', icon: '🌋',
      hp: 1850, atk: 48, speed: 3.5, xp: 960, gold: 1600, color: 0x991b1b, accent: 0xf97316, scale: 2.85,
      skills: [
        { name: 'Vòng Lửa Hủy Diệt', type: 'slam_ring',      cooldown: 4.4, damage: 56, range: 9.2 },
        { name: 'Cột Nham Thạch',    type: 'barrage',        cooldown: 6.0, damage: 46, range: 15 },
        { name: 'Quạt Lửa Rồng',     type: 'projectile_fan', cooldown: 5.4, damage: 42, range: 14 }
      ]
    }
  ];

  const MINES = [
    {
      id: 'coal_mine', name: 'Mỏ Than Đá', floors: 2, sellMultiplier: 1.0, diff: 'Dễ', unlockGold: 0, recommendedLv: 1,
      specialtyOres: ['coal', 'copper'],
      desc: 'Mỏ than cổ điển gần mặt đất, dễ làm quen với Than Đá & Đồng. Tầng 2 gặp Hộ Vệ Đá Cổ.',
      palette: { bg: 0x110e0d, fog: 0x110e0d, ground: 0x3b2f26, rock: 0x52453b, accent: 0xf59e0b, light: 0xffd8b0 },
      oreWeights: { coal: 55, copper: 30, iron: 15 },
      monsterPool: ['cave_bat', 'stone_spider'],
      bossId: 'boss_stone_warden', rewardGold: 180, rewardXp: 130
    },
    {
      id: 'copper_mine', name: 'Mỏ Đồng', floors: 3, sellMultiplier: 1.25, diff: 'Dễ+', unlockGold: 180, recommendedLv: 2,
      specialtyOres: ['copper', 'iron'],
      desc: 'Vỉa quặng đồng xanh ngọc đan xen mạch sắt. Giá thu mua quặng tăng 1.25×. Boss: Bọ Hung Đồng Cổ.',
      palette: { bg: 0x140f0b, fog: 0x140f0b, ground: 0x433022, rock: 0x5f422d, accent: 0xd97736, light: 0xfdba74 },
      oreWeights: { coal: 20, copper: 50, iron: 24, silver: 6 },
      monsterPool: ['cave_bat', 'stone_spider', 'toxic_slime'],
      bossId: 'boss_copper_beetle', rewardGold: 290, rewardXp: 210
    },
    {
      id: 'iron_mine', name: 'Mỏ Sắt', floors: 3, sellMultiplier: 1.5, diff: 'Vừa', unlockGold: 360, recommendedLv: 3,
      specialtyOres: ['iron', 'silver'],
      desc: 'Hầm thép xám dày đặc với quặng Sắt & Bạc giá trị cao (1.5×). Boss: Cự Giáp Sắt.',
      palette: { bg: 0x0d1117, fog: 0x0d1117, ground: 0x2d3540, rock: 0x475569, accent: 0x94a3b8, light: 0xcbd5e1 },
      oreWeights: { copper: 16, iron: 50, silver: 26, gold: 8 },
      monsterPool: ['stone_spider', 'toxic_slime', 'ore_golem'],
      bossId: 'boss_iron_juggernaut', rewardGold: 420, rewardXp: 290
    },
    {
      id: 'silver_mine', name: 'Mỏ Bạc', floors: 4, sellMultiplier: 1.85, diff: 'Vừa+', unlockGold: 620, recommendedLv: 4,
      specialtyOres: ['silver', 'quartz'],
      desc: 'Động bạc sáng lấp lánh 4 tầng, giá thu mua 1.85×. Cẩn thận Tinh Linh Pha Lê và Xà Vương Bạc.',
      palette: { bg: 0x0b121c, fog: 0x0b121c, ground: 0x2c3747, rock: 0x46556b, accent: 0xe2e8f0, light: 0xe0f2fe },
      oreWeights: { iron: 18, silver: 46, gold: 22, quartz: 14 },
      monsterPool: ['stone_spider', 'toxic_slime', 'crystal_wisp'],
      bossId: 'boss_silver_wyrm', rewardGold: 610, rewardXp: 390
    },
    {
      id: 'gold_mine', name: 'Mỏ Vàng', floors: 4, sellMultiplier: 2.3, diff: 'Khó', unlockGold: 980, recommendedLv: 6,
      specialtyOres: ['gold', 'silver'],
      desc: 'Mỏ vàng hoàng kim 4 tầng, giá quặng 2.3×. Tầng cuối là sào huyệt Tượng Thần Hoàng Kim.',
      palette: { bg: 0x161108, fog: 0x161108, ground: 0x3b2f16, rock: 0x57441f, accent: 0xfacc15, light: 0xfef08a },
      oreWeights: { silver: 22, gold: 50, quartz: 16, emerald: 12 },
      monsterPool: ['toxic_slime', 'crystal_wisp', 'ore_golem'],
      bossId: 'boss_gold_colossus', rewardGold: 860, rewardXp: 520
    },
    {
      id: 'quartz_gem_mine', name: 'Mỏ Thạch Anh & Đá Quý', floors: 5, sellMultiplier: 2.85, diff: 'Khó+', unlockGold: 1450, recommendedLv: 7,
      specialtyOres: ['quartz', 'emerald'],
      desc: 'Hang pha lê & ngọc lục bảo rực rỡ 5 tầng, giá thu mua 2.85×. Boss: Nữ Hoàng Thạch Anh.',
      palette: { bg: 0x0c0a18, fog: 0x0c0a18, ground: 0x262040, rock: 0x3b3161, accent: 0x10b981, light: 0x67e8f9 },
      oreWeights: { gold: 18, quartz: 34, emerald: 34, diamond: 14 },
      monsterPool: ['crystal_wisp', 'ore_golem', 'toxic_slime'],
      bossId: 'boss_crystal_queen', rewardGold: 1180, rewardXp: 680
    },
    {
      id: 'diamond_mine', name: 'Mỏ Kim Cương', floors: 5, sellMultiplier: 3.6, diff: 'Rất khó', unlockGold: 2150, recommendedLv: 9,
      specialtyOres: ['diamond', 'emerald'],
      desc: 'Hầm kim cương áp suất cao 5 tầng, giá thu mua 3.6×. Boss: Vệ Thần Kim Cương.',
      palette: { bg: 0x06121c, fog: 0x06121c, ground: 0x152b3d, rock: 0x23445e, accent: 0x38bdf8, light: 0xbae6fd },
      oreWeights: { quartz: 14, emerald: 28, diamond: 46, uranium: 12 },
      monsterPool: ['crystal_wisp', 'ore_golem', 'magma_worm'],
      bossId: 'boss_diamond_sentinel', rewardGold: 1620, rewardXp: 880
    },
    {
      id: 'uranium_mine', name: 'Mỏ Uranium & Lõi Địa Cầu', floors: 6, sellMultiplier: 4.6, diff: 'Cực khó', unlockGold: 3100, recommendedLv: 11,
      specialtyOres: ['uranium', 'core'],
      desc: 'Trái tim núi lửa 6 tầng chứa Uranium & Lõi Cổ Đại. Giá thu mua kỷ lục 4.6×. Boss: Chúa Tể Dung Nham!',
      palette: { bg: 0x140705, fog: 0x140705, ground: 0x2b1512, rock: 0x422019, accent: 0xf97316, light: 0xff7847 },
      oreWeights: { emerald: 12, diamond: 26, uranium: 42, core: 20 },
      monsterPool: ['ore_golem', 'magma_worm', 'crystal_wisp'],
      bossId: 'boss_magma_sovereign', rewardGold: 2300, rewardXp: 1200
    }
  ];

  const WEAPONS = [
    { id: 'rusty_pick',      name: 'Cuốc Sắt Cũ',        icon: '⛏️', tier: 1, price: 0,    minePower: 28,  atkPower: 20,  range: 3.1, swingSpeed: 1.0,  color: 0x94a3b8, desc: 'Trang bị khởi đầu, đào cơ bản và tự vệ trước quái nhỏ.', starter: true,
      fx: { swingType: 'pick_arc',    trailColor: 0xe2e8f0, sparkColor: 0xfbbf24, sparkCount: 7,  shake: 0.12, hitstop: 0.025, soundPitch: 1.0 } },
    { id: 'iron_cleaver',    name: 'Cuốc Chiến Thép',    icon: '🪓', tier: 1, price: 140,  minePower: 42,  atkPower: 34,  range: 3.4, swingSpeed: 1.08, color: 0xe2e8f0, desc: 'Lưỡi thép rèn sắc, đào nhanh hơn và chém quái mạnh hơn.',
      fx: { swingType: 'cleave_wide', trailColor: 0xcbd5e1, sparkColor: 0xfef08a, sparkCount: 9,  shake: 0.16, hitstop: 0.03,  soundPitch: 0.94 } },
    { id: 'bronze_drill',    name: 'Mũi Khoan Đồng',     icon: '🔩', tier: 2, price: 320,  minePower: 62,  atkPower: 48,  range: 3.6, swingSpeed: 1.15, color: 0xf59e0b, desc: 'Xoay phá quặng bạc/vàng hiệu quả và xuyên giáp tốt.',
      fx: { swingType: 'drill_spin',  trailColor: 0xf59e0b, sparkColor: 0xfdba74, sparkCount: 12, shake: 0.2,  hitstop: 0.02,  soundPitch: 1.12 } },
    { id: 'cobalt_pike',     name: 'Thương Khoan Cobalt',icon: '🔱', tier: 2, price: 580,  minePower: 84,  atkPower: 72,  range: 4.1, swingSpeed: 1.2,  color: 0x38bdf8, desc: 'Tầm đánh xa, kết hợp tốt với quái bay và quặng cứng.',
      fx: { swingType: 'pike_thrust', trailColor: 0x38bdf8, sparkColor: 0x7dd3fc, sparkCount: 11, shake: 0.18, hitstop: 0.032, soundPitch: 1.18 } },
    { id: 'quartz_blade',    name: 'Đao Tinh Thể',       icon: '🗡️', tier: 3, price: 960,  minePower: 112, atkPower: 102, range: 4.2, swingSpeed: 1.32, color: 0x22d3ee, desc: 'Nhanh và sắc bén, chẻ đôi ngọc lục bảo lẫn giáp Golem.',
      fx: { swingType: 'blade_flash', trailColor: 0x22d3ee, sparkColor: 0xe879f9, sparkCount: 14, shake: 0.2,  hitstop: 0.028, soundPitch: 1.28 } },
    { id: 'obsidian_hammer', name: 'Búa Hắc Diện',       icon: '🔨', tier: 3, price: 1480, minePower: 150, atkPower: 138, range: 4.5, swingSpeed: 1.12, color: 0xa855f7, desc: 'Sức đập khổng lồ, dọn kim cương & đánh bật boss hiệu quả.',
      fx: { swingType: 'hammer_slam', trailColor: 0xa855f7, sparkColor: 0xd8b4fe, sparkCount: 18, shake: 0.34, hitstop: 0.05,  soundPitch: 0.78 } },
    { id: 'magma_reaper',    name: 'Lưỡi Hái Dung Nham', icon: '⚔️', tier: 4, price: 2300, minePower: 210, atkPower: 195, range: 4.9, swingSpeed: 1.28, color: 0xf97316, desc: 'Vũ khí tối thượng rèn từ lõi núi lửa, nghiền nát mọi thứ.',
      fx: { swingType: 'reaper_sweep',trailColor: 0xf97316, sparkColor: 0xfef08a, sparkCount: 20, shake: 0.32, hitstop: 0.042, soundPitch: 0.88 } }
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
    getMineSellPrice(mineId, oreType) {
      const ore = ORES[oreType];
      if (!ore || !ore.value) return 0;
      const mine = MINES.find(m => m.id === mineId) || MINES[0];
      const isSpecialty = Array.isArray(mine.specialtyOres) && mine.specialtyOres.includes(oreType);
      return Math.round(ore.value * (mine.sellMultiplier || 1.0) * (isSpecialty ? 1.15 : 1.0));
    },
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
