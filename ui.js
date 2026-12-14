// Pixel Swarm UI: HUD, start screen, game-over screen (canvas drawn, neon style).
(function () {
  var FONT = 'bold {s}px "Courier New", monospace';
  function font(s) { return FONT.replace('{s}', Math.round(s)); }
  function neon(ctx, text, x, y, size, color, blur) {
    ctx.font = font(size); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.shadowColor = color; ctx.shadowBlur = blur || 18; ctx.fillStyle = color;
    ctx.fillText(text, x, y); ctx.shadowBlur = 0;
  }
  function dim(ctx, w, h, a) { ctx.fillStyle = 'rgba(4,2,16,' + a + ')'; ctx.fillRect(0, 0, w, h); }
  function pulse(t, s) { return 0.5 + 0.5 * Math.sin(t * s); }

  var UI = {
    drawHud: function (ctx, w, h, score, best, wave) {
      ctx.save();
      var s = Math.max(14, Math.min(w, h) * 0.04);
      ctx.font = font(s); ctx.textBaseline = 'top';
      ctx.shadowColor = '#0ff'; ctx.shadowBlur = 10; ctx.fillStyle = '#7ff';
      ctx.textAlign = 'left'; ctx.fillText('SCORE ' + score, 12, 10);
      ctx.shadowColor = '#f0f'; ctx.fillStyle = '#f9f';
      ctx.textAlign = 'right'; ctx.fillText('BEST ' + Math.max(best, score), w - 12, 10);
      if (wave != null) {
        ctx.shadowColor = '#ff0'; ctx.fillStyle = '#ff9'; ctx.textAlign = 'center';
        ctx.fillText('WAVE ' + wave, w / 2, 10);
      }
      ctx.restore();
    },
    drawStart: function (ctx, w, h, t) {
      ctx.save(); dim(ctx, w, h, 0.65);
      var u = Math.min(w, h);
      neon(ctx, 'PIXEL', w / 2, h * 0.28, u * 0.13, '#0ff', 24);
      neon(ctx, 'SWARM', w / 2, h * 0.28 + u * 0.14, u * 0.13, '#f0f', 24);
      neon(ctx, 'Lead the swarm. Collect sparks. Dodge hunters.', w / 2, h * 0.58, Math.min(Math.max(12, u * 0.035), w / 30), '#bbf', 6);
      neon(ctx, 'Mouse / touch / arrow keys to steer', w / 2, h * 0.63, Math.max(12, u * 0.03), '#88c', 4);
      ctx.globalAlpha = 0.4 + 0.6 * pulse(t, 4);
      neon(ctx, 'TAP OR PRESS SPACE TO START', w / 2, h * 0.75, Math.max(14, u * 0.045), '#ff0', 14);
      ctx.globalAlpha = 1;
      neon(ctx, 'BEST ' + FX.best(), w / 2, h * 0.85, Math.max(12, u * 0.04), '#f9f', 10);
      ctx.restore();
    },
    drawOver: function (ctx, w, h, score, best, t, isNew) {
      ctx.save(); dim(ctx, w, h, 0.72);
      var u = Math.min(w, h);
      neon(ctx, 'GAME OVER', w / 2, h * 0.28, u * 0.11, '#f35', 26);
      neon(ctx, 'SCORE ' + score, w / 2, h * 0.46, u * 0.07, '#0ff', 16);
      neon(ctx, (isNew ? 'NEW BEST ' : 'BEST ') + best, w / 2, h * 0.56, u * 0.055, isNew ? '#ff0' : '#f9f', 14);
      ctx.globalAlpha = 0.4 + 0.6 * pulse(t, 4);
      neon(ctx, 'TAP OR PRESS SPACE TO RESTART', w / 2, h * 0.72, Math.max(14, u * 0.04), '#ff0', 14);
      ctx.restore();
    }
  };
  window.UI = UI;
})();
