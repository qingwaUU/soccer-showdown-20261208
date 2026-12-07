// Soccer Showdown — match flow. The state machine (title, kickoff, play,
// goal, full-time), the scoreboard, the match clock, and the demo hooks that
// set up a state for screenshots.
window.SS = window.SS || {};
SS.match = (function () {
  const cfg = SS.config;

  const state = {
    phase: 'title', // title | kickoff | play | goal | fulltime | paused
    phaseBeforePause: 'play',
    homeScore: 0,
    awayScore: 0,
    clock: 0, // seconds played
    phaseTimer: 0,
    scorer: null, // 'home' | 'away' | null
    lastGoalTeam: null,
    kickoffTeam: 'home',
    excitement: 0, // crowd excitement, 0..1
    winner: null,
    muted: false,
    controlled: null, // the human's current player
    switchTimer: 0,
    confetti: [],
    message: '',
    demoHold: false, // ?demo=attack holds the setup still for its screenshot
  };

  function startMatch() {
    state.homeScore = 0;
    state.awayScore = 0;
    state.clock = 0;
    state.kickoffTeam = 'home';
    state.winner = null;
    state.excitement = 0.15;
    state.confetti = [];
    state.message = '';
    beginKickoff('home');
  }

  function beginKickoff(team) {
    state.kickoffTeam = team;
    state.phase = 'kickoff';
    state.phaseTimer = cfg.kickoffCountdown;
    const taker = SS.players.placeForKickoff(team);
    const ball = SS.ball.state;
    const c = { x: cfg.pitch.x + cfg.pitch.w / 2, y: cfg.pitch.y + cfg.pitch.h / 2 };
    SS.ball.reset(c.x, c.y);
    ball.owner = taker;
    taker.hasBall = true;
    state.controlled = pickControlled();
    state.message = 'KICK OFF';
  }

  // The human controls the teammate nearest the ball (not the keeper) —
  // and always the teammate who actually has the ball.
  function pickControlled() {
    const ball = SS.ball.state;
    if (ball.owner && ball.owner.team === 'home') return ball.owner;
    const mates = SS.players.home.filter((p) => p.role !== 'GK');
    let best = mates[0];
    let bestD = Infinity;
    for (const pl of mates) {
      const d = Math.hypot(pl.x - ball.x, pl.y - ball.y);
      if (d < bestD) {
        bestD = d;
        best = pl;
      }
    }
    return best;
  }

  function onGoal(scoringTeam) {
    if (state.phase !== 'play') return;
    if (scoringTeam === 'home') state.homeScore++;
    else state.awayScore++;
    state.scorer = scoringTeam;
    state.lastGoalTeam = scoringTeam;
    state.phase = 'goal';
    state.phaseTimer = cfg.goalCelebration;
    state.excitement = 1;
    state.message = scoringTeam === 'home' ? 'GOAL! EMBER FOXES SCORE!' : 'GOAL! COBALT WOLVES SCORE!';
    SS.audio.goalCheer();
    spawnConfetti();
    // The ball is dead: clear the carrier so nobody dribbles through the party.
    if (SS.ball.state.owner) {
      SS.ball.state.owner.hasBall = false;
      SS.ball.state.owner = null;
    }
  }

  function spawnConfetti() {
    state.confetti = [];
    const p = cfg.pitch;
    for (let i = 0; i < cfg.confettiCount; i++) {
      state.confetti.push({
        x: p.x + Math.random() * p.w,
        y: p.y + Math.random() * p.h * 0.5,
        vx: (Math.random() - 0.5) * 60,
        vy: 40 + Math.random() * 90,
        colour: ['#ffd23e', '#e8491d', '#2b6fd6', '#ffffff', '#7ed957'][i % 5],
        size: 4 + Math.random() * 5,
        spin: Math.random() * 6 - 3,
        angle: Math.random() * Math.PI,
      });
    }
  }

  function endMatch() {
    state.phase = 'fulltime';
    state.phaseTimer = 0;
    state.excitement = 0.4;
    if (state.homeScore > state.awayScore) state.winner = 'home';
    else if (state.awayScore > state.homeScore) state.winner = 'away';
    else state.winner = 'draw';
    state.message =
      state.winner === 'draw'
        ? 'FULL TIME — IT ENDS ALL SQUARE'
        : state.winner === 'home'
          ? 'FULL TIME — EMBER FOXES WIN!'
          : 'FULL TIME — COBALT WOLVES WIN!';
    SS.audio.whistle(3);
  }

  function togglePause() {
    if (state.phase === 'paused') {
      state.phase = state.phaseBeforePause;
    } else if (state.phase === 'play' || state.phase === 'kickoff' || state.phase === 'goal') {
      state.phaseBeforePause = state.phase;
      state.phase = 'paused';
    }
  }

  function update(dt) {
    // A demo hold freezes the setup exactly as the hook arranged it, so a
    // screenshot shows the attack rather than the counter that follows it.
    if (state.demoHold) return;
    state.switchTimer -= dt;
    state.excitement = Math.max(0.12, state.excitement - cfg.crowdExcitementDecay * dt * 0.4);
    SS.audio.setCrowdLevel(state.excitement);
    for (const c of state.confetti) {
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.angle += c.spin * dt;
    }
    state.confetti = state.confetti.filter((c) => c.y < cfg.pitch.y + cfg.pitch.h + 20);

    if (state.phase === 'kickoff') {
      state.phaseTimer -= dt;
      if (state.phaseTimer <= 0) {
        state.phase = 'play';
        state.message = '';
        SS.audio.whistle(1);
      }
      return;
    }
    if (state.phase === 'goal') {
      state.phaseTimer -= dt;
      if (state.phaseTimer <= 0) {
        state.message = '';
        beginKickoff(state.scorer === 'home' ? 'away' : 'home');
      }
      return;
    }
    if (state.phase !== 'play') return;

    // The match clock runs only while the ball is live.
    state.clock += dt;
    if (state.clock >= cfg.matchSeconds) {
      state.clock = cfg.matchSeconds;
      endMatch();
      return;
    }

    // Human input: switch player, shoot, pass, pause, mute.
    const input = SS.input;
    if (input.wasPressed('q', 'Tab')) {
      if (state.switchTimer <= 0) {
        state.controlled = pickControlled();
        state.switchTimer = cfg.controlSwitchCooldown;
        SS.audio.click();
      }
    }
    if (input.wasPressed('p')) togglePause();
    if (input.wasPressed('m')) {
      state.muted = SS.audio.toggleMute();
    }
    const ctrl = state.controlled;
    if (ctrl) {
      // Keep control on the nearest teammate when the ball changes hands.
      const ball = SS.ball.state;
      if (ball.owner && ball.owner.team === 'away') {
        if (state.switchTimer <= 0) {
          state.controlled = pickControlled();
          state.switchTimer = cfg.controlSwitchCooldown;
        }
      }
      SS.players.controlPlayer(ctrl, dt);
      if (ctrl.hasBall) {
        if (input.wasPressed(' ')) SS.players.shootBall(ctrl);
        if (input.wasPressed('x')) {
          const mates = SS.players.home.filter((p) => p !== ctrl && p.role !== 'GK');
          mates.sort((a, b) => {
            const da = Math.hypot(a.x - ball.x, a.y - ball.y);
            const db = Math.hypot(b.x - ball.x, b.y - ball.y);
            return da - db;
          });
          // Pass to the nearest teammate ahead (toward the away goal).
          const ahead = mates.filter((m) => m.x > ctrl.x - 20);
          const target = (ahead[0] || mates[0]) ?? null;
          if (target) SS.players.passBall(ctrl, target);
        }
        const mouse = input.getMouse();
        if (mouse.clicked) {
          // Click a teammate to pass to them; click open pitch to shoot there.
          let teamTarget = null;
          let bestD = 34;
          for (const m of SS.players.home) {
            if (m === ctrl) continue;
            const d = Math.hypot(m.x - mouse.clickX, m.y - mouse.clickY);
            if (d < bestD) {
              bestD = d;
              teamTarget = m;
            }
          }
          if (teamTarget) SS.players.passBall(ctrl, teamTarget);
          else SS.players.shootAt(ctrl, mouse.clickX, mouse.clickY);
        }
      }
    }
  }

  function clockText() {
    const total = Math.floor(state.clock);
    const mm = String(Math.floor(total / 60)).padStart(2, '0');
    const ss = String(total % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  }

  // Demo hooks for screenshots (?demo=kickoff|attack|goal|fulltime).
  function applyDemo(demo) {
    if (!demo) return;
    if (demo === 'kickoff') {
      startMatch();
    } else if (demo === 'attack') {
      startMatch();
      state.phase = 'play';
      state.message = '';
      const fw = SS.players.home[4];
      const p = cfg.pitch;
      fw.x = p.x + p.w * 0.72;
      fw.y = p.y + p.h * 0.5;
      fw.hasBall = true;
      const ball = SS.ball.state;
      SS.ball.reset(fw.x + 18, fw.y);
      ball.owner = fw;
      state.controlled = fw;
      state.clock = 47;
      state.demoHold = true;
      // Give the attack room: push the away outfielders back so the forward
      // still has the ball when the shot is taken.
      for (const pl of SS.players.away) {
        if (pl.role === 'GK') continue;
        const dx = pl.x - fw.x;
        const dy = pl.y - fw.y;
        const d = Math.hypot(dx, dy);
        if (d < 150) {
          pl.x = fw.x + (dx / (d || 1)) * 150;
          pl.y = fw.y + (dy / (d || 1)) * 150;
        }
      }
    } else if (demo === 'goal') {
      startMatch();
      state.homeScore = 1;
      state.awayScore = 0;
      state.clock = 63;
      state.phase = 'goal';
      state.phaseTimer = cfg.goalCelebration;
      state.scorer = 'home';
      state.lastGoalTeam = 'home';
      state.excitement = 1;
      state.message = 'GOAL! EMBER FOXES SCORE!';
      spawnConfetti();
      SS.ball.reset(cfg.pitch.x + 40, cfg.pitch.y + cfg.pitch.h / 2);
    } else if (demo === 'fulltime') {
      startMatch();
      state.homeScore = 2;
      state.awayScore = 1;
      state.clock = cfg.matchSeconds;
      state.winner = 'home';
      state.phase = 'fulltime';
      state.message = 'FULL TIME — EMBER FOXES WIN!';
      state.excitement = 0.4;
    }
  }

  return {
    state, startMatch, beginKickoff, onGoal, togglePause, update, clockText,
    pickControlled, applyDemo,
  };
})();
