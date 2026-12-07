// Soccer Showdown — tuning constants. One place for every number that shapes
// how the game feels, so balancing is a config edit, never a code hunt.
window.SS = window.SS || {};
SS.config = {
  // Canvas and layout
  canvasWidth: 960,
  canvasHeight: 680,
  hudHeight: 64,
  pitch: { x: 30, y: 84, w: 900, h: 560 },
  goalDepth: 26,
  goalHalf: 70, // half-height of the goal mouth

  // Match
  matchSeconds: 120, // a 2-minute match
  kickoffCountdown: 1.6, // seconds the "KICK OFF" banner shows
  goalCelebration: 3.0, // seconds the goal banner + crowd party last

  // Players
  playerRadius: 13,
  walkSpeed: 175, // px per second
  sprintSpeed: 265,
  dribbleSpeed: 150,
  sprintDrain: 34, // stamina per second while sprinting
  staminaRegen: 16, // stamina per second while not sprinting
  staminaShootCost: 6,
  tackleRange: 20,
  tackleCooldown: 0.9, // seconds between steal attempts
  controlSwitchCooldown: 0.35,

  // Ball
  ballRadius: 7,
  ballFriction: 0.45, // velocity kept per second while rolling (exponential)
  ballStopSpeed: 6,
  passSpeed: 420,
  passLead: 0.35, // seconds of the receiver's motion led by a pass
  shootSpeed: 640,
  shootHeight: 46, // peak z of a rising shot
  gravity: 170, // z falls back to the ground at this rate
  goalLineGive: 4, // ball must cross this far past the line to count

  // AI
  aiPressDistance: 150, // opponents start pressing inside this range
  aiShootRange: 300, // opponents shoot inside this range of the goal
  aiPassChance: 0.55, // chance a pressured carrier passes instead of dribbling
  gkReaction: 0.55, // goalkeeper dive speed factor
  gkLineOffset: 34, // how far off the line the keeper stands

  // Crowd
  crowdExcitementDecay: 0.25, // excitement per second after a goal
  confettiCount: 120,

  // Colours
  homeKit: '#e8491d', // Ember Foxes — ember orange-red
  homeTrim: '#ffd23e',
  awayKit: '#2b6fd6', // Cobalt Wolves — cobalt blue
  awayTrim: '#e8f0ff',
  pitchLight: '#3f9e4d',
  pitchDark: '#378f45',
  lineColour: 'rgba(255,255,255,0.92)',
};
