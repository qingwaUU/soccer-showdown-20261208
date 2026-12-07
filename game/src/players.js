// Soccer Showdown — players. Builds both 5-a-side teams, moves them,
// spends and regains stamina, and owns possession: dribbling, passing,
// shooting and tackling.
window.SS = window.SS || {};
SS.players = (function () {
  const cfg = SS.config;

  // Formation spots, as fractions of the pitch (home attacks right).
  const FORMATION = [
    { role: 'GK', x: 0.05, y: 0.50 },
    { role: 'DF', x: 0.26, y: 0.24 },
    { role: 'DF', x: 0.26, y: 0.76 },
    { role: 'MF', x: 0.44, y: 0.50 },
    { role: 'FW', x: 0.72, y: 0.50 },
  ];
  const NAMES = {
    home: ['Ember', 'Ash', 'Blaze', 'Cinder', 'Flint'],
    away: ['Storm', 'Frost', 'Howl', 'Slate', 'Ridge'],
  };

  let home = [];
  let away = [];

  function makePlayer(team, idx, spot) {
    return {
      team,
      idx,
      role: spot.role,
      name: NAMES[team][idx],
      number: idx + 1,
      x: 0, y: 0,
      vx: 0, vy: 0,
      faceX: team === 'home' ? 1 : -1,
      faceY: 0,
      stamina: 100,
      tackleTimer: 0,
      homeX: spot.x, // formation anchor, as a pitch fraction
      homeY: spot.y,
      hasBall: false,
    };
  }

  function createTeams() {
    home = FORMATION.map((s, i) => makePlayer('home', i, s));
    away = FORMATION.map((s, i) => makePlayer('away', i, s));
    return { home, away };
  }

  function pitchPos(fracX, fracY, mirror) {
    const p = cfg.pitch;
    const fx = mirror ? 1 - fracX : fracX;
    return { x: p.x + fx * p.w, y: p.y + fracY * p.h };
  }

  // Place every player on their formation spot (mirrored for the away team).
  function placeForKickoff(kickoffTeam) {
    home.forEach((pl, i) => {
      const pos = pitchPos(FORMATION[i].x, FORMATION[i].y, false);
      pl.x = pos.x; pl.y = pos.y;
      pl.vx = 0; pl.vy = 0;
      pl.faceX = 1; pl.faceY = 0;
    });
    away.forEach((pl, i) => {
      const pos = pitchPos(FORMATION[i].x, FORMATION[i].y, true);
      pl.x = pos.x; pl.y = pos.y;
      pl.vx = 0; pl.vy = 0;
      pl.faceX = -1; pl.faceY = 0;
    });
    // The kickoff team's forward starts on the ball at the centre spot.
    const taker = kickoffTeam === 'home' ? home[4] : away[4];
    const c = pitchPos(0.5, 0.5, false);
    taker.x = c.x - (kickoffTeam === 'home' ? 16 : -16);
    taker.y = c.y;
    // The other team must give the kickoff room: push any of their players
    // standing on the centre spot back to 90px from it.
    const other = kickoffTeam === 'home' ? away : home;
    for (const pl of other) {
      const dx = pl.x - c.x;
      const dy = pl.y - c.y;
      const d = Math.hypot(dx, dy);
      if (d < 90 && d > 0.01) {
        pl.x = c.x + (dx / d) * 90;
        pl.y = c.y + (dy / d) * 90;
      } else if (d <= 0.01) {
        pl.x = c.x + 90;
      }
    }
    return taker;
  }

  function all() {
    return home.concat(away);
  }

  function teamOf(team) {
    return team === 'home' ? home : away;
  }

  function clampToPitch(pl) {
    const p = cfg.pitch;
    const r = cfg.playerRadius;
    pl.x = Math.max(p.x + r, Math.min(p.x + p.w - r, pl.x));
    pl.y = Math.max(p.y + r, Math.min(p.y + p.h - r, pl.y));
  }

  // Move a player toward a target point at a speed, facing the way they run.
  function moveToward(pl, tx, ty, speed, dt) {
    const dx = tx - pl.x;
    const dy = ty - pl.y;
    const len = Math.hypot(dx, dy);
    if (len < 2) return;
    const step = Math.min(len, speed * dt);
    pl.x += (dx / len) * step;
    pl.y += (dy / len) * step;
    pl.faceX = dx / len;
    pl.faceY = dy / len;
    clampToPitch(pl);
  }

  // The human's direct control: WASD/arrows, sprint on Shift.
  function controlPlayer(pl, dt) {
    const mv = SS.input.moveVector();
    const wantSprint = SS.input.sprinting() && pl.stamina > 1 && (mv.x !== 0 || mv.y !== 0);
    let speed = pl.hasBall ? cfg.dribbleSpeed : cfg.walkSpeed;
    if (wantSprint) {
      speed = cfg.sprintSpeed;
      pl.stamina = Math.max(0, pl.stamina - cfg.sprintDrain * dt);
    } else {
      pl.stamina = Math.min(100, pl.stamina + cfg.staminaRegen * dt);
    }
    if (pl.stamina < 20) speed *= 0.85; // tired legs are slower
    pl.x += mv.x * speed * dt;
    pl.y += mv.y * speed * dt;
    if (mv.x !== 0 || mv.y !== 0) {
      pl.faceX = mv.x;
      pl.faceY = mv.y;
    }
    clampToPitch(pl);
  }

  // A pass to a teammate, led so the ball meets their run.
  function passBall(from, to) {
    const ball = SS.ball.state;
    if (!from.hasBall || !to || to === from) return false;
    const leadX = to.x + to.vx * cfg.passLead;
    const leadY = to.y + to.vy * cfg.passLead;
    from.hasBall = false;
    ball.owner = null;
    SS.ball.kick(leadX - ball.x, leadY - ball.y, cfg.passSpeed, 0, from);
    SS.audio.pass();
    return true;
  }

  // A shot at the opponent's goal, rising off the ground.
  function shootBall(from) {
    const ball = SS.ball.state;
    if (!from.hasBall) return false;
    const p = cfg.pitch;
    const goalX = from.team === 'home' ? p.x + p.w : p.x;
    const goalY = p.y + p.h / 2 + (Math.random() * 60 - 30);
    from.hasBall = false;
    from.stamina = Math.max(0, from.stamina - cfg.staminaShootCost);
    ball.owner = null;
    SS.ball.kick(goalX - ball.x, goalY - ball.y, cfg.shootSpeed, cfg.shootHeight, from);
    return true;
  }

  // A shot aimed at an exact point (mouse click on the pitch).
  function shootAt(from, tx, ty) {
    const ball = SS.ball.state;
    if (!from.hasBall) return false;
    from.hasBall = false;
    from.stamina = Math.max(0, from.stamina - cfg.staminaShootCost);
    ball.owner = null;
    SS.ball.kick(tx - ball.x, ty - ball.y, cfg.shootSpeed, cfg.shootHeight, from);
    return true;
  }

  // Nearest opponent tries to win a loose or dribbled ball.
  function tryTackle(defender, carrier, dt) {
    defender.tackleTimer -= dt;
    if (defender.tackleTimer > 0) return false;
    const d = Math.hypot(carrier.x - defender.x, carrier.y - defender.y);
    if (d < cfg.tackleRange) {
      defender.tackleTimer = cfg.tackleCooldown;
      carrier.hasBall = false;
      const ball = SS.ball.state;
      ball.owner = defender;
      defender.hasBall = true;
      SS.audio.kick();
      return true;
    }
    return false;
  }

  // Whoever is closest to a loose ball picks it up.
  function claimLooseBall() {
    const ball = SS.ball.state;
    if (ball.owner || ball.z > 12 || SS.ball.speed() > 260) return;
    let best = null;
    let bestD = 22;
    for (const pl of all()) {
      const d = Math.hypot(pl.x - ball.x, pl.y - ball.y);
      if (d < bestD) {
        bestD = d;
        best = pl;
      }
    }
    if (best) {
      best.hasBall = true;
      ball.owner = best;
      ball.lastTouch = best;
    }
  }

  function tickTimers(dt) {
    for (const pl of all()) {
      if (pl.tackleTimer > 0) pl.tackleTimer -= dt;
    }
  }

  return {
    createTeams, placeForKickoff, pitchPos, all, teamOf, moveToward, controlPlayer,
    passBall, shootBall, shootAt, tryTackle, claimLooseBall, tickTimers,
    get home() { return home; },
    get away() { return away; },
  };
})();
