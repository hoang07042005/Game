(function () {
  const VC = (window.VortexCity = window.VortexCity || {});

  let canvas = null, renderer = null, scene = null, camera = null;
  let world = null, holes = [], player = null, fallingProps = [];
  let callbacks = {};
  let state = 'MENU', isMobile = false;
  let _projVec = null;
  let currentMap = 'city', activeMapId = 'city', currentMode = 'classic', currentSkin = 'ruby-red', playerName = 'Player';
  let rafId = 0, lastTs = 0, elapsed = 0;
  let matchTimer = 120, countdown = 0, lastCountdownInt = -1, lastUrgentSec = -1;
  let respawnTimer = 0, lastRespawnInt = -1, replenishTimer = 20;
  let hudAccum = 0, scorePopupAccum = 0, scorePopupTier = 1, scorePopupTimer = 0;
  let camX = 0, camZ = 0, camHeight = 36, shake = 0;

  // Battle Royale safe zone
  const safeZone = { active: false, radius: 368, maxRadius: 368, minRadius: 16, mesh: null, wall: null };

  // Input state
  const keys = {};
  const pointer = { active: false, dx: 0, dz: 0 };
  const touchJoy = { active: false, id: null, startX: 0, startY: 0, curX: 0, curY: 0, dx: 0, dz: 0 };

  function getWorldHalf() { return (VC.Config && VC.Config.WORLD_HALF) || 320; }

  function pickBotName(idx) {
    const names = (VC.Config && VC.Config.BOT_NAMES) || ['Vortex', 'Nova', 'Apex', 'Titan', 'Spark', 'Drift', 'Echo', 'Comet', 'Blitz', 'Orbit'];
    return names[idx % names.length];
  }

  function pickBotSkin(idx) {
    const showcase = ['cat-neko', 'shiba-dog', 'frog-king', 'shark-jaws', 'dragon-fire', 'panda-cute', 'bunny-pink', 'lion-mane', 'pizza-cheese', 'accretion-blackhole', 'quantum-portal', 'monster-jaws'];
    if (idx < showcase.length) return showcase[idx];
    const skins = VC.Config && VC.Config.SKINS;
    if (Array.isArray(skins) && skins.length) return skins[idx % skins.length].id;
    return 'ruby-red';
  }

  function clearHoles() {
    for (let i = 0; i < holes.length; i++) holes[i].dispose();
    holes = [];
    player = null;
    fallingProps = [];
    scorePopupAccum = 0; scorePopupTier = 1; scorePopupTimer = 0;
  }

  function disposeZone() {
    if (safeZone.mesh) { scene.remove(safeZone.mesh); safeZone.mesh.geometry.dispose(); safeZone.mesh.material.dispose(); safeZone.mesh = null; }
    if (safeZone.wall) { scene.remove(safeZone.wall); safeZone.wall.geometry.dispose(); safeZone.wall.material.dispose(); safeZone.wall = null; }
    safeZone.active = false;
  }

  function initZone() {
    disposeZone();
    const wh = getWorldHalf();
    safeZone.active = true;
    safeZone.maxRadius = wh * 1.15;
    safeZone.radius = safeZone.maxRadius;
    safeZone.mesh = new THREE.Mesh(
      new THREE.RingGeometry(0.985, 1.015, 72),
      new THREE.MeshBasicMaterial({ color: 0xff2a55, side: THREE.DoubleSide, transparent: true, opacity: 0.9, depthWrite: false })
    );
    safeZone.mesh.rotation.x = -Math.PI / 2;
    safeZone.mesh.position.y = 0.25;
    safeZone.mesh.scale.setScalar(safeZone.radius);
    scene.add(safeZone.mesh);

    safeZone.wall = new THREE.Mesh(
      new THREE.CylinderGeometry(1, 1, 14, 72, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xff1e42, side: THREE.DoubleSide, transparent: true, opacity: 0.18, depthWrite: false })
    );
    safeZone.wall.position.y = 7;
    safeZone.wall.scale.set(safeZone.radius, 1, safeZone.radius);
    scene.add(safeZone.wall);
  }

  function resolveConcreteMap(mapId, excludeId) {
    const st = VC.Config && VC.Config.Storage;
    if (mapId === 'random') {
      if (st && typeof st.pickRandomMapId === 'function') return st.pickRandomMapId(excludeId);
      const ids = (VC.Config && VC.Config.MAPS) ? Object.keys(VC.Config.MAPS) : ['city'];
      const pool = ids.length > 1 && excludeId ? ids.filter((id) => id !== excludeId) : ids;
      return pool[Math.floor(Math.random() * pool.length)] || 'city';
    }
    return mapId || activeMapId || 'city';
  }

  function rebuildWorld(mapId) {
    activeMapId = resolveConcreteMap(mapId || activeMapId || 'city');
    if (world && typeof world.dispose === 'function') world.dispose();
    if (VC.World && VC.World.WorldManager) {
      world = new VC.World.WorldManager(scene, activeMapId);
    }
  }

  function spawnMenuBots() {
    clearHoles();
    disposeZone();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const d = 55 + (i % 3) * 45;
      holes.push(new VC.Holes.HoleEntity(scene, {
        id: 'menu_bot_' + i, name: pickBotName(i), isPlayer: false, isBot: true,
        skinId: pickBotSkin(i), x: Math.cos(a) * d, z: Math.sin(a) * d, score: 15 + (i % 4) * 20
      }));
    }
  }

  function emitState(newState, data) {
    state = newState;
    if (callbacks.onStateChange) callbacks.onStateChange(state, data || {});
  }

  function emitFeedback(item) {
    if (callbacks.onFeedback) callbacks.onFeedback(item);
  }

  function getStageSize() {
    const stage = (canvas && canvas.parentElement) || document.getElementById('app-stage');
    const w = (stage && stage.clientWidth) || window.innerWidth;
    const h = (stage && stage.clientHeight) || window.innerHeight;
    return { w: Math.max(1, w), h: Math.max(1, h) };
  }

  function toStageCoords(clientX, clientY) {
    if (window.innerHeight > window.innerWidth) {
      return { x: clientY, y: window.innerWidth - clientX };
    }
    return { x: clientX, y: clientY };
  }

  function worldToScreen(wx, wy, wz) {
    if (!camera || !canvas) return { x: 0.5, y: 0.45 };
    const { w, h } = getStageSize();
    if (!_projVec) _projVec = new THREE.Vector3();
    _projVec.set(wx, wy, wz).project(camera);
    return { x: (_projVec.x * 0.5 + 0.5) * w, y: (-_projVec.y * 0.5 + 0.5) * h };
  }

  function checkSwallowProps(hole) {
    if (!world || typeof world.queryNearby !== 'function') return;
    const nearby = world.queryNearby(hole.x, hole.z, hole.radius + 14);
    for (let i = 0; i < nearby.length; i++) {
      const p = nearby[i];
      if (p.state !== 'IDLE') continue;
      if (p.radius <= hole.radius * 0.85) {
        const dx = p.x - hole.x, dz = p.z - hole.z;
        const dist = Math.hypot(dx, dz);
        const reach = Math.max(hole.radius * 0.72, hole.radius - p.radius * 0.3);
        if (dist < reach) {
          p.state = 'FALLING';
          p.targetHole = hole;
          p.fallProgress = 0;
          p.fallX = p.x; p.fallZ = p.z;
          p.fallRx = 0; p.fallRy = p.rotY || (p.mesh ? p.mesh.rotation.y : 0); p.fallRz = 0;
          if (p.mesh) p.mesh.matrixAutoUpdate = true;
          fallingProps.push(p);
        }
      }
    }
  }

  function updateFallingProps(dt) {
    const hasApply = !!(world && typeof world.applyPropTransform === 'function');
    for (let i = fallingProps.length - 1; i >= 0; i--) {
      const p = fallingProps[i];
      const h = p.targetHole;
      p.fallProgress += dt * 3.6;
      const t = Math.min(1, p.fallProgress);
      const tx = h ? h.x : p.x, tz = h ? h.z : p.z;
      p.fallX += (tx - p.fallX) * Math.min(1, dt * 15);
      p.fallZ += (tz - p.fallZ) * Math.min(1, dt * 15);
      const fy = (p.origY || 0) - t * ((p.height || 2) + 2.6);
      p.fallRx += dt * 5.8;
      p.fallRz += dt * 4.4;
      const sc = Math.max(0.35, (p.baseScale || 1) * (1 - t * 0.55));
      if (hasApply) {
        world.applyPropTransform(p, p.fallX, fy, p.fallZ, p.fallRx, p.fallRy, p.fallRz, sc);
      } else if (p.mesh) {
        p.mesh.position.set(p.fallX, fy, p.fallZ);
        p.mesh.rotation.set(p.fallRx, p.fallRy, p.fallRz);
        p.mesh.scale.setScalar(sc);
      }
      if (t >= 1) {
        p.state = 'EATEN';
        if (world && typeof world.removeProp === 'function') world.removeProp(p);
        if (!p.isInstanced && p.mesh) {
          p.mesh.visible = false;
          if (p.mesh.parent) p.mesh.parent.remove(p.mesh);
        }
        if (world) {
          if (typeof world.markEaten === 'function') world.markEaten(p);
          else if (typeof world.eatenCount === 'number') world.eatenCount++;
        }
        if (h && h.alive) {
          const res = h.addScore(p.score || 1, !!p.isCar);
          if ((p.tier || 1) >= 2 || Math.random() < 0.35) h.spawnBurst(h.skin.rimColor, p.tier >= 3 ? 6 : 3);
          if (h.isPlayer) {
            if (VC.Audio) {
              VC.Audio.playEat(p.tier || 1);
              if ((p.tier || 1) >= 3) VC.Audio.vibrate(24);
            }
            if ((p.tier || 1) >= 3) shake = Math.max(shake, (p.tier || 3) * 0.22);
            scorePopupAccum += (p.score || 1);
            if ((p.tier || 1) > scorePopupTier) scorePopupTier = p.tier || 1;
            if (res.leveledUp) {
              h.triggerSizeUp();
              if (VC.Audio) { VC.Audio.playSizeUp(); VC.Audio.vibrate(45); }
              shake = Math.max(shake, 0.72);
              emitFeedback({ type: 'sizeup', text: 'SIZE UP! Lv ' + res.newLevel, level: res.newLevel });
            }
          } else if (res.leveledUp) {
            h.triggerSizeUp();
          }
        }
        fallingProps.splice(i, 1);
      }
    }
    if (scorePopupAccum > 0 && player) {
      scorePopupTimer += dt;
      if (scorePopupTimer >= 0.085) {
        const sp = worldToScreen(player.x, 1.5, player.z);
        emitFeedback({ type: 'score', text: '+' + scorePopupAccum, tier: scorePopupTier, x: sp.x, y: sp.y });
        scorePopupAccum = 0; scorePopupTier = 1; scorePopupTimer = 0;
      }
    }
  }

  function checkHoleVsHole() {
    for (let i = 0; i < holes.length; i++) {
      const a = holes[i];
      if (!a.alive) continue;
      for (let j = 0; j < holes.length; j++) {
        if (i === j) continue;
        const b = holes[j];
        if (!b.alive || b.spawnProtect > 0) continue;
        if (a.radius >= b.radius * 1.15) {
          const d = Math.hypot(a.x - b.x, a.z - b.z);
          if (d < a.radius * 0.7) {
            const gain = Math.max(15, Math.round(b.score * 0.4));
            const res = a.addScore(gain, false);
            a.spawnBurst(b.skin.rimColor || '#facc15', 10);
            if (res.leveledUp) a.triggerSizeUp();
            if (a.isPlayer) {
              if (VC.Audio) { VC.Audio.playEatHole(); VC.Audio.vibrate(60); }
              shake = Math.max(shake, 1.0);
              emitFeedback({ type: 'kill', text: 'NUỐT ĐỐI THỦ! +' + gain });
              if (res.leveledUp) emitFeedback({ type: 'sizeup', text: 'SIZE UP! Lv ' + res.newLevel, level: res.newLevel });
            }
            handleHoleEliminated(b);
          }
        }
      }
    }
  }

  function handleHoleEliminated(b) {
    b.alive = false;
    b.group.visible = false;
    if (b.isPlayer) {
      if (currentMode === 'classic') {
        respawnTimer = 3.0;
        lastRespawnInt = 3;
        emitState('RESPAWNING', { seconds: 3 });
        if (callbacks.onRespawnTick) callbacks.onRespawnTick(3);
      } else {
        finishMatch(false);
      }
    } else if (currentMode === 'classic') {
      b.respawnTimer = 3.0;
    }
  }

  function updateRespawns(dt) {
    const wh = getWorldHalf();
    for (let i = 0; i < holes.length; i++) {
      const h = holes[i];
      if (!h.isPlayer && !h.alive && currentMode === 'classic' && h.respawnTimer > 0) {
        h.respawnTimer -= dt;
        if (h.respawnTimer <= 0) {
          const pos = VC.Holes.findSafeRespawn(holes, wh, h.radius * 0.85);
          h.x = pos.x; h.z = pos.z;
          h.setScore(Math.floor(h.score * 0.75));
          h.alive = true;
          h.spawnProtect = 1.6;
        }
      }
    }
    if (state === 'RESPAWNING' && player) {
      respawnTimer -= dt;
      const sec = Math.max(0, Math.ceil(respawnTimer));
      if (sec !== lastRespawnInt && sec > 0) {
        lastRespawnInt = sec;
        if (callbacks.onRespawnTick) callbacks.onRespawnTick(sec);
      }
      if (respawnTimer <= 0) {
        const pos = VC.Holes.findSafeRespawn(holes, wh, player.radius * 0.85);
        player.x = pos.x; player.z = pos.z;
        player.setScore(Math.floor(player.score * 0.75));
        player.alive = true;
        player.spawnProtect = 1.8;
        camX = player.x; camZ = player.z;
        emitState('PLAYING', { resumed: true });
      }
    }
  }

  function updateSafeZone(dt) {
    if (!safeZone.active) return;
    const shrinkSpd = Math.max(1.9, getWorldHalf() / 115);
    safeZone.radius = Math.max(safeZone.minRadius, safeZone.radius - dt * shrinkSpd);
    if (safeZone.mesh) safeZone.mesh.scale.setScalar(safeZone.radius);
    if (safeZone.wall) safeZone.wall.scale.set(safeZone.radius, 1, safeZone.radius);

    for (let i = 0; i < holes.length; i++) {
      const h = holes[i];
      if (!h.alive) continue;
      const dist = Math.hypot(h.x, h.z);
      if (dist > safeZone.radius) {
        const drain = (18 + h.score * 0.14) * dt;
        h.score = Math.max(0, h.score - drain);
        if (h.score <= 0.1) handleHoleEliminated(h);
        else h.setScore(h.score);
      }
    }
  }

  function getSortedLeaderboard() {
    return holes.slice().sort((a, b) => {
      if (currentMode === 'royale' && a.alive !== b.alive) return a.alive ? -1 : 1;
      return b.score - a.score;
    });
  }

  function finishMatch(forcedWin) {
    if (state === 'GAME_OVER') return;
    const sorted = getSortedLeaderboard();
    const rank = player ? (sorted.findIndex((h) => h === player) + 1) : sorted.length;
    const stats = world && typeof world.getStats === 'function' ? world.getStats() : { total: 1, eaten: 0, percent: 0 };
    let isWin = !!forcedWin;
    if (currentMode === 'classic') isWin = rank === 1;
    else if (currentMode === 'royale') isWin = !!(player && player.alive && holes.filter((h) => h.alive).length <= 1);
    else if (currentMode === 'solo') isWin = stats.percent >= 100;

    const score = player ? Math.floor(player.score) : 0;
    const coinsEarned = Math.max(10, Math.floor(score * 0.35) + (isWin ? 80 : rank <= 3 ? 35 : 10));
    const summary = {
      mode: currentMode, map: activeMapId, rank, totalPlayers: holes.length,
      score, isWin, eatenCount: player ? player.eatenCount : 0,
      carsEaten: player ? player.carsEaten : 0,
      maxLevel: player ? player.maxLevel : 1,
      maxRadius: player ? Number(player.maxRadius.toFixed(1)) : 2.2,
      clearPercent: Math.round(stats.percent || 0),
      coinsEarned
    };
    if (VC.Config && VC.Config.Storage && typeof VC.Config.Storage.recordMatch === 'function') {
      VC.Config.Storage.recordMatch(summary);
    }
    if (VC.Audio) VC.Audio.playGameOver(isWin);
    emitState('GAME_OVER', summary);
    if (callbacks.onGameOver) callbacks.onGameOver(summary);
  }

  function applyPlayerInput() {
    if (!player || !player.alive) return;
    let dx = 0, dz = 0;
    if (keys['KeyW'] || keys['ArrowUp']) dz -= 1;
    if (keys['KeyS'] || keys['ArrowDown']) dz += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) dx -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) dx += 1;
    if (dx !== 0 || dz !== 0) {
      const l = Math.hypot(dx, dz);
      player.dirX = dx / l; player.dirZ = dz / l;
    } else if (touchJoy.active) {
      player.dirX = touchJoy.dx; player.dirZ = touchJoy.dz;
    } else if (pointer.active) {
      player.dirX = pointer.dx; player.dirZ = pointer.dz;
    } else {
      player.dirX = 0; player.dirZ = 0;
    }
  }

  function buildHudPayload() {
    const sorted = getSortedLeaderboard();
    const top5 = sorted.slice(0, 5).map((h, i) => ({
      rank: i + 1, id: h.id, name: h.name, score: Math.floor(h.score), isPlayer: h.isPlayer, alive: h.alive
    }));
    const playerIdx = player ? sorted.findIndex((h) => h === player) : -1;
    const playerRow = playerIdx >= 0 ? {
      rank: playerIdx + 1, id: player.id, name: player.name, score: Math.floor(player.score), isPlayer: true, alive: player.alive
    } : null;

    const levels = (VC.Config && VC.Config.LEVELS) || [{ minScore: 0 }, { minScore: 25 }];
    const lv = player ? player.level : 1;
    const curMin = levels[lv - 1] ? levels[lv - 1].minScore : 0;
    const nextMin = levels[lv] ? levels[lv].minScore : curMin;
    const xpPct = nextMin > curMin && player ? Math.min(100, Math.max(0, ((player.score - curMin) / (nextMin - curMin)) * 100)) : 100;
    const stats = world && typeof world.getStats === 'function' ? world.getStats() : { total: 1, eaten: 0, percent: 0 };

    return {
      mode: currentMode, state,
      timeLeft: Math.max(0, Math.ceil(matchTimer)),
      aliveCount: holes.filter((h) => h.alive).length,
      totalCount: holes.length,
      clearPercent: Math.round(stats.percent || 0),
      level: lv, xpPercent: xpPct,
      score: player ? Math.floor(player.score) : 0,
      radius: player ? player.radius : 2.2,
      leaderboard: top5,
      playerRow,
      minimap: getMinimapData(),
      joystick: { active: touchJoy.active, startX: touchJoy.startX, startY: touchJoy.startY, curX: touchJoy.curX, curY: touchJoy.curY }
    };
  }

  function getMinimapData() {
    const wh = getWorldHalf();
    const pr = player ? player.radius : 2.2;
    return {
      worldHalf: wh,
      player: player ? { x: player.x, z: player.z, radius: player.radius, alive: player.alive } : null,
      holes: holes.filter((h) => h.alive).map((h) => ({
        x: h.x, z: h.z, radius: h.radius, isPlayer: h.isPlayer,
        isLarger: !h.isPlayer && h.radius >= pr * 1.15,
        isSmaller: !h.isPlayer && pr >= h.radius * 1.15
      })),
      safeZone: { active: safeZone.active, radius: safeZone.radius, maxRadius: safeZone.maxRadius }
    };
  }

  function updateCamera(dt) {
    if (!camera) return;
    if (state === 'MENU') {
      const ang = elapsed * 0.12;
      const r = 66;
      camera.position.set(Math.cos(ang) * r, 40, Math.sin(ang) * r);
      camera.lookAt(0, 0, 0);
      if (scene && scene.fog) { scene.fog.near = 135; scene.fog.far = 360; }
      return;
    }
    const tx = player ? player.x : 0;
    const tz = player ? player.z : 0;
    camX += (tx - camX) * Math.min(1, dt * 8);
    camZ += (tz - camZ) * Math.min(1, dt * 8);
    const targetH = 18 + (player ? player.radius : 2.2) * 3.8;
    camHeight += (targetH - camHeight) * 0.05;
    if (scene && scene.fog) {
      scene.fog.near = Math.max(165, camHeight * 4.2);
      scene.fog.far = Math.max(420, camHeight * 9.0);
    }
    let sx = 0, sy = 0;
    if (shake > 0.01) {
      sx = (Math.random() - 0.5) * shake * 1.8;
      sy = (Math.random() - 0.5) * shake * 1.4;
      shake = Math.max(0, shake - dt * 3.5);
    }
    camera.position.set(camX + sx, camHeight + sy, camZ + camHeight * 0.84);
    camera.lookAt(camX, 0, camZ);
  }

  function tick(ts) {
    rafId = requestAnimationFrame(tick);
    const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;
    elapsed += dt;
    const wh = getWorldHalf();

    if (state === 'MENU') {
      for (let i = 0; i < holes.length; i++) {
        holes[i].updateAI(dt, holes, world, null);
        holes[i].move(dt, wh);
        checkSwallowProps(holes[i]);
        holes[i].update(dt, elapsed);
      }
      updateFallingProps(dt);
      if (world && typeof world.update === 'function') world.update(dt, 0, 0, isMobile ? 115 : 155);
    } else if (state === 'PLAYING' || state === 'RESPAWNING') {
      if (countdown > 0) {
        countdown -= dt;
        const cInt = Math.ceil(countdown);
        if (cInt !== lastCountdownInt && cInt > 0) {
          lastCountdownInt = cInt;
          if (VC.Audio) VC.Audio.playTick(false);
          emitFeedback({ type: 'countdown', text: String(cInt) });
        }
        if (countdown <= 0) {
          if (VC.Audio) VC.Audio.playGo();
          emitFeedback({ type: 'countdown', text: 'GO!' });
        }
        for (let i = 0; i < holes.length; i++) holes[i].update(dt, elapsed);
      } else {
        if (currentMode !== 'royale') {
          matchTimer -= dt;
          const sec = Math.ceil(matchTimer);
          if (sec <= 15 && sec > 0 && sec !== lastUrgentSec) {
            lastUrgentSec = sec;
            if (VC.Audio) VC.Audio.playTick(true);
          }
          if (matchTimer <= 0) { matchTimer = 0; finishMatch(false); }
        } else {
          updateSafeZone(dt);
        }

        // 20-second periodic prop replenish wave
        replenishTimer -= dt;
        if (replenishTimer <= 0) {
          replenishTimer = 20;
          if (world && typeof world.spawnReplenishWave === 'function') {
            world.spawnReplenishWave(400, holes);
            emitFeedback({ type: 'replenish', text: '✨ Đồ vật mới xuất hiện!' });
            if (VC.Audio) VC.Audio.playTick(false);
          }
        }

        if (state === 'PLAYING') applyPlayerInput();
        const hasIce = !!(world && typeof world.isOnIce === 'function');
        for (let i = 0; i < holes.length; i++) {
          const h = holes[i];
          if (!h.alive) continue;
          if (h.isBot) h.updateAI(dt, holes, world, safeZone.active ? safeZone : null);
          h.move(dt, wh, hasIce && world.isOnIce(h.x, h.z));
          checkSwallowProps(h);
        }
        checkHoleVsHole();
        updateFallingProps(dt);
        updateRespawns(dt);

        // Crown for Top 1
        const sorted = getSortedLeaderboard();
        const topId = sorted[0] && sorted[0].score > 0 ? sorted[0].id : null;
        for (let i = 0; i < holes.length; i++) {
          holes[i].setTop1(holes[i].id === topId);
          holes[i].update(dt, elapsed);
        }

        // Mode end checks
        if (state === 'PLAYING') {
          if (currentMode === 'royale') {
            const alive = holes.filter((h) => h.alive);
            if (alive.length <= 1) finishMatch(alive[0] === player);
          } else if (currentMode === 'solo' && world && typeof world.getStats === 'function') {
            if (world.getStats().percent >= 100) finishMatch(true);
          }
        }
      }
      if (world && typeof world.update === 'function') world.update(dt, camX, camZ, isMobile ? camHeight * 1.45 + 32 : camHeight * 1.75 + 45);
      hudAccum += dt;
      if (hudAccum >= 0.10 && callbacks.onHudUpdate) {
        hudAccum = 0;
        callbacks.onHudUpdate(buildHudPayload());
      }
    } else if (state === 'GAME_OVER') {
      updateFallingProps(dt);
      for (let i = 0; i < holes.length; i++) holes[i].update(dt, elapsed);
    }

    updateCamera(dt);
    if (renderer && scene && camera) renderer.render(scene, camera);
  }

  function bindEvents() {
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    window.addEventListener('keydown', (e) => { keys[e.code] = true; });
    window.addEventListener('keyup', (e) => { keys[e.code] = false; });

    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const pt = toStageCoords(e.clientX, e.clientY);
      const { w, h } = getStageSize();
      const dx = pt.x - w * 0.5, dy = pt.y - h * 0.5;
      const d = Math.hypot(dx, dy);
      if (d > 8) {
        const s = Math.min(1, d / 70);
        pointer.active = true;
        pointer.dx = (dx / d) * s;
        pointer.dz = (dy / d) * s;
      } else {
        pointer.active = false;
      }
    });
    canvas.addEventListener('pointerleave', () => { pointer.active = false; });

    canvas.addEventListener('touchstart', (e) => {
      if (state !== 'PLAYING' || touchJoy.active || !e.changedTouches.length) return;
      const t = e.changedTouches[0];
      const pt = toStageCoords(t.clientX, t.clientY);
      touchJoy.active = true; touchJoy.id = t.identifier;
      touchJoy.startX = touchJoy.curX = pt.x;
      touchJoy.startY = touchJoy.curY = pt.y;
      touchJoy.dx = 0; touchJoy.dz = 0;
    }, { passive: true });

    canvas.addEventListener('touchmove', (e) => {
      if (!touchJoy.active) return;
      if (state === 'PLAYING' && e.cancelable) e.preventDefault();
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier === touchJoy.id) {
          const pt = toStageCoords(t.clientX, t.clientY);
          const dx = pt.x - touchJoy.startX, dy = pt.y - touchJoy.startY;
          const maxR = 48, fullR = 32, d = Math.hypot(dx, dy);
          const cl = Math.min(d, maxR);
          touchJoy.curX = touchJoy.startX + (d > 0 ? (dx / d) * cl : 0);
          touchJoy.curY = touchJoy.startY + (d > 0 ? (dy / d) * cl : 0);
          const mag = d > 4 ? Math.min(1, d / fullR) : 0;
          touchJoy.dx = d > 4 ? (dx / d) * mag : 0;
          touchJoy.dz = d > 4 ? (dy / d) * mag : 0;
          break;
        }
      }
    }, { passive: false });

    const endTouch = (e) => {
      if (!touchJoy.active) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === touchJoy.id) {
          touchJoy.active = false; touchJoy.id = null; touchJoy.dx = 0; touchJoy.dz = 0;
          break;
        }
      }
    };
    canvas.addEventListener('touchend', endTouch, { passive: true });
    canvas.addEventListener('touchcancel', endTouch, { passive: true });
  }

  function handleResize() {
    if (!canvas || !renderer || !camera) return;
    const { w, h } = getStageSize();
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }

  VC.Engine = {
    init(cvs, cbs) {
      canvas = cvs;
      callbacks = cbs || {};
      const st = VC.Config && VC.Config.Storage;
      const saved = st ? st.load() : null;
      if (saved) {
        currentSkin = saved.selectedSkin || currentSkin;
        playerName = saved.playerName || playerName;
        if (saved.selectedMap) currentMap = saved.selectedMap;
        if (VC.Audio) { VC.Audio.setEnabled(saved.sound !== false); VC.Audio.setVibrate(saved.vibrate !== false); }
      }
      if (st && typeof st.isAllMapsUnlocked === 'function' && st.isAllMapsUnlocked() && (!saved || !saved.selectedMap || saved.selectedMap === 'random')) {
        currentMap = 'random';
      }
      activeMapId = resolveConcreteMap(currentMap);
      isMobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent || '') || window.innerWidth < 900 || window.innerHeight < 550;
      renderer = new THREE.WebGLRenderer({ canvas, antialias: !isMobile, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.15 : 1.5));
      renderer.outputEncoding = THREE.sRGBEncoding;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 0.90;
      renderer.shadowMap.enabled = !isMobile;
      if (!isMobile) renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      scene = new THREE.Scene();
      const { w, h } = getStageSize();
      camera = new THREE.PerspectiveCamera(50, w / h, 0.5, 650);
      handleResize();
      bindEvents();
      rebuildWorld(activeMapId);
      spawnMenuBots();
      emitState('MENU');
      lastTs = 0;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(tick);
    },
    setMap(mapId) {
      if (!mapId) return;
      currentMap = mapId;
      const nextConcrete = resolveConcreteMap(mapId, activeMapId);
      if (state === 'MENU' && nextConcrete !== activeMapId) { rebuildWorld(nextConcrete); spawnMenuBots(); }
      else activeMapId = nextConcrete;
    },
    setMode(modeId) { if (modeId) currentMode = modeId; },
    setSkin(skinId) {
      if (!skinId) return;
      currentSkin = skinId;
      if (player) player.setSkin(skinId);
    },
    setPlayerName(name) {
      playerName = (name || 'Player').trim() || 'Player';
      if (player) player.setName(playerName);
    },
    startMatch(opts) {
      const st = VC.Config && VC.Config.Storage;
      const allUnlocked = !!(st && typeof st.isAllMapsUnlocked === 'function' && st.isAllMapsUnlocked());
      let rolledRandom = false;
      if (opts) {
        if (opts.mode) currentMode = opts.mode;
        if (opts.skin || opts.skinId) currentSkin = opts.skin || opts.skinId;
        if (opts.playerName) playerName = opts.playerName;
      }
      const reqMap = opts && opts.map;
      const explicitMap = !!(opts && opts.explicitMap);
      if (reqMap === 'random' || (!reqMap && currentMap === 'random') || (allUnlocked && !explicitMap && (!reqMap || reqMap === 'random'))) {
        currentMap = 'random';
        activeMapId = resolveConcreteMap('random', activeMapId);
        rolledRandom = true;
      } else if (reqMap) {
        currentMap = reqMap;
        activeMapId = resolveConcreteMap(reqMap);
      } else {
        activeMapId = resolveConcreteMap(currentMap);
      }
      if (VC.Audio) VC.Audio.init();
      rebuildWorld(activeMapId);
      clearHoles();
      disposeZone();
      const wh = getWorldHalf();
      const botCount = currentMode === 'solo' ? 0 : 12;
      const total = botCount + 1;
      const ringR = currentMode === 'solo' ? 0 : Math.min(wh - 50, wh * 0.62);

      for (let i = 0; i < total; i++) {
        const isP = i === 0;
        const a = (i / total) * Math.PI * 2 + Math.random() * 0.25;
        const sx = isP && currentMode === 'solo' ? (-wh + 38) : Math.cos(a) * ringR;
        const sz = isP && currentMode === 'solo' ? (-wh + 38) : Math.sin(a) * ringR;
        const h = new VC.Holes.HoleEntity(scene, {
          id: isP ? 'player' : 'bot_' + i,
          name: isP ? playerName : pickBotName(i - 1),
          isPlayer: isP, isBot: !isP,
          skinId: isP ? currentSkin : pickBotSkin(i - 1),
          x: sx, z: sz, score: 0
        });
        holes.push(h);
        if (isP) player = h;
      }
      if (currentMode === 'royale') initZone();
      matchTimer = (VC.Config && VC.Config.MODES && VC.Config.MODES[currentMode] && VC.Config.MODES[currentMode].duration) || 120;
      replenishTimer = 20;
      countdown = 3.0; lastCountdownInt = -1; lastUrgentSec = -1;
      camX = player.x; camZ = player.z; camHeight = 32; shake = 0;
      emitState('PLAYING', { mode: currentMode, map: activeMapId });
      if (rolledRandom) {
        const mapCfg = (VC.Config && VC.Config.MAPS && VC.Config.MAPS[activeMapId]) || { icon: '', name: activeMapId };
        emitFeedback({ type: 'replenish', text: '🗺️ ' + (mapCfg.icon ? mapCfg.icon + ' ' : '') + (mapCfg.name || activeMapId) });
      }
      if (callbacks.onHudUpdate) callbacks.onHudUpdate(buildHudPayload());
    },
    returnToMenu() {
      disposeZone();
      rebuildWorld(resolveConcreteMap(currentMap, activeMapId));
      spawnMenuBots();
      emitState('MENU');
    },
    setSound(on) { if (VC.Audio) VC.Audio.setEnabled(on); },
    setVibrate(on) { if (VC.Audio) VC.Audio.setVibrate(on); },
    getState() { return state; },
    getActiveMapId() { return activeMapId; },
    getMinimapData,
    getPerfStats() { return renderer ? { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, isMobile } : { calls: 0, triangles: 0, isMobile }; }
  };
})();
