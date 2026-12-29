(function (global) {
  'use strict';

  var INK = '#090d16';

  var UNIT_DEFS = {
    vanguard: {
      id: 'vanguard', name: 'Hiệp Sĩ Vệ Binh', cost: 1, origins: ['hoang-gia'], classes: ['ho-ve'],
      hp: 700, atk: 48, armor: 38, range: 1, aspd: 0.74, mana: 80,
      skillName: 'Thuẫn Kích Hoàng Gia', skillType: 'shield_slam',
      skillDesc: 'Đập khiên tạo lá chắn 200 và gây sát thương cận chiến xung quanh.',
      color: '#2563eb', accentColor: '#f0c45c', role: 'melee', scale: 1.0
    },
    archer: {
      id: 'archer', name: 'Cung Thủ Rừng', cost: 1, origins: ['rung-xanh'], classes: ['xa-thu'],
      hp: 470, atk: 58, armor: 18, range: 4, aspd: 0.9, mana: 70,
      skillName: 'Mưa Tên Rừng Sâu', skillType: 'volley',
      skillDesc: 'Bắn loạt 3 mũi tên xuyên giáp vào các mục tiêu phía trước.',
      color: '#10b981', accentColor: '#fbbf24', role: 'ranged', scale: 0.96
    },
    imp: {
      id: 'imp', name: 'Tiểu Quỷ Lửa', cost: 1, origins: ['hoa-nguc'], classes: ['phap-su'],
      hp: 450, atk: 52, armor: 16, range: 3, aspd: 0.8, mana: 65,
      skillName: 'Cầu Lửa Tinh Nghịch', skillType: 'fireball',
      skillDesc: 'Phóng cầu lửa phát nổ gây sát thương phép diện hẹp.',
      color: '#ef4444', accentColor: '#fb923c', role: 'mage', scale: 0.88
    },
    assassin: {
      id: 'assassin', name: 'Sát Thủ Đêm', cost: 2, origins: ['bong-dem'], classes: ['xa-thu'],
      hp: 560, atk: 76, armor: 22, range: 1, aspd: 1.1, mana: 60,
      skillName: 'Ảnh Trảm', skillType: 'shadow_strike',
      skillDesc: 'Lướt tới mục tiêu yếu máu nhất, chém chí mạng bằng song đao.',
      color: '#7c3aed', accentColor: '#38bdf8', role: 'melee', scale: 0.98
    },
    treant: {
      id: 'treant', name: 'Cổ Thụ Vệ', cost: 2, origins: ['rung-xanh'], classes: ['ho-ve'],
      hp: 950, atk: 54, armor: 46, range: 1, aspd: 0.64, mana: 85,
      skillName: 'Rễ Cây Sinh Mệnh', skillType: 'root_heal',
      skillDesc: 'Nở sóng linh lực hồi máu cho bản thân và đồng minh lân cận.',
      color: '#16a34a', accentColor: '#86efac', role: 'melee', scale: 1.14
    },
    pyromancer: {
      id: 'pyromancer', name: 'Hỏa Pháp Sư', cost: 2, origins: ['hoa-nguc'], classes: ['phap-su'],
      hp: 540, atk: 70, armor: 20, range: 4, aspd: 0.78, mana: 75,
      skillName: 'Cột Lửa Địa Ngục', skillType: 'meteor',
      skillDesc: 'Triệu hồi thiên thạch lửa nổ tung gây sát thương phép diện rộng.',
      color: '#dc2626', accentColor: '#fde047', role: 'mage', scale: 1.0
    },
    paladin: {
      id: 'paladin', name: 'Thánh Kỵ Sĩ', cost: 3, origins: ['hoang-gia'], classes: ['ho-ve'],
      hp: 1080, atk: 74, armor: 55, range: 1, aspd: 0.72, mana: 80,
      skillName: 'Thánh Chùy Phán Quyết', skillType: 'divine_aegis',
      skillDesc: 'Ban khiên thánh cho toàn đội và giáng sóng ánh sáng quanh bản thân.',
      color: '#f59e0b', accentColor: '#fef3c7', role: 'melee', scale: 1.08
    },
    shadow_mage: {
      id: 'shadow_mage', name: 'Hắc Pháp Sư', cost: 3, origins: ['bong-dem'], classes: ['phap-su'],
      hp: 640, atk: 90, armor: 24, range: 4, aspd: 0.82, mana: 75,
      skillName: 'Hố Đen Hư Vô', skillType: 'void_nova',
      skillDesc: 'Phóng nổ hư vô lan rộng gây sát thương phép cực lớn.',
      color: '#6d28d9', accentColor: '#e879f9', role: 'mage', scale: 1.03
    },
    fire_ranger: {
      id: 'fire_ranger', name: 'Xạ Thủ Rồng', cost: 3, origins: ['hoa-nguc'], classes: ['xa-thu'],
      hp: 650, atk: 96, armor: 26, range: 4, aspd: 0.98, mana: 70,
      skillName: 'Nỏ Rồng Rực Cháy', skillType: 'dragon_shot',
      skillDesc: 'Bắn tên rồng rực cháy gây sát thương bùng nổ và xuyên giáp.',
      color: '#ea580c', accentColor: '#fef08a', role: 'ranged', scale: 1.02
    },
    sylvan_queen: {
      id: 'sylvan_queen', name: 'Nữ Hoàng Tinh Linh', cost: 4, origins: ['rung-xanh'], classes: ['phap-su'],
      hp: 840, atk: 108, armor: 30, range: 4, aspd: 0.88, mana: 80,
      skillName: 'Liên Hoa Thần Lâm', skillType: 'lotus_bloom',
      skillDesc: 'Hoa sen thần nở rộ: hồi máu toàn đội và gây sát thương phép diện rộng.',
      color: '#059669', accentColor: '#fde68a', role: 'mage', scale: 1.1
    },
    goblin_raider: {
      id: 'goblin_raider', name: 'Goblin Cướp Bóc', cost: 0, origins: ['bong-dem'], classes: ['xa-thu'],
      hp: 420, atk: 38, armor: 15, range: 1, aspd: 0.86, mana: 90,
      skillName: 'Chém Lén', skillType: 'cleave',
      skillDesc: 'Đòn chém nhanh bằng dao răng cưa.',
      color: '#84cc16', accentColor: '#d97706', role: 'melee', scale: 0.86, isEnemy: true
    },
    skeleton_knight: {
      id: 'skeleton_knight', name: 'Hiệp Sĩ Xương', cost: 0, origins: ['bong-dem'], classes: ['ho-ve'],
      hp: 690, atk: 52, armor: 34, range: 1, aspd: 0.74, mana: 90,
      skillName: 'Kiếm Hắc Ám', skillType: 'cleave',
      skillDesc: 'Chém kiếm cổ gỉ sắt gây sát thương nặng.',
      color: '#94a3b8', accentColor: '#f43f5e', role: 'melee', scale: 1.0, isEnemy: true
    },
    shadow_archer: {
      id: 'shadow_archer', name: 'Cung Thủ Bóng Tối', cost: 0, origins: ['bong-dem'], classes: ['xa-thu'],
      hp: 470, atk: 62, armor: 16, range: 4, aspd: 0.9, mana: 80,
      skillName: 'Tên Đen', skillType: 'volley',
      skillDesc: 'Mũi tên tẩm bóng tối bay xuyên màn sương.',
      color: '#6366f1', accentColor: '#f43f5e', role: 'ranged', scale: 0.96, isEnemy: true
    },
    obsidian_golem: {
      id: 'obsidian_golem', name: 'Người Đá Hắc Diệu', cost: 0, origins: ['hoa-nguc'], classes: ['ho-ve'],
      hp: 1450, atk: 88, armor: 58, range: 1, aspd: 0.56, mana: 95,
      skillName: 'Địa Chấn Dung Nham', skillType: 'shield_slam',
      skillDesc: 'Nện tay đá xuống đất làm rung chuyển chiến trường.',
      color: '#4c1d95', accentColor: '#c084fc', role: 'melee', scale: 1.24, isEnemy: true
    },
    dragon_boss: {
      id: 'dragon_boss', name: 'Hắc Long Chúa Tể', cost: 0, origins: ['hoa-nguc', 'bong-dem'], classes: ['phap-su'],
      hp: 3400, atk: 145, armor: 65, range: 3, aspd: 0.7, mana: 90,
      skillName: 'Hơi Thở Tận Thế', skillType: 'boss_breath',
      skillDesc: 'Khạc ngọn lửa hắc ám thiêu đốt toàn bộ đội hình địch.',
      color: '#3b152a', accentColor: '#f97316', role: 'boss', scale: 1.38, isEnemy: true
    }
  };

  function linGrad(ctx, x1, y1, x2, y2, c1, c2, c3) {
    var g = ctx.createLinearGradient(x1, y1, x2, y2);
    g.addColorStop(0, c1);
    if (c3) { g.addColorStop(0.5, c2); g.addColorStop(1, c3); } else { g.addColorStop(1, c2); }
    return g;
  }

  function radGrad(ctx, cx, cy, r1, r2, c1, c2) {
    var g = ctx.createRadialGradient(cx, cy, r1, cx, cy, r2);
    g.addColorStop(0, c1); g.addColorStop(1, c2);
    return g;
  }

  function hexPath(ctx, cx, cy, rx, ry) {
    ctx.beginPath();
    for (var i = 0; i < 6; i++) {
      var a = (Math.PI / 3) * i - Math.PI / 2;
      var px = cx + Math.cos(a) * rx, py = cy + Math.sin(a) * ry;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function drawHexTile(ctx, cx, cy, rx, ry, style) {
    var depth = Math.max(6, ry * 0.24);
    var p = {
      player:     { top1: '#153152', top2: '#0f233c', side: '#091526', rim: '#2f6ea3', glow: null },
      enemy:      { top1: '#2e1d36', top2: '#1d1226', side: '#120a18', rim: '#7b3c58', glow: null },
      hover:      { top1: '#1d5478', top2: '#133a58', side: '#0a2033', rim: '#0ac8b9', glow: 'rgba(10,200,185,0.35)' },
      valid:      { top1: '#124e4c', top2: '#0b3538', side: '#072226', rim: '#10b981', glow: 'rgba(16,185,129,0.32)' },
      blocked:    { top1: '#521a28', top2: '#35101a', side: '#1f0910', rim: '#ef4444', glow: 'rgba(239,68,68,0.32)' },
      selected:   { top1: '#4d3e1e', top2: '#2e2410', side: '#1c1508', rim: '#f0c45c', glow: 'rgba(240,196,92,0.45)' },
      bench:      { top1: '#1a273d', top2: '#111b2b', side: '#0a101b', rim: '#4f5f7a', glow: null },
      benchHover: { top1: '#29405e', top2: '#1b2b42', side: '#101a2a', rim: '#c8aa6e', glow: 'rgba(200,170,110,0.32)' },
      benchValid: { top1: '#1b3f3c', top2: '#102829', side: '#091a1c', rim: '#0ac8b9', glow: 'rgba(10,200,185,0.28)' }
    }[style || 'player'] || { top1: '#153152', top2: '#0f233c', side: '#091526', rim: '#2f6ea3' };

    ctx.save();
    // Side extruded bevel
    ctx.beginPath();
    for (var i = 0; i < 6; i++) {
      var a = (Math.PI / 3) * i - Math.PI / 2;
      var px = cx + Math.cos(a) * rx, py = cy + Math.sin(a) * ry + depth;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = p.side; ctx.fill();
    ctx.strokeStyle = 'rgba(4,8,16,0.9)'; ctx.lineWidth = 1.5; ctx.stroke();

    // Top slab
    hexPath(ctx, cx, cy, rx, ry);
    ctx.fillStyle = linGrad(ctx, cx - rx * 0.4, cy - ry, cx + rx * 0.4, cy + ry, p.top1, p.top2);
    ctx.fill();
    if (p.glow) {
      ctx.save();
      ctx.shadowColor = p.rim; ctx.shadowBlur = 12;
      ctx.strokeStyle = p.rim; ctx.lineWidth = 2.2; ctx.stroke();
      ctx.restore();
    } else {
      ctx.strokeStyle = p.rim; ctx.lineWidth = 1.4; ctx.stroke();
    }

    // Inner stone inlay bevel
    hexPath(ctx, cx, cy, rx * 0.82, ry * 0.82);
    ctx.strokeStyle = 'rgba(255,255,255,0.07)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.restore();
  }

  function drawPedestal(ctx, star, team, t, r) {
    ctx.save();
    // Soft grounded shadow
    ctx.fillStyle = radGrad(ctx, 0, 5, 2, r * 1.45, 'rgba(3,6,14,0.68)', 'rgba(3,6,14,0)');
    ctx.beginPath(); ctx.ellipse(0, 5, r * 1.42, r * 0.56, 0, 0, Math.PI * 2); ctx.fill();

    // Rotating arcane rune ring for 3★ (and faint 2★)
    if (star >= 2) {
      ctx.save();
      ctx.scale(1, 0.39);
      ctx.rotate(t * (star === 3 ? 1.4 : 0.6));
      ctx.strokeStyle = star === 3 ? 'rgba(253,224,71,0.85)' : (team === 'enemy' ? 'rgba(244,63,94,0.42)' : 'rgba(10,200,185,0.48)');
      ctx.lineWidth = star === 3 ? 3.2 : 1.8;
      ctx.beginPath(); ctx.arc(0, 0, r * 1.38, 0, Math.PI * 2); ctx.stroke();
      if (star === 3) {
        ctx.setLineDash([7, 7]);
        ctx.beginPath(); ctx.arc(0, 0, r * 1.18, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();
    }

    // Carved metallic slab pedestal
    var sideCol = star === 3 ? '#8a5d11' : (star === 2 ? '#475569' : '#573619');
    var top1 = star === 3 ? '#fde68a' : (star === 2 ? '#e2e8f0' : '#c6905c');
    var top2 = star === 3 ? '#d97706' : (star === 2 ? '#64748b' : '#784822');

    ctx.fillStyle = sideCol;
    ctx.beginPath(); ctx.ellipse(0, 4.5, r, r * 0.38, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.stroke();

    ctx.fillStyle = linGrad(ctx, -r, -r * 0.3, r, r * 0.3, top1, top2);
    ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.37, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.stroke();

    // Crisp team rim ring
    ctx.strokeStyle = team === 'enemy' ? '#ef4444' : '#0ac8b9';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(0, 0, r * 0.88, r * 0.31, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  function strokeFill(ctx, fill, lw) {
    ctx.fillStyle = fill; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = lw || 2.1; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke();
  }

  function drawCape(ctx, wTop, wBot, len, col1, col2, sway) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-wTop, -34);
    ctx.quadraticCurveTo(-wBot - sway * 0.5, -14, -wBot - sway, -34 + len);
    ctx.quadraticCurveTo(-sway * 0.5, -34 + len + 7, wBot - sway * 0.6, -34 + len - 1);
    ctx.quadraticCurveTo(wBot * 0.7, -14, wTop, -34);
    ctx.closePath();
    strokeFill(ctx, linGrad(ctx, -wTop, -34, 0, -34 + len, col1, col2), 2.0);
    ctx.restore();
  }

  function drawBoots(ctx, col, trim) {
    [-7, 7].forEach(function (bx) {
      ctx.beginPath(); ctx.ellipse(bx, -5, 6.2, 5.2, 0, 0, Math.PI * 2);
      strokeFill(ctx, col, 1.9);
      if (trim) { ctx.strokeStyle = trim; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(bx - 4, -8); ctx.lineTo(bx + 4, -8); ctx.stroke(); }
    });
  }

  function drawSwordBlade(ctx, x, y, len, w, rot, bladeCol, hiltCol, gemCol) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    // Blade
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w, -len * 0.16); ctx.lineTo(w * 0.78, -len * 0.8);
    ctx.lineTo(0, -len); ctx.lineTo(-w * 0.78, -len * 0.8); ctx.lineTo(-w, -len * 0.16); ctx.closePath();
    strokeFill(ctx, linGrad(ctx, -w, 0, w, -len, '#f8fafc', bladeCol, '#94a3b8'), 1.8);
    // Fuller highlight
    ctx.strokeStyle = 'rgba(255,255,255,0.72)'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(0, -len * 0.76); ctx.stroke();
    // Crossguard
    ctx.beginPath(); ctx.roundRect(-w * 1.9, -3, w * 3.8, 6, 3);
    strokeFill(ctx, hiltCol || '#f0c45c', 1.7);
    // Hilt & pommel
    ctx.beginPath(); ctx.roundRect(-2.6, 2, 5.2, 11, 2); strokeFill(ctx, '#47301c', 1.4);
    ctx.beginPath(); ctx.arc(0, 14, 3.6, 0, Math.PI * 2); strokeFill(ctx, gemCol || hiltCol || '#38bdf8', 1.4);
    ctx.restore();
  }

  function drawShieldSprite(ctx, x, y, w, h, bodyCol, trimCol, emblemCol) {
    ctx.save(); ctx.translate(x, y);
    ctx.beginPath();
    ctx.moveTo(-w, -h * 0.45); ctx.quadraticCurveTo(0, -h * 0.62, w, -h * 0.45);
    ctx.quadraticCurveTo(w * 0.95, h * 0.18, 0, h * 0.6);
    ctx.quadraticCurveTo(-w * 0.95, h * 0.18, -w, -h * 0.45);
    ctx.closePath();
    strokeFill(ctx, linGrad(ctx, -w, -h * 0.5, w, h * 0.5, bodyCol, '#0f172a'), 2.0);
    ctx.strokeStyle = trimCol; ctx.lineWidth = 2.6; ctx.stroke();
    // Central emblem
    ctx.beginPath(); ctx.moveTo(0, -h * 0.28); ctx.lineTo(w * 0.34, 0); ctx.lineTo(0, h * 0.28); ctx.lineTo(-w * 0.34, 0); ctx.closePath();
    strokeFill(ctx, emblemCol || trimCol, 1.3);
    ctx.restore();
  }

  function drawEyes(ctx, y, sep, r, col) {
    ctx.save();
    ctx.shadowColor = col; ctx.shadowBlur = 6;
    ctx.fillStyle = col;
    [-sep, sep].forEach(function (ex) {
      ctx.beginPath(); ctx.ellipse(ex, y, r * 1.2, r * 0.85, 0, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();
  }

  function drawWingPair(ctx, y, span, h, boneCol, memCol, flap) {
    [-1, 1].forEach(function (s) {
      ctx.save(); ctx.translate(s * 8, y); ctx.scale(s, 1); ctx.rotate(-0.18 + flap);
      ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(span * 0.42, -h * 0.88, span, -h * 0.58);
      ctx.quadraticCurveTo(span * 0.72, -h * 0.12, span * 0.62, h * 0.16);
      ctx.quadraticCurveTo(span * 0.38, -h * 0.05, span * 0.28, h * 0.24);
      ctx.quadraticCurveTo(span * 0.12, h * 0.06, 0, 0);
      ctx.closePath();
      strokeFill(ctx, memCol, 1.8);
      ctx.strokeStyle = boneCol; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(span * 0.42, -h * 0.82, span * 0.96, -h * 0.56); ctx.stroke();
      ctx.restore();
    });
  }

  function drawCharacterArt(ctx, defId, t, animState, swing) {
    var sway = Math.sin(t * 2.8) * 3.5;
    var flap = Math.sin(t * 5.2) * 0.12;
    var atkRot = animState === 'attack' ? swing * 1.25 : Math.sin(t * 2.5) * 0.05;

    if (defId === 'vanguard') {
      drawCape(ctx, 13, 19, 32, '#1d4ed8', '#1e3a8a', sway);
      drawBoots(ctx, '#94a3b8', '#f0c45c');
      // Armored torso
      ctx.beginPath(); ctx.roundRect(-14, -36, 28, 28, 8);
      strokeFill(ctx, linGrad(ctx, -14, -36, 14, -8, '#e2e8f0', '#64748b'), 2.1);
      // Blue tabard + gold belt
      ctx.beginPath(); ctx.moveTo(-7, -22); ctx.lineTo(7, -22); ctx.lineTo(8, -5); ctx.lineTo(0, -1); ctx.lineTo(-8, -5); ctx.closePath();
      strokeFill(ctx, '#2563eb', 1.6);
      ctx.beginPath(); ctx.roundRect(-14, -22, 28, 5, 2); strokeFill(ctx, '#f0c45c', 1.4);
      // Pauldrons
      [-15, 15].forEach(function (px) { ctx.beginPath(); ctx.arc(px, -31, 8.5, 0, Math.PI * 2); strokeFill(ctx, linGrad(ctx, px - 8, -38, px + 8, -24, '#f1f5f9', '#64748b'), 1.9); });
      // Helmet + sweeping red plume
      ctx.beginPath(); ctx.moveTo(0, -64); ctx.quadraticCurveTo(-18, -76, -24, -52); ctx.quadraticCurveTo(-10, -56, 0, -55); ctx.closePath();
      strokeFill(ctx, linGrad(ctx, -24, -70, 0, -52, '#ef4444', '#991b1b'), 1.8);
      ctx.beginPath(); ctx.arc(0, -49, 14.5, 0, Math.PI * 2); strokeFill(ctx, linGrad(ctx, -14, -62, 14, -36, '#f8fafc', '#64748b'), 2.1);
      ctx.beginPath(); ctx.roundRect(-10, -51, 20, 7, 3); strokeFill(ctx, '#0f172a', 1.4);
      drawEyes(ctx, -47.5, 4.5, 2.2, '#38bdf8');
      ctx.strokeStyle = '#f0c45c'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(0, -63); ctx.lineTo(0, -54); ctx.stroke();
      // Sword + Kite Shield
      drawSwordBlade(ctx, 19, -22, 34, 5.2, 0.35 + atkRot, '#cbd5e1', '#f0c45c', '#38bdf8');
      drawShieldSprite(ctx, -16, -20, 11.5, 18, '#2563eb', '#f0c45c', '#fde68a');
    } else if (defId === 'archer') {
      drawCape(ctx, 11, 17, 30, '#047857', '#064e3b', sway);
      // Quiver
      ctx.save(); ctx.translate(-12, -32); ctx.rotate(-0.45);
      ctx.beginPath(); ctx.roundRect(-4, -14, 8, 22, 3); strokeFill(ctx, '#92400e', 1.7);
      [-2, 2].forEach(function (ax) { ctx.strokeStyle = '#fef3c7'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(ax, -14); ctx.lineTo(ax, -21); ctx.stroke(); });
      ctx.restore();
      drawBoots(ctx, '#78350f', '#fbbf24');
      // Tunic
      ctx.beginPath(); ctx.moveTo(-12, -34); ctx.lineTo(12, -34); ctx.lineTo(15, -8); ctx.lineTo(-15, -8); ctx.closePath();
      strokeFill(ctx, linGrad(ctx, -12, -34, 12, -8, '#10b981', '#065f46'), 2.0);
      ctx.beginPath(); ctx.roundRect(-13, -21, 26, 4.5, 2); strokeFill(ctx, '#92400e', 1.4);
      // Head & pointed ranger hood
      ctx.beginPath(); ctx.arc(0, -47, 12.5, 0, Math.PI * 2); strokeFill(ctx, '#f5d0b0', 2.0);
      ctx.beginPath(); ctx.moveTo(-16, -42); ctx.quadraticCurveTo(-18, -66, -3, -72); ctx.quadraticCurveTo(16, -64, 15, -42); ctx.quadraticCurveTo(0, -55, -16, -42); ctx.closePath();
      strokeFill(ctx, linGrad(ctx, -16, -70, 15, -42, '#34d399', '#065f46'), 2.0);
      drawEyes(ctx, -46, 4.2, 2.2, '#a7f3d0');
      // Recurve bow + glowing arrow
      ctx.save(); ctx.translate(16, -24); ctx.rotate(atkRot * 0.4);
      ctx.strokeStyle = INK; ctx.lineWidth = 7.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-3, -22); ctx.quadraticCurveTo(14, 0, -3, 22); ctx.stroke();
      ctx.strokeStyle = '#d97706'; ctx.lineWidth = 4.2;
      ctx.beginPath(); ctx.moveTo(-3, -22); ctx.quadraticCurveTo(14, 0, -3, 22); ctx.stroke();
      ctx.strokeStyle = '#fef3c7'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(-3, -21); ctx.lineTo(-3, 21); ctx.stroke();
      ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(19, 0); ctx.stroke();
      ctx.restore();
    } else if (defId === 'imp') {
      drawWingPair(ctx, -28, 25, 22, '#991b1b', linGrad(ctx, 0, -36, 20, -14, '#f97316', '#991b1b'), flap);
      // Curled tail
      ctx.strokeStyle = INK; ctx.lineWidth = 6.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-10, -12); ctx.bezierCurveTo(-26, -6, -30, -24, -22, -32); ctx.stroke();
      ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 3.5; ctx.stroke();
      drawBoots(ctx, '#450a0a', '#fb923c');
      // Imp torso
      ctx.beginPath(); ctx.roundRect(-11, -31, 22, 22, 8); strokeFill(ctx, linGrad(ctx, -11, -31, 11, -9, '#f43f5e', '#991b1b'), 2.0);
      // Horned head
      ctx.beginPath(); ctx.arc(0, -43, 13.5, 0, Math.PI * 2); strokeFill(ctx, linGrad(ctx, -13, -55, 13, -30, '#fb7185', '#b91c1c'), 2.0);
      [-1, 1].forEach(function (s) {
        ctx.beginPath(); ctx.moveTo(s * 8, -52); ctx.quadraticCurveTo(s * 18, -64, s * 14, -71); ctx.quadraticCurveTo(s * 8, -60, s * 3, -54); ctx.closePath();
        strokeFill(ctx, '#1e1b2e', 1.7);
      });
      drawEyes(ctx, -43, 5, 3.0, '#fef08a');
      // Floating fireball
      var fx = 18, fy = -26 + Math.sin(t * 7) * 3;
      ctx.save(); ctx.fillStyle = radGrad(ctx, fx, fy, 1, 16, '#fef08a', 'rgba(249,115,22,0)');
      ctx.beginPath(); ctx.arc(fx, fy, 16, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(fx, fy, 8, 0, Math.PI * 2); strokeFill(ctx, '#fb923c', 1.6);
      ctx.fillStyle = '#fef9c3'; ctx.beginPath(); ctx.arc(fx - 2, fy - 2, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else if (defId === 'assassin') {
      drawCape(ctx, 11, 20, 32, '#5b21b6', '#1e1b4b', sway * 1.4);
      drawBoots(ctx, '#1e1b4b', '#38bdf8');
      ctx.beginPath(); ctx.roundRect(-12, -33, 24, 24, 7); strokeFill(ctx, linGrad(ctx, -12, -33, 12, -9, '#4c1d95', '#1e1b4b'), 2.0);
      // Neon chest strap
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(-10, -30); ctx.lineTo(10, -12); ctx.stroke();
      // Cowl + scarf
      ctx.beginPath(); ctx.arc(0, -46, 13.5, 0, Math.PI * 2); strokeFill(ctx, '#1e1b4b', 2.0);
      ctx.beginPath(); ctx.moveTo(-15, -43); ctx.quadraticCurveTo(0, -68, 16, -43); ctx.quadraticCurveTo(0, -52, -15, -43); ctx.closePath();
      strokeFill(ctx, '#6d28d9', 1.9);
      drawEyes(ctx, -45, 4.8, 2.5, '#38bdf8');
      // Twin crescent daggers
      drawSwordBlade(ctx, 18, -20, 24, 4.2, 0.75 + atkRot, '#c4b5fd', '#0f172a', '#38bdf8');
      drawSwordBlade(ctx, -18, -20, 24, 4.2, -0.75 - atkRot * 0.5, '#c4b5fd', '#0f172a', '#38bdf8');
    } else if (defId === 'treant') {
      // Root feet
      [-12, 0, 12].forEach(function (rx) {
        ctx.beginPath(); ctx.ellipse(rx, -4, 7, 5, rx * 0.02, 0, Math.PI * 2); strokeFill(ctx, '#5c3a21', 1.8);
      });
      // Wide gnarled trunk
      ctx.beginPath(); ctx.moveTo(-17, -6); ctx.quadraticCurveTo(-22, -26, -15, -46); ctx.lineTo(15, -46); ctx.quadraticCurveTo(22, -26, 17, -6); ctx.closePath();
      strokeFill(ctx, linGrad(ctx, -18, -46, 18, -6, '#8b5a2b', '#4a2e19'), 2.2);
      // Antler branches
      [-1, 1].forEach(function (s) {
        ctx.strokeStyle = INK; ctx.lineWidth = 7.5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(s * 12, -46); ctx.quadraticCurveTo(s * 26, -60, s * 22, -74); ctx.stroke();
        ctx.strokeStyle = '#7c4d32'; ctx.lineWidth = 4.2; ctx.stroke();
        ctx.beginPath(); ctx.arc(s * 19, -63, 11.5, 0, Math.PI * 2); strokeFill(ctx, linGrad(ctx, s * 10, -72, s * 28, -54, '#4ade80', '#15803d'), 1.8);
      });
      ctx.beginPath(); ctx.arc(0, -64, 14, 0, Math.PI * 2); strokeFill(ctx, linGrad(ctx, -12, -76, 12, -52, '#4ade80', '#166534'), 1.9);
      // Glowing emerald heart core & eyes
      ctx.save(); ctx.fillStyle = radGrad(ctx, 0, -24, 1, 14, '#bbf7d0', 'rgba(34,197,94,0)');
      ctx.beginPath(); ctx.arc(0, -24, 14, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      ctx.beginPath(); ctx.arc(0, -24, 6.2, 0, Math.PI * 2); strokeFill(ctx, '#86efac', 1.4);
      drawEyes(ctx, -39, 6, 2.8, '#86efac');
      // Heavy mossy arm
      ctx.save(); ctx.translate(20, -28); ctx.rotate(atkRot * 0.7);
      ctx.beginPath(); ctx.roundRect(-6, -4, 12, 22, 6); strokeFill(ctx, '#6b4226', 2.0); ctx.restore();
    } else if (defId === 'pyromancer') {
      drawCape(ctx, 13, 21, 34, '#ea580c', '#7f1d1d', sway * 1.1);
      // Flared robe
      ctx.beginPath(); ctx.moveTo(-11, -36); ctx.lineTo(11, -36); ctx.lineTo(19, -4); ctx.lineTo(-19, -4); ctx.closePath();
      strokeFill(ctx, linGrad(ctx, -14, -36, 14, -4, '#ef4444', '#7f1d1d'), 2.1);
      ctx.beginPath(); ctx.roundRect(-12, -23, 24, 5, 2); strokeFill(ctx, '#f0c45c', 1.5);
      // Head + flame crown
      ctx.beginPath(); ctx.arc(0, -48, 13, 0, Math.PI * 2); strokeFill(ctx, '#f5d0b0', 2.0);
      ctx.beginPath(); ctx.moveTo(-13, -54); ctx.lineTo(-10, -68); ctx.lineTo(-4, -58); ctx.lineTo(0, -74); ctx.lineTo(4, -58); ctx.lineTo(10, -68); ctx.lineTo(13, -54); ctx.closePath();
      strokeFill(ctx, linGrad(ctx, 0, -74, 0, -54, '#fde047', '#d97706'), 1.8);
      drawEyes(ctx, -47, 4.5, 2.5, '#fde047');
      // Ember staff
      ctx.save(); ctx.translate(18, -12); ctx.rotate(0.18 + atkRot * 0.5);
      ctx.beginPath(); ctx.roundRect(-2.5, -40, 5, 50, 2); strokeFill(ctx, '#3f2e21', 1.7);
      ctx.fillStyle = radGrad(ctx, 0, -46, 2, 16, '#fef08a', 'rgba(249,115,22,0)');
      ctx.beginPath(); ctx.arc(0, -46, 16, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(0, -59); ctx.quadraticCurveTo(9, -46, 0, -37); ctx.quadraticCurveTo(-9, -46, 0, -59); ctx.closePath();
      strokeFill(ctx, '#fb923c', 1.6);
      ctx.restore();
    } else if (defId === 'paladin') {
      // Golden radiant halo behind head
      ctx.save(); ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3.2; ctx.shadowColor = '#f59e0b'; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.arc(0, -52, 20, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      drawCape(ctx, 15, 22, 34, '#fef3c7', '#d4a442', sway);
      drawBoots(ctx, '#f0c45c', '#fffbeb');
      ctx.beginPath(); ctx.roundRect(-16, -38, 32, 30, 9);
      strokeFill(ctx, linGrad(ctx, -16, -38, 16, -8, '#fffbeb', '#cbd5e1'), 2.2);
      ctx.beginPath(); ctx.roundRect(-16, -22, 32, 5.5, 2); strokeFill(ctx, '#f59e0b', 1.5);
      [-17, 17].forEach(function (px) { ctx.beginPath(); ctx.arc(px, -33, 9.5, 0, Math.PI * 2); strokeFill(ctx, linGrad(ctx, px - 8, -42, px + 8, -24, '#fde68a', '#b45309'), 2.0); });
      ctx.beginPath(); ctx.arc(0, -50, 14.5, 0, Math.PI * 2); strokeFill(ctx, linGrad(ctx, -14, -62, 14, -36, '#fde68a', '#b45309'), 2.1);
      drawEyes(ctx, -49, 4.8, 2.5, '#fef08a');
      // Grand golden warhammer
      ctx.save(); ctx.translate(21, -20); ctx.rotate(0.26 + atkRot);
      ctx.beginPath(); ctx.roundRect(-2.8, -36, 5.6, 50, 2); strokeFill(ctx, '#b45309', 1.7);
      ctx.beginPath(); ctx.roundRect(-13, -44, 26, 15, 4); strokeFill(ctx, linGrad(ctx, -13, -44, 13, -29, '#fef08a', '#d97706'), 2.0);
      ctx.restore();
      drawShieldSprite(ctx, -18, -20, 12, 19, '#fffbeb', '#f59e0b', '#fde047');
    } else if (defId === 'shadow_mage') {
      drawCape(ctx, 14, 22, 36, '#581c87', '#1e1b4b', sway * 1.3);
      ctx.beginPath(); ctx.moveTo(-12, -37); ctx.lineTo(12, -37); ctx.lineTo(20, -4); ctx.lineTo(-20, -4); ctx.closePath();
      strokeFill(ctx, linGrad(ctx, -15, -37, 15, -4, '#4c1d95', '#0f172a'), 2.1);
      // High spiked collar
      [-1, 1].forEach(function (s) {
        ctx.beginPath(); ctx.moveTo(s * 8, -36); ctx.lineTo(s * 20, -56); ctx.lineTo(s * 14, -34); ctx.closePath();
        strokeFill(ctx, '#2e1065', 1.8);
      });
      // Deep void hood
      ctx.beginPath(); ctx.arc(0, -48, 14, 0, Math.PI * 2); strokeFill(ctx, '#09090f', 2.0);
      ctx.beginPath(); ctx.moveTo(-17, -42); ctx.quadraticCurveTo(-18, -70, 0, -75); ctx.quadraticCurveTo(18, -70, 17, -42); ctx.quadraticCurveTo(0, -55, -17, -42); ctx.closePath();
      strokeFill(ctx, linGrad(ctx, -16, -72, 16, -42, '#7e22ce', '#1e1b4b'), 2.0);
      drawEyes(ctx, -47, 5, 3.0, '#e879f9');
      // Orbiting void black hole orb
      var vx = 21, vy = -28 + Math.sin(t * 5) * 3;
      ctx.save();
      ctx.fillStyle = radGrad(ctx, vx, vy, 2, 18, '#d946ef', 'rgba(88,28,135,0)');
      ctx.beginPath(); ctx.arc(vx, vy, 18, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#f0abfc'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(vx, vy, 13, 5, t * 2, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(vx, vy, 7.5, 0, Math.PI * 2); strokeFill(ctx, '#09090f', 1.6);
      ctx.restore();
    } else if (defId === 'fire_ranger') {
      drawCape(ctx, 13, 19, 32, '#dc2626', '#450a0a', sway);
      drawBoots(ctx, '#451a03', '#f59e0b');
      ctx.beginPath(); ctx.roundRect(-14, -35, 28, 27, 8);
      strokeFill(ctx, linGrad(ctx, -14, -35, 14, -8, '#ea580c', '#451a03'), 2.1);
      // Dragon helm + curved gold horns
      ctx.beginPath(); ctx.arc(0, -48, 13.5, 0, Math.PI * 2); strokeFill(ctx, linGrad(ctx, -13, -60, 13, -36, '#f97316', '#7c2d12'), 2.1);
      [-1, 1].forEach(function (s) {
        ctx.beginPath(); ctx.moveTo(s * 9, -56); ctx.quadraticCurveTo(s * 20, -68, s * 16, -74); ctx.quadraticCurveTo(s * 10, -62, s * 4, -57); ctx.closePath();
        strokeFill(ctx, '#f0c45c', 1.7);
      });
      drawEyes(ctx, -47, 4.5, 2.5, '#fef08a');
      // Dragon crossbow
      ctx.save(); ctx.translate(16, -22); ctx.rotate(atkRot * 0.35);
      ctx.beginPath(); ctx.roundRect(-6, -3.5, 26, 7, 3); strokeFill(ctx, '#f0c45c', 1.7);
      ctx.strokeStyle = INK; ctx.lineWidth = 6.5; ctx.beginPath(); ctx.moveTo(12, -16); ctx.quadraticCurveTo(22, 0, 12, 16); ctx.stroke();
      ctx.strokeStyle = '#fb923c'; ctx.lineWidth = 3.5; ctx.stroke();
      ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(27, 0); ctx.stroke();
      ctx.restore();
    } else if (defId === 'sylvan_queen') {
      drawWingPair(ctx, -30, 30, 28, '#f0c45c', 'rgba(110,231,183,0.72)', flap * 0.8);
      drawCape(ctx, 13, 22, 36, '#ecfdf5', '#10b981', sway);
      // Royal emerald gown
      ctx.beginPath(); ctx.moveTo(-11, -38); ctx.lineTo(11, -38); ctx.lineTo(20, -3); ctx.lineTo(-20, -3); ctx.closePath();
      strokeFill(ctx, linGrad(ctx, -14, -38, 14, -3, '#34d399', '#065f46'), 2.1);
      // Gold antler crown + pearl
      ctx.beginPath(); ctx.arc(0, -49, 13, 0, Math.PI * 2); strokeFill(ctx, '#f7dfc9', 2.0);
      [-1, 1].forEach(function (s) {
        ctx.strokeStyle = INK; ctx.lineWidth = 5.5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(s * 7, -58); ctx.quadraticCurveTo(s * 18, -72, s * 16, -80); ctx.stroke();
        ctx.strokeStyle = '#f0c45c'; ctx.lineWidth = 2.8; ctx.stroke();
      });
      ctx.beginPath(); ctx.arc(0, -64, 4.5, 0, Math.PI * 2); strokeFill(ctx, '#fde68a', 1.3);
      drawEyes(ctx, -48, 4.3, 2.5, '#fde68a');
      // Blooming lotus staff
      ctx.save(); ctx.translate(19, -12); ctx.rotate(0.14 + atkRot * 0.4);
      ctx.beginPath(); ctx.roundRect(-2.4, -44, 4.8, 54, 2); strokeFill(ctx, '#f0c45c', 1.6);
      ctx.fillStyle = radGrad(ctx, 0, -50, 2, 16, '#fef08a', 'rgba(110,231,183,0)');
      ctx.beginPath(); ctx.arc(0, -50, 16, 0, Math.PI * 2); ctx.fill();
      for (var pi = 0; pi < 5; pi++) {
        ctx.save(); ctx.translate(0, -48); ctx.rotate((pi - 2) * 0.55);
        ctx.beginPath(); ctx.ellipse(0, -8, 4, 8, 0, 0, Math.PI * 2); strokeFill(ctx, '#f8fafc', 1.3);
        ctx.restore();
      }
      ctx.restore();
    } else if (defId === 'goblin_raider') {
      drawBoots(ctx, '#451a03', '#a16207');
      ctx.beginPath(); ctx.roundRect(-12, -29, 24, 21, 7); strokeFill(ctx, '#713f12', 2.0);
      [-1, 1].forEach(function (s) {
        ctx.beginPath(); ctx.moveTo(s * 10, -41); ctx.lineTo(s * 24, -47); ctx.lineTo(s * 11, -35); ctx.closePath();
        strokeFill(ctx, '#84cc16', 1.7);
      });
      ctx.beginPath(); ctx.arc(0, -40, 12.5, 0, Math.PI * 2); strokeFill(ctx, '#84cc16', 2.0);
      drawEyes(ctx, -40, 4.8, 2.8, '#fef08a');
      drawSwordBlade(ctx, 16, -18, 24, 6.2, 0.4 + atkRot, '#94a3b8', '#713f12', '#f59e0b');
      drawShieldSprite(ctx, -15, -18, 9, 10, '#78350f', '#475569', '#d97706');
    } else if (defId === 'skeleton_knight') {
      drawCape(ctx, 13, 19, 32, '#1e293b', '#090d16', sway);
      drawBoots(ctx, '#334155', '#e2e8f0');
      ctx.beginPath(); ctx.roundRect(-14, -36, 28, 28, 8); strokeFill(ctx, linGrad(ctx, -14, -36, 14, -8, '#64748b', '#1e293b'), 2.1);
      ctx.beginPath(); ctx.arc(0, -48, 13.5, 0, Math.PI * 2); strokeFill(ctx, '#f1f5f9', 2.1);
      ctx.beginPath(); ctx.roundRect(-7, -40, 14, 7, 2); strokeFill(ctx, '#cbd5e1', 1.5);
      drawEyes(ctx, -48, 4.8, 3.0, '#f43f5e');
      drawSwordBlade(ctx, 19, -20, 32, 5, 0.36 + atkRot, '#94a3b8', '#e2e8f0', '#f43f5e');
      drawShieldSprite(ctx, -16, -19, 11, 18, '#334155', '#cbd5e1', '#f43f5e');
    } else if (defId === 'shadow_archer') {
      drawCape(ctx, 11, 18, 30, '#312e81', '#090d16', sway);
      ctx.beginPath(); ctx.moveTo(-12, -35); ctx.lineTo(12, -35); ctx.lineTo(16, -6); ctx.lineTo(-16, -6); ctx.closePath();
      strokeFill(ctx, '#312e81', 2.0);
      ctx.beginPath(); ctx.arc(0, -47, 13, 0, Math.PI * 2); strokeFill(ctx, '#09090f', 2.0);
      ctx.beginPath(); ctx.moveTo(-16, -42); ctx.quadraticCurveTo(-16, -66, 0, -71); ctx.quadraticCurveTo(16, -66, 16, -42); ctx.quadraticCurveTo(0, -54, -16, -42); ctx.closePath();
      strokeFill(ctx, '#4338ca', 2.0);
      drawEyes(ctx, -46, 4.5, 2.8, '#f43f5e');
      ctx.save(); ctx.translate(16, -24); ctx.strokeStyle = INK; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(-3, -22); ctx.quadraticCurveTo(14, 0, -3, 22); ctx.stroke();
      ctx.strokeStyle = '#6366f1'; ctx.lineWidth = 3.8; ctx.stroke();
      ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(18, 0); ctx.stroke();
      ctx.restore();
    } else if (defId === 'obsidian_golem') {
      // Bulky stone legs
      [-12, 12].forEach(function (lx) { ctx.beginPath(); ctx.roundRect(lx - 8, -16, 16, 16, 5); strokeFill(ctx, '#312e81', 2.2); });
      // Craggy boulder torso
      ctx.beginPath(); ctx.moveTo(-22, -16); ctx.lineTo(-27, -42); ctx.lineTo(-14, -56); ctx.lineTo(14, -56); ctx.lineTo(27, -42); ctx.lineTo(22, -16); ctx.closePath();
      strokeFill(ctx, linGrad(ctx, -24, -56, 24, -16, '#4c1d95', '#0f172a'), 2.5);
      // Glowing violet chest rune
      ctx.save(); ctx.fillStyle = radGrad(ctx, 0, -34, 2, 16, '#e879f9', 'rgba(168,85,247,0)');
      ctx.beginPath(); ctx.arc(0, -34, 16, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      ctx.beginPath(); ctx.moveTo(0, -44); ctx.lineTo(9, -34); ctx.lineTo(0, -24); ctx.lineTo(-9, -34); ctx.closePath();
      strokeFill(ctx, '#f0abfc', 1.6);
      // Boulder arms
      [-28, 28].forEach(function (ax, idx) {
        ctx.save(); ctx.translate(ax, -36); if (idx === 1) ctx.rotate(atkRot * 0.7);
        ctx.beginPath(); ctx.arc(0, 12, 11.5, 0, Math.PI * 2); strokeFill(ctx, '#3b0764', 2.2);
        ctx.restore();
      });
      drawEyes(ctx, -47, 7, 3.0, '#e879f9');
    } else if (defId === 'dragon_boss') {
      // Colossal dragon wings
      drawWingPair(ctx, -38, 52, 42, '#f0c45c', linGrad(ctx, 0, -68, 44, -18, '#ea580c', '#3b152a'), flap * 0.7);
      // Coiled spiked tail
      ctx.strokeStyle = INK; ctx.lineWidth = 10; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-14, -12); ctx.bezierCurveTo(-40, 2, -46, -24, -36, -34); ctx.stroke();
      ctx.strokeStyle = '#581c38'; ctx.lineWidth = 6; ctx.stroke();
      // Massive dragon torso
      ctx.beginPath(); ctx.ellipse(0, -30, 24, 26, 0, 0, Math.PI * 2);
      strokeFill(ctx, linGrad(ctx, -20, -56, 20, -4, '#4a1d32', '#111827'), 2.6);
      // Molten belly core
      ctx.beginPath(); ctx.ellipse(0, -26, 13, 18, 0, 0, Math.PI * 2);
      strokeFill(ctx, linGrad(ctx, 0, -44, 0, -8, '#fef08a', '#ea580c'), 1.6);
      // Horned dragon head
      ctx.beginPath(); ctx.ellipse(0, -58, 17, 13, 0, 0, Math.PI * 2);
      strokeFill(ctx, linGrad(ctx, -16, -70, 16, -46, '#581c38', '#090d16'), 2.4);
      [-1, 1].forEach(function (s) {
        ctx.beginPath(); ctx.moveTo(s * 10, -66); ctx.quadraticCurveTo(s * 26, -84, s * 20, -92); ctx.quadraticCurveTo(s * 10, -76, s * 4, -68); ctx.closePath();
        strokeFill(ctx, '#f0c45c', 1.9);
      });
      drawEyes(ctx, -58, 7, 3.6, '#fef08a');
    }
  }

  function drawUnit(ctx, unit, x, y, scale, t) {
    var defId = unit.defId || unit.id || 'vanguard';
    var def = UNIT_DEFS[defId] || UNIT_DEFS.vanguard;
    var star = Math.max(1, Math.min(3, unit.star || 1));
    var team = unit.team === 'enemy' ? 'enemy' : 'player';
    var facing = unit.facing || (team === 'enemy' ? 1 : -1);
    var anim = unit.animState || 'idle';
    var animT = unit.animT || 0;

    var s = (scale || 1) * (def.scale || 1) * (star === 3 ? 1.13 : (star === 2 ? 1.06 : 1.0));
    var pedR = 23 * (scale || 1) * (def.scale ? Math.min(1.22, Math.max(0.9, def.scale)) : 1);

    ctx.save();
    ctx.translate(x, y);
    drawPedestal(ctx, star, team, t || 0, pedR);

    var offX = 0, offY = -3, rot = 0, swing = 0;
    if (anim === 'idle') {
      offY -= Math.sin((t || 0) * 3.1 + x * 0.05) * 2.2;
    } else if (anim === 'move') {
      offY -= Math.abs(Math.sin((t || 0) * 14)) * 9;
      rot = Math.sin((t || 0) * 14) * 0.08;
    } else if (anim === 'attack') {
      var p = Math.min(1, animT / 0.34);
      if (p < 0.28) { var b = p / 0.28; offX -= facing * b * 8; swing = -b * 0.6; rot = -facing * b * 0.14; }
      else if (p < 0.62) { var l = (p - 0.28) / 0.34; offX += facing * (Math.sin(l * Math.PI) * 18 - 4); swing = -0.6 + l * 1.9; rot = facing * l * 0.2; }
      else { var r = (p - 0.62) / 0.38; offX += facing * (1 - r) * 10; swing = 1.3 * (1 - r); rot = facing * 0.12 * (1 - r); }
    } else if (anim === 'cast') {
      var cp = Math.sin(Math.min(1, animT / 0.55) * Math.PI);
      offY -= cp * 15;
      ctx.save();
      ctx.strokeStyle = def.accentColor || '#0ac8b9'; ctx.lineWidth = 3;
      ctx.globalAlpha = 0.75 * cp;
      ctx.beginPath(); ctx.ellipse(0, 0, pedR * (1.2 + cp * 0.5), pedR * (0.45 + cp * 0.2), 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    } else if (anim === 'hit') {
      var hp = Math.max(0, 1 - animT / 0.22);
      offX -= facing * hp * 9; rot = -facing * hp * 0.16;
    } else if (anim === 'victory') {
      offY -= Math.abs(Math.sin((t || 0) * 7.5)) * 11;
    }

    ctx.translate(offX, offY);
    ctx.rotate(rot);
    ctx.scale(s * (facing < 0 ? -1 : 1), s);
    drawCharacterArt(ctx, defId, t || 0, anim, swing);

    if (unit.hitFlash && unit.hitFlash > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = 'rgba(255,255,255,' + Math.min(0.75, unit.hitFlash * 4) + ')';
      ctx.fillRect(-70, -100, 140, 120);
      ctx.restore();
    }
    ctx.restore();
  }

  var portraitCache = {};
  function drawPortrait(canvas, unitId) {
    if (!canvas || !canvas.getContext) return;
    var def = UNIT_DEFS[unitId] || UNIT_DEFS.vanguard;
    var w = canvas.width || 80, h = canvas.height || 80;
    var key = unitId + '_' + w + 'x' + h;
    if (!portraitCache[key]) {
      var off = document.createElement('canvas'); off.width = w; off.height = h;
      var octx = off.getContext('2d');
      octx.fillStyle = radGrad(octx, w * 0.5, h * 0.42, 4, w * 0.72, def.color, '#091428');
      octx.fillRect(0, 0, w, h);
      octx.save();
      octx.translate(w * 0.5, h * 0.92);
      var sc = Math.min(w, h) / 86;
      octx.scale(sc, sc);
      drawCharacterArt(octx, unitId, 0.4, 'idle', 0);
      octx.restore();
      portraitCache[key] = off;
    }
    var ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(portraitCache[key], 0, 0);
  }

  function drawSlashArc(ctx, x, y, angle, radius, color, progress, isCrit) {
    var a = Math.max(0, 1 - progress);
    if (a <= 0.01) return;
    ctx.save();
    ctx.translate(x, y); ctx.rotate(angle);
    ctx.globalAlpha = a;
    var span = (isCrit ? 2.1 : 1.55);
    ctx.strokeStyle = color || '#f0c45c';
    ctx.lineWidth = (isCrit ? 12 : 8) * a;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, 0, radius, -span * 0.5, span * 0.5); ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = (isCrit ? 4.5 : 3) * a;
    ctx.beginPath(); ctx.arc(0, 0, radius * 0.96, -span * 0.42, span * 0.42); ctx.stroke();
    ctx.restore();
  }

  function drawProjectile(ctx, p) {
    var dx = p.tx - p.x, dy = p.ty - p.y;
    var ang = p.angle !== undefined ? p.angle : Math.atan2(dy, dx);
    var col = p.color || '#fde047';
    ctx.save();
    ctx.translate(p.x, p.y); ctx.rotate(ang);
    if (p.kind === 'arrow' || p.kind === 'bolt' || p.kind === 'lance') {
      ctx.strokeStyle = col; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(10, 0); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(5, -4.5); ctx.lineTo(5, 4.5); ctx.closePath(); ctx.fill();
    } else if (p.kind === 'fireball' || p.kind === 'void' || p.kind === 'orb' || p.kind === 'breath') {
      var r = p.radius || 9;
      ctx.fillStyle = radGrad(ctx, 0, 0, 1, r * 2.2, '#ffffff', 'rgba(255,255,255,0)');
      ctx.beginPath(); ctx.arc(0, 0, r * 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.ellipse(-r * 1.1, 0, r * 1.6, r * 0.72, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(2, 0, r * 0.45, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, p.radius || 7, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawShockwave(ctx, x, y, r, color, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color || '#0ac8b9';
    ctx.lineWidth = Math.max(1.5, 6 * alpha);
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.45, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1, 2.5 * alpha);
    ctx.beginPath(); ctx.ellipse(x, y, r * 0.88, r * 0.39, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  global.MacModels = {
    UNIT_DEFS: UNIT_DEFS,
    drawUnit: drawUnit,
    drawPortrait: drawPortrait,
    drawHexTile: drawHexTile,
    drawSlashArc: drawSlashArc,
    drawProjectile: drawProjectile,
    drawShockwave: drawShockwave
  };
})(window);
