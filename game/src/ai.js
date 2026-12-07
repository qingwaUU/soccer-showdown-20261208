// Soccer Showdown — AI. Three jobs: teammates support the human, opponents
// press and attack, and both goalkeepers guard their line and dive at shots.
window.SS = window.SS || {};
SS.ai = (function () {
  const cfg = SS.config;

  function goalX(team) {
    const p = cfg.pitch;
    return team === 'home' ? p.x + p.w : p.x;
  }

  function ownGoalX(team) {
    const p = cfg.pitch;
    return team === 'home' ? p.x : p.x + p.w;
  }

  // Teammates without the ball drift to support spots: spread out, stay
  // goal-side of the ball, and offer a passing lane.
  function supportTeammates(teamPlayers, ball, controlled, dt) {
    for (const pl of teamPlayers) {
      if (pl === controlled || pl.hasBall || pl.role === 'GK') continue;
      const anchor = SS.players.pitchPos(pl.homeX, pl.homeY, pl.team === 'away');
      // Shift the anchor toward the ball so the team moves as a unit.
      const ballPull = 0.22;
      const tx = anchor.x + (ball.x - anchor.x) * ballPull;
      const ty = anchor.y + (ball.y - anchor.y) * ballPull;
      const d = Math.hypot(tx - pl.x, ty - pl.y);
      if (d > 26) SS.players.moveToward(pl, tx, ty, cfg.walkSpeed * 0.62, dt);
    }
  }

  // Opponents: the nearest two press the carrier, the rest mark and hold shape.
  function pressAndMark(teamPlayers, ball, dt) {
    const carrier = ball.owner;
    const sorted = teamPlayers.slice().sort((a, b) => {
      const da = Math.hypot(a.x - ball.x, a.y - ball.y);
      const db = Math.hypot(b.x - ball.x, b.y - ball.y);
      return da - db;
    });
    for (let i = 0; i < sorted.length; i++) {
      const pl = sorted[i];
      if (pl.role === 'GK') continue;
      if (i < 2 && carrier && carrier.team !== pl.team) {
        // Press: chase the carrier and try the tackle.
        const d = Math.hypot(carrier.x - pl.x, carrier.y - pl.y);
        const speed = d < cfg.aiPressDistance ? cfg.sprintSpeed * 0.92 : cfg.walkSpeed;
        SS.players.moveToward(pl, carrier.x, carrier.y, speed, dt);
        if (pl.role !== 'GK') SS.players.tryTackle(pl, carrier, dt);
      } else if (!carrier) {
        // Loose ball: nearest outfield player chases it.
        if (i === 0) SS.players.moveToward(pl, ball.x, ball.y, cfg.walkSpeed, dt);
      } else {
        // Hold shape, biased toward the ball.
        const anchor = SS.players.pitchPos(pl.homeX, pl.homeY, pl.team === 'away');
        const tx = anchor.x + (ball.x - anchor.x) * 0.18;
        const ty = anchor.y + (ball.y - anchor.y) * 0.18;
        const d = Math.hypot(tx - pl.x, ty - pl.y);
        if (d > 30) SS.players.moveToward(pl, tx, ty, cfg.walkSpeed * 0.6, dt);
      }
    }
  }

  // The AI team with the ball: dribble upfield, pass when pressed, shoot in range.
  function attackWithBall(teamPlayers, ball, dt) {
    const carrier = ball.owner;
    if (!carrier || carrier.team !== teamPlayers[0].team) return;
    if (carrier.role === 'GK') {
      // The keeper clears it long upfield.
      const mates = teamPlayers.filter((p) => p.role !== 'GK');
      const target = mates[Math.floor(Math.random() * mates.length)];
      SS.players.passBall(carrier, target);
      return;
    }
    const gx = goalX(carrier.team);
    const gy = cfg.pitch.y + cfg.pitch.h / 2;
    const distToGoal = Math.hypot(gx - carrier.x, gy - carrier.y);
    // Nearest opponent pressure.
    let nearestFoe = Infinity;
    for (const pl of SS.players.all()) {
      if (pl.team === carrier.team) continue;
      nearestFoe = Math.min(nearestFoe, Math.hypot(pl.x - carrier.x, pl.y - carrier.y));
    }
    if (distToGoal < cfg.aiShootRange && Math.random() < dt * 1.4) {
      SS.players.shootBall(carrier);
      return;
    }
    if (nearestFoe < 46 && Math.random() < cfg.aiPassChance * dt * 3) {
      const mates = teamPlayers.filter((p) => p !== carrier && p.role !== 'GK');
      mates.sort((a, b) => {
        const da = Math.hypot(a.x - gx, a.y - gy);
        const db = Math.hypot(b.x - gx, b.y - gy);
        return da - db;
      });
      const target = mates[0];
      if (target) SS.players.passBall(carrier, target);
      return;
    }
    // Otherwise dribble toward goal, veering away from the nearest foe.
    let tx = gx;
    let ty = gy + (carrier.y < gy ? -40 : 40);
    for (const pl of SS.players.all()) {
      if (pl.team === carrier.team) continue;
      const d = Math.hypot(pl.x - carrier.x, pl.y - carrier.y);
      if (d < 60) {
        tx += (carrier.x - pl.x) * 0.8;
        ty += (carrier.y - pl.y) * 0.8;
      }
    }
    SS.players.moveToward(carrier, tx, ty, cfg.dribbleSpeed * 0.95, dt);
  }

  // Goalkeeper: hold the line, track the ball across the mouth, and dive
  // toward a fast incoming shot.
  function goalkeeper(pl, ball, dt) {
    const p = cfg.pitch;
    const gy = p.y + p.h / 2;
    const lineX = pl.team === 'home' ? p.x + cfg.gkLineOffset : p.x + p.w - cfg.gkLineOffset;
    const dir = pl.team === 'home' ? 1 : -1;
    // Track the ball's height across the mouth, clamped to the goal.
    const trackY = gy + Math.max(-cfg.goalHalf + 12, Math.min(cfg.goalHalf - 12, (ball.y - gy) * 0.55));
    const ballComing = ball.owner === null && Math.hypot(ball.vx, ball.vy) > 240;
    // A shot at this keeper's goal travels toward their line: left for the
    // home keeper, right for the away keeper.
    const incomingDir = pl.team === 'home' ? -1 : 1;
    const towardGoal = ballComing && Math.sign(ball.vx) === incomingDir;
    if (towardGoal) {
      // Dive at the shot.
      const speed = cfg.walkSpeed * cfg.gkReaction * 3.4;
      SS.players.moveToward(pl, ball.x, ball.y, speed, dt);
    } else if (ball.owner && ball.owner.team !== pl.team) {
      // Attack coming: step out a little and hold the angle.
      const step = Math.min(46, Math.abs(ball.x - lineX) * 0.12);
      SS.players.moveToward(pl, lineX + dir * step, trackY, cfg.walkSpeed * 0.8, dt);
    } else {
      SS.players.moveToward(pl, lineX, trackY, cfg.walkSpeed * 0.7, dt);
    }
    // A keeper who gets to a slow loose ball smothers it; a rocket beats him.
    if (ball.owner === null && Math.hypot(ball.vx, ball.vy) < 300 && Math.hypot(ball.x - pl.x, ball.y - pl.y) < 24 && ball.z < 14) {
      ball.owner = pl;
      pl.hasBall = true;
      ball.vx = 0;
      ball.vy = 0;
      ball.vz = 0;
      ball.z = 0;
    }
  }

  function update(dt, controlled) {
    const ball = SS.ball.state;
    const home = SS.players.home;
    const away = SS.players.away;
    // Human team: AI runs the four teammates the human is not controlling.
    supportTeammates(home, ball, controlled, dt);
    // Away team: full AI.
    pressAndMark(away, ball, dt);
    attackWithBall(away, ball, dt);
    // Keepers on both sides.
    goalkeeper(home[0], ball, dt);
    goalkeeper(away[0], ball, dt);
  }

  return { update, goalX, ownGoalX };
})();
