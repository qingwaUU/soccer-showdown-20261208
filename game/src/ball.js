// Soccer Showdown — ball physics. The ball rolls with friction, rises on
// shots (a z height with gravity), and bounces off the pitch walls except
// through the goal mouths, where a goal is scored.
window.SS = window.SS || {};
SS.ball = (function () {
  const cfg = SS.config;
  let state = null;

  function create(x, y) {
    state = { x, y, vx: 0, vy: 0, z: 0, vz: 0, owner: null, lastTouch: null };
    return state;
  }

  function reset(x, y) {
    state.x = x;
    state.y = y;
    state.vx = 0;
    state.vy = 0;
    state.z = 0;
    state.vz = 0;
    state.owner = null;
  }

  // Kick the ball in a direction: speed in px/s, height in px of rise.
  function kick(dx, dy, speed, height, kicker) {
    const len = Math.hypot(dx, dy) || 1;
    state.vx = (dx / len) * speed;
    state.vy = (dy / len) * speed;
    state.vz = height || 0;
    state.owner = null;
    state.lastTouch = kicker || null;
    SS.audio.kick();
  }

  function update(dt, onGoal) {
    if (state.owner) {
      // Dribbling: the ball rides just ahead of its carrier.
      const o = state.owner;
      state.x = o.x + o.faceX * (cfg.playerRadius + cfg.ballRadius - 2);
      state.y = o.y + o.faceY * (cfg.playerRadius + cfg.ballRadius - 2);
      state.z = 0;
      state.vx = 0;
      state.vy = 0;
      state.vz = 0;
      return;
    }
    // Roll with friction (exponential decay, per second).
    const keep = Math.pow(cfg.ballFriction, dt);
    state.vx *= keep;
    state.vy *= keep;
    if (Math.hypot(state.vx, state.vy) < cfg.ballStopSpeed) {
      state.vx = 0;
      state.vy = 0;
    }
    state.x += state.vx * dt;
    state.y += state.vy * dt;
    // Height: rise, then gravity pulls it back down.
    if (state.z > 0 || state.vz > 0) {
      state.z += state.vz * dt;
      state.vz -= cfg.gravity * dt;
      if (state.z <= 0) {
        state.z = 0;
        state.vz = 0;
      }
    }
    const p = cfg.pitch;
    const inMouth = Math.abs(state.y - (p.y + p.h / 2)) < cfg.goalHalf;
    // Side walls bounce, unless the ball is in a goal mouth (then it may cross).
    if (state.y < p.y + cfg.ballRadius && state.vy < 0) {
      state.y = p.y + cfg.ballRadius;
      state.vy = -state.vy * 0.7;
    }
    if (state.y > p.y + p.h - cfg.ballRadius && state.vy > 0) {
      state.y = p.y + p.h - cfg.ballRadius;
      state.vy = -state.vy * 0.7;
    }
    // Goal lines: bounce off the end walls outside the mouth, score inside it.
    if (state.x < p.x + cfg.ballRadius) {
      if (inMouth && state.z < 26) {
        if (state.x < p.x - cfg.goalLineGive) {
          state.x = p.x + cfg.ballRadius;
          onGoal('away'); // ball crossed the left line: away team scores
        }
      } else if (state.vx < 0) {
        state.x = p.x + cfg.ballRadius;
        state.vx = -state.vx * 0.65;
      }
    }
    if (state.x > p.x + p.w - cfg.ballRadius) {
      if (inMouth && state.z < 26) {
        if (state.x > p.x + p.w + cfg.goalLineGive) {
          state.x = p.x + p.w - cfg.ballRadius;
          onGoal('home'); // ball crossed the right line: home team scores
        }
      } else if (state.vx > 0) {
        state.x = p.x + p.w - cfg.ballRadius;
        state.vx = -state.vx * 0.65;
      }
    }
  }

  function speed() {
    return Math.hypot(state.vx, state.vy);
  }

  return { create, reset, kick, update, speed, get state() { return state; } };
})();
