// Soccer Showdown — render. Draws the whole scene on one canvas: the
// scoreboard and clock, the marked pitch, the crowd, both teams, the ball
// with its shadow and height, and the title / goal / full-time overlays.
window.SS = window.SS || {};
SS.render = (function () {
  const cfg = SS.config;

  function drawPitch(ctx) {
    const p = cfg.pitch;
    // Mown stripes.
    const stripeW = p.w / 12;
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = i % 2 === 0 ? cfg.pitchLight : cfg.pitchDark;
      ctx.fillRect(p.x + i * stripeW, p.y, stripeW + 1, p.h);
    }
    // Border and markings.
    ctx.strokeStyle = cfg.lineColour;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(p.x, p.y, p.w, p.h);
    ctx.beginPath();
    ctx.moveTo(p.x + p.w / 2, p.y);
    ctx.lineTo(p.x + p.w / 2, p.y + p.h);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(p.x + p.w / 2, p.y + p.h / 2, 72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = cfg.lineColour;
    ctx.beginPath();
    ctx.arc(p.x + p.w / 2, p.y + p.h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    // Penalty boxes and six-yard boxes, both ends.
    for (const side of [0, 1]) {
      const x0 = side === 0 ? p.x : p.x + p.w;
      const dir = side === 0 ? 1 : -1;
      ctx.strokeRect(side === 0 ? x0 : x0 - 150, p.y + p.h / 2 - 130, 150, 260);
      ctx.strokeRect(side === 0 ? x0 : x0 - 62, p.y + p.h / 2 - 84, 62, 168);
      ctx.beginPath();
      ctx.arc(x0 + dir * 106, p.y + p.h / 2, 3.5, 0, Math.PI * 2);
      ctx.fill();
      // Penalty arc.
      ctx.beginPath();
      ctx.arc(x0 + dir * 106, p.y + p.h / 2, 62, side === 0 ? -Math.PI / 3 : Math.PI * 2 / 3, side === 0 ? Math.PI / 3 : Math.PI * 4 / 3);
      ctx.stroke();
      // Corner arcs.
      const cyTop = p.y;
      const cyBot = p.y + p.h;
      ctx.beginPath();
      ctx.arc(x0, cyTop, 14, side === 0 ? 0 : Math.PI / 2, side === 0 ? Math.PI / 2 : Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x0, cyBot, 14, side === 0 ? -Math.PI / 2 : Math.PI, side === 0 ? 0 : Math.PI * 3 / 2);
      ctx.stroke();
    }
  }

  function drawGoals(ctx) {
    const p = cfg.pitch;
    const cy = p.y + p.h / 2;
    for (const side of [0, 1]) {
      const x0 = side === 0 ? p.x : p.x + p.w;
      const dir = side === 0 ? -1 : 1;
      // Net: white frame with a mesh of faint lines.
      ctx.fillStyle = 'rgba(255,255,255,0.10)';
      ctx.fillRect(Math.min(x0, x0 + dir * cfg.goalDepth), cy - cfg.goalHalf, cfg.goalDepth, cfg.goalHalf * 2);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.strokeRect(Math.min(x0, x0 + dir * cfg.goalDepth), cy - cfg.goalHalf, cfg.goalDepth, cfg.goalHalf * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx <= cfg.goalDepth; gx += 8) {
        ctx.beginPath();
        ctx.moveTo(x0 + dir * gx, cy - cfg.goalHalf);
        ctx.lineTo(x0 + dir * gx, cy + cfg.goalHalf);
        ctx.stroke();
      }
      for (let gy = -cfg.goalHalf; gy <= cfg.goalHalf; gy += 12) {
        ctx.beginPath();
        ctx.moveTo(x0, cy + gy);
        ctx.lineTo(x0 + dir * cfg.goalDepth, cy + gy);
        ctx.stroke();
      }
      // Posts.
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x0, cy - cfg.goalHalf, 4, 0, Math.PI * 2);
      ctx.arc(x0, cy + cfg.goalHalf, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawCrowd(ctx, time, excitement) {
    const p = cfg.pitch;
    const cols = ['#ffd23e', '#ff8a5c', '#7ed957', '#5cb8ff', '#ff6b9d', '#ffffff'];
    ctx.save();
    for (let i = 0; i < 260; i++) {
      // Deterministic pseudo-random seats from the index alone.
      const seed = (i * 2654435761) % 1000 / 1000;
      const seed2 = (i * 40503) % 1000 / 1000;
      const side = i % 4;
      let x;
      let y;
      if (side === 0) { x = p.x + seed * p.w; y = p.y - 26 - seed2 * 22; }
      else if (side === 1) { x = p.x + seed * p.w; y = p.y + p.h + 8 + seed2 * 22; }
      else if (side === 2) { x = p.x - 24 - seed2 * 20; y = p.y + seed * p.h; }
      else { x = p.x + p.w + 6 + seed2 * 20; y = p.y + seed * p.h; }
      const jump = excitement > 0.5 ? Math.abs(Math.sin(time * 9 + i)) * 7 * excitement : 0;
      ctx.fillStyle = cols[i % cols.length];
      ctx.beginPath();
      ctx.arc(x, y - jump, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawPlayer(ctx, pl, controlled, time) {
    const isControlled = pl === controlled;
    const kit = pl.team === 'home' ? cfg.homeKit : cfg.awayKit;
    const trim = pl.team === 'home' ? cfg.homeTrim : cfg.awayTrim;
    // Stamina ring under the controlled player.
    if (isControlled) {
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(pl.x, pl.y, cfg.playerRadius + 6, -Math.PI / 2, -Math.PI / 2 + (pl.stamina / 100) * Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(pl.x, pl.y - cfg.playerRadius - 14);
      ctx.lineTo(pl.x - 6, pl.y - cfg.playerRadius - 24);
      ctx.lineTo(pl.x + 6, pl.y - cfg.playerRadius - 24);
      ctx.closePath();
      ctx.fill();
    }
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(pl.x + 2, pl.y + cfg.playerRadius * 0.75, cfg.playerRadius * 0.95, cfg.playerRadius * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    // Body.
    ctx.fillStyle = kit;
    ctx.beginPath();
    ctx.arc(pl.x, pl.y, cfg.playerRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = trim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(pl.x, pl.y, cfg.playerRadius - 1, 0, Math.PI * 2);
    ctx.stroke();
    // Facing tick.
    ctx.strokeStyle = trim;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(pl.x, pl.y);
    ctx.lineTo(pl.x + pl.faceX * (cfg.playerRadius + 3), pl.y + pl.faceY * (cfg.playerRadius + 3));
    ctx.stroke();
    // Shirt number.
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(pl.number), pl.x, pl.y + 0.5);
    // Role tag for the keeper.
    if (pl.role === 'GK') {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = 'bold 9px sans-serif';
      ctx.fillText('GK', pl.x, pl.y - cfg.playerRadius - 8);
    }
  }

  function drawBall(ctx, ball) {
    // Shadow on the ground, shrinking as the ball rises.
    const shrink = 1 - Math.min(0.5, ball.z / 120);
    ctx.fillStyle = 'rgba(0,0,0,0.30)';
    ctx.beginPath();
    ctx.ellipse(ball.x, ball.y, cfg.ballRadius * shrink, cfg.ballRadius * 0.45 * shrink, 0, 0, Math.PI * 2);
    ctx.fill();
    const by = ball.y - ball.z;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ball.x, by, cfg.ballRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#222222';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(ball.x, by, cfg.ballRadius, 0, Math.PI * 2);
    ctx.stroke();
    // Patches so the spin reads at speed.
    ctx.fillStyle = '#222222';
    ctx.beginPath();
    ctx.arc(ball.x - 2, by - 1, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ball.x + 3, by + 2, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawConfetti(ctx, pieces) {
    for (const c of pieces) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.angle);
      ctx.fillStyle = c.colour;
      ctx.fillRect(-c.size / 2, -c.size / 4, c.size, c.size / 2);
      ctx.restore();
    }
  }

  function drawHud(ctx, match) {
    const w = cfg.canvasWidth;
    ctx.fillStyle = '#12351c';
    ctx.fillRect(0, 0, w, cfg.hudHeight);
    ctx.fillStyle = '#1d5a2c';
    ctx.fillRect(0, cfg.hudHeight - 4, w, 4);
    // Scoreboard pill.
    const pillW = 560;
    const pillX = (w - pillW) / 2;
    ctx.fillStyle = '#0b2412';
    roundRect(ctx, pillX, 10, pillW, 44, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1.5;
    roundRect(ctx, pillX, 10, pillW, 44, 10);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillStyle = cfg.homeKit;
    ctx.fillText('EMBER FOXES', pillX + 110, 32);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(`${match.homeScore}  —  ${match.awayScore}`, w / 2, 32);
    ctx.fillStyle = cfg.awayKit;
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('COBALT WOLVES', pillX + pillW - 118, 32);
    // Clock.
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 22px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(SS.match.clockText(), w - 24, 32);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('SOCCER SHOWDOWN · 2:00 MATCH', 20, 32);
    // Mute hint.
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(match.muted ? 'MUTED (M)' : 'SOUND ON (M)', w - 24, 54);
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function banner(ctx, text, sub, colour) {
    const w = cfg.canvasWidth;
    const cy = cfg.pitch.y + cfg.pitch.h / 2;
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(0, cy - 74, w, 148);
    ctx.fillStyle = colour || '#ffd23e';
    ctx.font = 'bold 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, cy - 16);
    if (sub) {
      ctx.fillStyle = '#ffffff';
      ctx.font = '18px sans-serif';
      ctx.fillText(sub, w / 2, cy + 34);
    }
  }

  function drawOverlay(ctx, match, time) {
    const w = cfg.canvasWidth;
    const p = cfg.pitch;
    const cy = p.y + p.h / 2;
    if (match.phase === 'title') {
      ctx.fillStyle = 'rgba(6,26,12,0.72)';
      ctx.fillRect(0, 0, w, cfg.canvasHeight);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffd23e';
      ctx.font = 'bold 54px sans-serif';
      ctx.fillText('SOCCER SHOWDOWN', w / 2, cy - 110);
      ctx.fillStyle = '#ffffff';
      ctx.font = '22px sans-serif';
      ctx.fillText('Ember Foxes  vs  Cobalt Wolves  ·  5-a-side  ·  2-minute match', w / 2, cy - 62);
      ctx.font = '17px sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.fillText('Move  WASD / Arrows      Sprint  Shift      Shoot  Space or click', w / 2, cy - 6);
      ctx.fillText('Pass  X or click a teammate      Switch player  Q      Pause  P', w / 2, cy + 24);
      ctx.fillStyle = '#ffd23e';
      ctx.font = 'bold 20px sans-serif';
      const pulse = 0.65 + 0.35 * Math.sin(time * 4);
      ctx.globalAlpha = pulse;
      ctx.fillText('Press ENTER or click to kick off', w / 2, cy + 76);
      ctx.globalAlpha = 1;
    } else if (match.phase === 'kickoff') {
      banner(ctx, match.message, 'First to the final whistle wins', '#ffffff');
    } else if (match.phase === 'goal') {
      banner(ctx, match.message, `${match.homeScore} — ${match.awayScore} · ${SS.match.clockText()}`, '#ffd23e');
    } else if (match.phase === 'paused') {
      banner(ctx, 'PAUSED', 'Press P to resume', '#ffffff');
    } else if (match.phase === 'fulltime') {
      ctx.fillStyle = 'rgba(6,26,12,0.78)';
      ctx.fillRect(0, 0, w, cfg.canvasHeight);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffd23e';
      ctx.font = 'bold 46px sans-serif';
      ctx.fillText(match.message, w / 2, cy - 84);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 40px sans-serif';
      ctx.fillText(`EMBER FOXES  ${match.homeScore} — ${match.awayScore}  COBALT WOLVES`, w / 2, cy - 18);
      ctx.font = '18px sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      const line =
        match.winner === 'draw'
          ? 'Honours even — a derby to remember.'
          : match.winner === 'home'
            ? 'The Foxes take the derby at the death.'
            : 'The Wolves howl loudest tonight.';
      ctx.fillText(line, w / 2, cy + 30);
      ctx.fillStyle = '#ffd23e';
      ctx.font = 'bold 19px sans-serif';
      const pulse = 0.65 + 0.35 * Math.sin(time * 4);
      ctx.globalAlpha = pulse;
      ctx.fillText('Press R to play again', w / 2, cy + 78);
      ctx.globalAlpha = 1;
    }
  }

  function draw(ctx, match, ball, players, controlled, time) {
    ctx.clearRect(0, 0, cfg.canvasWidth, cfg.canvasHeight);
    ctx.fillStyle = '#0b2412';
    ctx.fillRect(0, 0, cfg.canvasWidth, cfg.canvasHeight);
    drawCrowd(ctx, time, match.excitement);
    drawPitch(ctx);
    drawGoals(ctx);
    drawConfetti(ctx, match.confetti);
    // Players sorted by y so nearer ones draw on top.
    const ordered = players.slice().sort((a, b) => a.y - b.y);
    for (const pl of ordered) drawPlayer(ctx, pl, controlled, time);
    drawBall(ctx, ball);
    drawHud(ctx, match);
    drawOverlay(ctx, match, time);
  }

  return { draw };
})();
