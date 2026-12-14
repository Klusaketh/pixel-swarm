// Pixel Swarm FX: particles, screen shake, neon helpers, Web Audio sfx, best score.
(function () {
  var parts = [], shakeMag = 0, actx = null, muted = false;
  var KEY = 'pixelSwarmBest';

  function audio() {
    if (!actx) {
      try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { actx = null; }
    }
    if (actx && actx.state === 'suspended') actx.resume();
    return actx;
  }
  function tone(f0, f1, dur, type, vol, delay) {
    var a = audio(); if (!a || muted) return;
    var t = a.currentTime + (delay || 0);
    var o = a.createOscillator(), g = a.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol || 0.08, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(a.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol) {
    var a = audio(); if (!a || muted) return;
    var n = Math.floor(a.sampleRate * dur), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    var s = a.createBufferSource(), g = a.createGain();
    s.buffer = b; g.gain.value = vol || 0.1; s.connect(g); g.connect(a.destination); s.start();
  }

  var FX = {
    burst: function (x, y, color, n, speed) {
      n = n || 14; speed = speed || 160;
      for (var i = 0; i < n; i++) {
        var a = Math.random() * 6.2832, s = speed * (0.3 + Math.random() * 0.7);
        parts.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
          life: 0.4 + Math.random() * 0.4, max: 0.8, size: 1.5 + Math.random() * 2.5, color: color || '#0ff' });
      }
      if (parts.length > 600) parts.splice(0, parts.length - 600);
    },
    shake: function (m) { shakeMag = Math.max(shakeMag, m || 8); },
    update: function (dt) {
      shakeMag = Math.max(0, shakeMag - dt * 40);
      for (var i = parts.length - 1; i >= 0; i--) {
        var p = parts[i];
        p.life -= dt;
        if (p.life <= 0) { parts.splice(i, 1); continue; }
        p.x += p.vx * dt; p.y += p.vy * dt;
        var d = Math.pow(0.04, dt); p.vx *= d; p.vy *= d;
      }
    },
    // Call before drawing the world (saves ctx; pair with drawFront).
    drawBack: function (ctx) {
      ctx.save();
      if (shakeMag > 0.1) ctx.translate((Math.random() - 0.5) * shakeMag * 2, (Math.random() - 0.5) * shakeMag * 2);
    },
    // Draws particles then restores ctx.
    drawFront: function (ctx) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i], k = Math.max(0, p.life / p.max);
        ctx.globalAlpha = Math.min(1, k * 1.5);
        ctx.shadowColor = p.color; ctx.shadowBlur = 10;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
      ctx.restore();
      ctx.restore();
    },
    glow: function (ctx, x, y, r, color) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      var g = ctx.createRadialGradient(x, y, 0, x, y, r * 3);
      g.addColorStop(0, color); g.addColorStop(0.3, color); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.35; ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, r * 3, 0, 6.2832); ctx.fill();
      ctx.globalAlpha = 1; ctx.shadowColor = color; ctx.shadowBlur = r * 2;
      ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fillStyle = '#fff'; ctx.fill();
      ctx.restore();
    },
    grid: function (ctx, w, h, t) {
      ctx.save();
      ctx.strokeStyle = 'rgba(80,60,255,0.12)'; ctx.lineWidth = 1;
      var s = 48, o = (t * 10) % s;
      ctx.beginPath();
      for (var x = -o; x < w; x += s) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
      for (var y = -o; y < h; y += s) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
      ctx.stroke(); ctx.restore();
    },
    sfx: function (name) {
      switch (name) {
        case 'pickup': tone(520, 1040, 0.12, 'square', 0.06); tone(780, 1560, 0.1, 'triangle', 0.05, 0.05); break;
        case 'hit': tone(220, 50, 0.25, 'sawtooth', 0.1); noise(0.15, 0.08); break;
        case 'start': tone(330, 330, 0.08, 'square', 0.06); tone(440, 440, 0.08, 'square', 0.06, 0.09); tone(660, 880, 0.18, 'square', 0.06, 0.18); break;
        case 'wave': tone(300, 900, 0.3, 'triangle', 0.08); break;
        case 'over': tone(440, 110, 0.7, 'sawtooth', 0.09); tone(330, 70, 0.8, 'square', 0.05, 0.15); noise(0.4, 0.06); break;
      }
    },
    unlock: function () { audio(); },
    mute: function (m) { muted = !!m; },
    best: function () { try { return parseInt(localStorage.getItem(KEY), 10) || 0; } catch (e) { return 0; } },
    // Returns true if score is a new best.
    submit: function (score) {
      if (score > FX.best()) { try { localStorage.setItem(KEY, String(score)); } catch (e) {} return true; }
      return false;
    }
  };
  window.FX = FX;
})();
