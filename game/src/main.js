// Soccer Showdown — main loop and boot. Wires the modules together, runs the
// fixed-step update, and honours the ?demo= hooks used for screenshots.
window.SS = window.SS || {};
SS.main = (function () {
  const cfg = SS.config;
  let canvas = null;
  let ctx = null;
  let lastTime = 0;
  let time = 0;

  function boot() {
    canvas = document.getElementById('game');
    ctx = canvas.getContext('2d');
    SS.input.attach(canvas);
    SS.players.createTeams();
    SS.ball.create(cfg.pitch.x + cfg.pitch.w / 2, cfg.pitch.y + cfg.pitch.h / 2);
    SS.players.placeForKickoff('home');
    const params = new URLSearchParams(window.location.search);
    const demo = params.get('demo');
    if (demo) {
      SS.match.applyDemo(demo);
    } else {
      SS.match.state.phase = 'title';
      SS.match.state.controlled = SS.match.pickControlled();
    }
    // Title-screen start: Enter, Space, or a click kicks off.
    window.addEventListener('keydown', (e) => {
      if (SS.match.state.phase === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        SS.audio.unlock();
        SS.match.startMatch();
      }
      if (SS.match.state.phase === 'fulltime' && (e.key === 'r' || e.key === 'R')) {
        SS.match.startMatch();
      }
    });
    canvas.addEventListener('mousedown', () => {
      SS.audio.unlock();
      if (SS.match.state.phase === 'title') SS.match.startMatch();
      if (SS.match.state.phase === 'fulltime') SS.match.startMatch();
    });
    requestAnimationFrame(frame);
  }

  function frame(now) {
    const dt = Math.min(0.033, (now - lastTime) / 1000 || 0.016);
    lastTime = now;
    time += dt;
    const match = SS.match.state;
    if (match.phase === 'paused') {
      // The only live key while paused is P to resume (and M to mute).
      if (SS.input.wasPressed('p')) SS.match.togglePause();
      if (SS.input.wasPressed('m')) SS.match.state.muted = SS.audio.toggleMute();
    } else if (match.phase === 'play' || match.phase === 'kickoff' || match.phase === 'goal') {
      SS.match.update(dt);
      if (match.phase === 'play' && !match.demoHold) {
        // The ball is live only in play: nobody moves during the kickoff
        // countdown or the goal celebration.
        SS.ai.update(dt, match.controlled);
        SS.ball.update(dt, (team) => SS.match.onGoal(team));
        SS.players.claimLooseBall();
        SS.players.tickTimers(dt);
      }
    } else if (match.phase === 'title' || match.phase === 'fulltime') {
      // Idle animation: the crowd still breathes behind the overlay.
      SS.match.state.excitement = Math.max(0.12, SS.match.state.excitement - cfg.crowdExcitementDecay * dt * 0.2);
      for (const c of SS.match.state.confetti) {
        c.y += c.vy * dt;
        c.angle += c.spin * dt;
      }
      SS.match.state.confetti = SS.match.state.confetti.filter((c) => c.y < cfg.pitch.y + cfg.pitch.h + 20);
      if (match.phase === 'title' && SS.input.wasPressed('Enter', ' ')) {
        SS.audio.unlock();
        SS.match.startMatch();
      }
      if (match.phase === 'fulltime' && SS.input.wasPressed('r', 'R')) {
        SS.match.startMatch();
      }
    }
    SS.render.draw(ctx, match, SS.ball.state, SS.players.all(), match.controlled, time);
    SS.input.endFrame();
    requestAnimationFrame(frame);
  }

  return { boot };
})();

window.addEventListener('DOMContentLoaded', () => SS.main.boot());
