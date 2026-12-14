// Pixel Swarm game: core loop, swarm flocking, sparks, hunters and waves.
// Uses FX (fx.js) for particles, shake and sound, and UI (ui.js) for HUD and screens.
(function () {
  'use strict';
  var canvas = document.getElementById('c');
  var ctx = canvas.getContext('2d');

  var G = {
    state: 'start', // 'start' | 'playing' | 'over'
    w: 0, h: 0, time: 0, runTime: 0,
    score: 0, best: FX.best(), newBest: false,
    wave: 1, waveTimer: 0, spawnTimer: 0, banner: 0,
    leader: { x: 0, y: 0, vx: 0, vy: 0, r: 11, safe: 0 },
    followers: [], sparks: [], hunters: []
  };
  window.Game = G;

  var WAVE_SECONDS = 20, MAX_SPEED = 330, ACCEL = 1500;
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  var dist = function (ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); };

  // ---------- canvas ----------
  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    G.w = innerWidth; G.h = innerHeight;
    canvas.width = G.w * dpr; canvas.height = G.h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  addEventListener('resize', resize);
  resize();

  // ---------- input ----------
  var input = { tx: null, ty: null, keys: {} };
  function setTarget(e) { input.tx = e.clientX; input.ty = e.clientY; }
  canvas.addEventListener('pointerdown', function (e) {
    setTarget(e);
    if (G.state !== 'playing') begin();
  });
  canvas.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'mouse' || e.buttons) setTarget(e);
  });
  canvas.addEventListener('pointerup', function (e) { if (e.pointerType !== 'mouse') input.tx = null; });
  addEventListener('keydown', function (e) {
    if (e.key.indexOf('Arrow') === 0 || 'wasdWASD'.indexOf(e.key) >= 0) {
      input.keys[e.key.toLowerCase()] = true; input.tx = null; e.preventDefault();
    }
    if ((e.key === ' ' || e.key === 'Enter') && G.state !== 'playing') { e.preventDefault(); begin(); }
    if (e.key === 'm' || e.key === 'M') { G.muted = !G.muted; FX.mute(G.muted); }
  });
  addEventListener('keyup', function (e) { delete input.keys[e.key.toLowerCase()]; });

  // ---------- world ----------
  function spawnSpark() {
    G.sparks.push({ x: rnd(40, G.w - 40), y: rnd(60, G.h - 40), r: 6, t: rnd(0, 6) });
  }
  function addFollower() {
    var L = G.leader;
    G.followers.push({ x: L.x + rnd(-12, 12), y: L.y + rnd(-12, 12), vx: 0, vy: 0, r: 4 });
  }
  function spawnHunter() {
    var side = Math.floor(Math.random() * 4), x, y;
    if (side === 0) { x = -20; y = rnd(0, G.h); }
    else if (side === 1) { x = G.w + 20; y = rnd(0, G.h); }
    else if (side === 2) { x = rnd(0, G.w); y = -20; }
    else { x = rnd(0, G.w); y = G.h + 20; }
    var speed = 95 + G.wave * 14 + rnd(-10, 10);
    G.hunters.push({ x: x, y: y, vx: 0, vy: 0, r: 10, speed: Math.min(speed, 260), fleeing: 0, spin: rnd(0, 6) });
  }

  function reset() {
    var L = G.leader;
    L.x = G.w / 2; L.y = G.h / 2; L.vx = L.vy = 0; L.safe = 1.5;
    G.followers.length = 0; G.sparks.length = 0; G.hunters.length = 0;
    G.score = 0; G.runTime = 0; G.wave = 1; G.waveTimer = 0; G.spawnTimer = 1.5; G.banner = 1.5;
    G.newBest = false; G.best = FX.best();
    for (var i = 0; i < 5; i++) addFollower();
    for (var j = 0; j < 4; j++) spawnSpark();
  }
  function begin() {
    FX.unlock(); reset(); G.state = 'playing'; FX.sfx('start');
  }
  function gameOver() {
    G.state = 'over';
    G.newBest = FX.submit(G.score);
    G.best = FX.best();
    FX.burst(G.leader.x, G.leader.y, '#f35', 60, 320); FX.shake(18); FX.sfx('over');
  }

  // ---------- update ----------
  function updateLeader(dt) {
    var L = G.leader, ax = 0, ay = 0, K = input.keys;
    if (input.tx !== null) {
      var dx = input.tx - L.x, dy = input.ty - L.y, d = Math.hypot(dx, dy);
      if (d > 6) { var k = Math.min(1, d / 120); ax = dx / d * k; ay = dy / d * k; }
    }
    if (K.arrowleft || K.a) ax -= 1; if (K.arrowright || K.d) ax += 1;
    if (K.arrowup || K.w) ay -= 1; if (K.arrowdown || K.s) ay += 1;
    L.vx += ax * ACCEL * dt; L.vy += ay * ACCEL * dt;
    var damp = Math.exp(-4 * dt); L.vx *= damp; L.vy *= damp;
    var sp = Math.hypot(L.vx, L.vy);
    if (sp > MAX_SPEED) { L.vx *= MAX_SPEED / sp; L.vy *= MAX_SPEED / sp; }
    L.x = Math.max(L.r, Math.min(G.w - L.r, L.x + L.vx * dt));
    L.y = Math.max(L.r, Math.min(G.h - L.r, L.y + L.vy * dt));
    L.safe = Math.max(0, L.safe - dt);
  }

  function updateFollowers(dt) {
    var L = G.leader, F = G.followers, n = F.length;
    for (var i = 0; i < n; i++) {
      var f = F[i], fx = 0, fy = 0;
      var dx = L.x - f.x, dy = L.y - f.y, d = Math.hypot(dx, dy) || 1;
      var halo = 30 + Math.sqrt(n) * 4;
      var pull = d > halo ? Math.min(d - halo, 200) * 6 : 0;
      fx += dx / d * pull; fy += dy / d * pull;
      var avx = 0, avy = 0, cnt = 0;
      for (var j = 0; j < n; j++) {
        if (i === j) continue;
        var o = F[j], ox = f.x - o.x, oy = f.y - o.y, od = Math.hypot(ox, oy);
        if (od < 14 && od > 0.01) { fx += ox / od * (14 - od) * 40; fy += oy / od * (14 - od) * 40; }
        if (od < 60) { avx += o.vx; avy += o.vy; cnt++; }
      }
      if (cnt) { fx += (avx / cnt - f.vx) * 3; fy += (avy / cnt - f.vy) * 3; }
      fx += L.vx * 2; fy += L.vy * 2;
      f.vx += fx * dt; f.vy += fy * dt;
      var dm = Math.exp(-3 * dt); f.vx *= dm; f.vy *= dm;
      var s = Math.hypot(f.vx, f.vy), mx = MAX_SPEED * 1.25;
      if (s > mx) { f.vx *= mx / s; f.vy *= mx / s; }
      f.x += f.vx * dt; f.y += f.vy * dt;
    }
  }

  function updateHunters(dt) {
    var L = G.leader;
    for (var i = G.hunters.length - 1; i >= 0; i--) {
      var h = G.hunters[i];
      h.spin += dt * 4;
      var tx, ty;
      if (h.fleeing > 0) {
        // after eating, run away from the leader and leave the screen
        h.fleeing -= dt;
        tx = h.x + (h.x - L.x); ty = h.y + (h.y - L.y);
        if (h.x < -40 || h.x > G.w + 40 || h.y < -40 || h.y > G.h + 40) { G.hunters.splice(i, 1); continue; }
      } else {
        // chase the closest follower, or the leader when the swarm is gone
        var best = null, bd = Infinity;
        for (var j = 0; j < G.followers.length; j++) {
          var f = G.followers[j], fd = dist(h.x, h.y, f.x, f.y);
          if (fd < bd) { bd = fd; best = f; }
        }
        if (!best) best = L;
        tx = best.x; ty = best.y;
      }
      var dx = tx - h.x, dy = ty - h.y, d = Math.hypot(dx, dy) || 1;
      var speed = h.fleeing > 0 ? h.speed * 1.4 : h.speed;
      h.vx += (dx / d * speed - h.vx) * Math.min(1, dt * 3);
      h.vy += (dy / d * speed - h.vy) * Math.min(1, dt * 3);
      h.x += h.vx * dt; h.y += h.vy * dt;
      if (h.fleeing > 0) continue;

      // hunter eats a follower
      for (var k = G.followers.length - 1; k >= 0; k--) {
        var fo = G.followers[k];
        if (dist(h.x, h.y, fo.x, fo.y) < h.r + fo.r) {
          G.followers.splice(k, 1);
          FX.burst(fo.x, fo.y, '#f35', 16, 180); FX.shake(5); FX.sfx('hit');
          h.fleeing = 2.5;
          break;
        }
      }
      // hunter hits the leader
      if (h.fleeing <= 0 && L.safe <= 0 && dist(h.x, h.y, L.x, L.y) < h.r + L.r) {
        if (G.followers.length === 0) { gameOver(); return; }
        var lose = Math.min(G.followers.length, 4);
        for (var m = 0; m < lose; m++) {
          var gone = G.followers.pop();
          FX.burst(gone.x, gone.y, '#f35', 8, 160);
        }
        FX.shake(12); FX.sfx('hit');
        L.safe = 1.2; h.fleeing = 2.5;
      }
    }
  }

  function update(dt) {
    G.time += dt;
    FX.update(dt);
    if (G.state !== 'playing') return;
    G.runTime += dt;
    var L = G.leader;
    updateLeader(dt);
    updateFollowers(dt);

    // sparks
    for (var i = G.sparks.length - 1; i >= 0; i--) {
      var s = G.sparks[i];
      if (dist(s.x, s.y, L.x, L.y) < s.r + L.r + 4) {
        G.sparks.splice(i, 1);
        addFollower(); addFollower();
        G.score += 10 * G.wave;
        FX.burst(s.x, s.y, '#ffe46b', 18, 200); FX.sfx('pickup');
      }
    }
    while (G.sparks.length < 4) spawnSpark();

    // waves
    G.waveTimer += dt;
    if (G.waveTimer >= WAVE_SECONDS) {
      G.waveTimer = 0; G.wave++; G.banner = 1.8; FX.sfx('wave');
      G.score += 50 * G.wave;
    }
    G.banner = Math.max(0, G.banner - dt);
    var maxHunters = 1 + G.wave;
    G.spawnTimer -= dt;
    if (G.spawnTimer <= 0 && G.hunters.length < maxHunters) {
      spawnHunter();
      G.spawnTimer = Math.max(0.8, 3.2 - G.wave * 0.3);
    }
    updateHunters(dt);
  }

  // ---------- draw ----------
  function drawHunter(h) {
    ctx.save();
    ctx.translate(h.x, h.y); ctx.rotate(h.spin);
    ctx.shadowColor = '#f35'; ctx.shadowBlur = 16;
    ctx.strokeStyle = h.fleeing > 0 ? '#f9a' : '#f35'; ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (var i = 0; i < 4; i++) {
      var a = i * Math.PI / 2;
      ctx.lineTo(Math.cos(a) * h.r * 1.3, Math.sin(a) * h.r * 1.3);
      ctx.lineTo(Math.cos(a + Math.PI / 4) * h.r * 0.55, Math.sin(a + Math.PI / 4) * h.r * 0.55);
    }
    ctx.closePath(); ctx.stroke();
    ctx.fillStyle = '#f35'; ctx.fillRect(-2, -2, 4, 4);
    ctx.restore();
  }

  function draw() {
    ctx.fillStyle = '#05060f'; ctx.fillRect(0, 0, G.w, G.h);
    FX.drawBack(ctx);
    FX.grid(ctx, G.w, G.h, G.time);

    for (var i = 0; i < G.sparks.length; i++) {
      var s = G.sparks[i], p = 1 + Math.sin(G.time * 5 + s.t) * 0.25;
      ctx.fillStyle = '#ffe46b'; ctx.shadowColor = '#ffd23a'; ctx.shadowBlur = 14;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r * p, 0, 6.2832); ctx.fill();
    }
    ctx.shadowBlur = 8; ctx.shadowColor = '#5cf'; ctx.fillStyle = '#8ef';
    for (var j = 0; j < G.followers.length; j++) {
      var f = G.followers[j];
      ctx.fillRect(f.x - f.r, f.y - f.r, f.r * 2, f.r * 2);
    }
    ctx.shadowBlur = 0;
    for (var k = 0; k < G.hunters.length; k++) drawHunter(G.hunters[k]);

    var L = G.leader;
    if (G.state !== 'start' && (L.safe <= 0 || Math.floor(G.time * 12) % 2 === 0)) {
      FX.glow(ctx, L.x, L.y, L.r, '#0ff');
    }
    FX.drawFront(ctx);

    if (G.state === 'playing') {
      UI.drawHud(ctx, G.w, G.h, G.score, G.best, G.wave);
      var u = Math.max(12, Math.min(G.w, G.h) * 0.03);
      ctx.save();
      ctx.font = 'bold ' + Math.round(u) + 'px "Courier New", monospace';
      ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
      ctx.shadowColor = '#0ff'; ctx.shadowBlur = 8; ctx.fillStyle = '#8ef';
      ctx.fillText('SWARM ' + G.followers.length, 12, G.h - 10);
      if (G.banner > 0) {
        ctx.globalAlpha = Math.min(1, G.banner);
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = 'bold ' + Math.round(Math.min(G.w, G.h) * 0.09) + 'px "Courier New", monospace';
        ctx.shadowColor = '#ff0'; ctx.shadowBlur = 20; ctx.fillStyle = '#ff9';
        ctx.fillText('WAVE ' + G.wave, G.w / 2, G.h * 0.4);
      }
      ctx.restore();
    } else if (G.state === 'start') {
      UI.drawStart(ctx, G.w, G.h, G.time);
    } else {
      UI.drawOver(ctx, G.w, G.h, G.score, G.best, G.time, G.newBest);
    }
  }

  // ---------- fixed-timestep loop ----------
  var STEP = 1 / 60, last = performance.now(), acc = 0;
  function frame(now) {
    acc += Math.min(0.25, (now - last) / 1000); last = now;
    while (acc >= STEP) { update(STEP); acc -= STEP; }
    draw();
    requestAnimationFrame(frame);
  }
  reset();
  G.state = 'start';
  requestAnimationFrame(frame);
})();
