import { audio } from './audio.js';
import { telegram } from './telegram.js';
import { showRewardedAd } from './ads.js';
import {
  LADDERS,
  SNAKES,
  LADDER_MAP,
  SNAKE_MAP,
  getTileCoords,
  PLAYER_PRESETS,
  BOT_NAMES,
} from './board-data.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

const dom = {
  boardGrid: document.getElementById('board-grid'),
  boardOverlay: document.getElementById('board-overlay'),
  pawnsLayer: document.getElementById('pawns-layer'),
  playersStrip: document.getElementById('players-strip'),
  statusBanner: document.getElementById('status-banner'),
  modeBadge: document.getElementById('mode-badge'),
  diceCube: document.getElementById('dice-cube'),
  btnRoll: document.getElementById('btn-roll'),
  btnRollSub: document.getElementById('btn-roll-sub'),
  btnLuckyReroll: document.getElementById('btn-lucky-reroll'),
  btnChallenge: document.getElementById('btn-challenge'),
  btnMute: document.getElementById('btn-mute'),
  muteIcon: document.getElementById('mute-icon'),
  btnMenu: document.getElementById('btn-menu'),
  modalMenu: document.getElementById('modal-menu'),
  btnResume: document.getElementById('btn-resume'),
  btnMenuChallenge: document.getElementById('btn-menu-challenge'),
  modalShield: document.getElementById('modal-shield'),
  shieldFrom: document.getElementById('shield-from'),
  shieldTo: document.getElementById('shield-to'),
  btnUseShield: document.getElementById('btn-use-shield'),
  btnDeclineShield: document.getElementById('btn-decline-shield'),
  modalVictory: document.getElementById('modal-victory'),
  victoryTitle: document.getElementById('victory-title'),
  victoryDesc: document.getElementById('victory-desc'),
  victoryStats: document.getElementById('victory-stats'),
  btnPlayAgain: document.getElementById('btn-play-again'),
  btnVictoryChallenge: document.getElementById('btn-victory-challenge'),
  btnVictoryMenu: document.getElementById('btn-victory-menu'),
  tgAvatar: document.getElementById('tg-avatar'),
  tgAvatarFallback: document.getElementById('tg-avatar-fallback'),
  tgUsername: document.getElementById('tg-username'),
  toast: document.getElementById('toast'),
  confettiCanvas: document.getElementById('confetti-canvas'),
};

const state = {
  tgUser: { name: 'Explorer', avatarUrl: null, initials: 'EX' },
  mode: null,
  players: [],
  currentPlayerIndex: 0,
  isAnimating: false,
  gameOver: false,
  matchActive: false,
  shieldUsedThisMatch: false,
  luckyRerollUsed: false,
  turnsCount: 0,
  laddersClimbed: 0,
  snakesHit: 0,
  pendingShieldResolve: null,
  toastTimer: null,
  confettiRaf: null,
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function showToast(message) {
  if (state.toastTimer) clearTimeout(state.toastTimer);
  dom.toast.textContent = message;
  dom.toast.classList.remove('hidden');
  state.toastTimer = setTimeout(() => {
    dom.toast.classList.add('hidden');
  }, 2600);
}

function updateMuteUI() {
  dom.muteIcon.textContent = audio.isMuted() ? '🔇' : '🔊';
}

function initTelegramProfile() {
  const user = telegram.init();
  state.tgUser = user;
  dom.tgUsername.textContent = user.name;
  if (user.avatarUrl) {
    dom.tgAvatar.src = user.avatarUrl;
    dom.tgAvatar.classList.remove('hidden');
    dom.tgAvatarFallback.classList.add('hidden');
  } else {
    dom.tgAvatarFallback.textContent = user.initials || '🌴';
  }
}

/* ---------------- Board & SVG Rendering ---------------- */

function buildBoardGrid() {
  dom.boardGrid.innerHTML = '';
  // Render top-to-bottom (rowFromTop 0..9, col 0..9)
  for (let rowTop = 0; rowTop < 10; rowTop++) {
    const rowBottom = 9 - rowTop;
    for (let col = 0; col < 10; col++) {
      const colInRow = rowBottom % 2 === 0 ? col : 9 - col;
      const tileNum = rowBottom * 10 + colInRow + 1;

      const cell = document.createElement('div');
      const tone = (rowTop + col) % 4;
      cell.className = `board-tile tone-${tone}`;
      cell.dataset.tile = String(tileNum);

      if (tileNum === 1) cell.classList.add('tile-start');
      if (tileNum === 100) cell.classList.add('tile-finish');

      const numSpan = document.createElement('span');
      numSpan.textContent = String(tileNum);
      cell.appendChild(numSpan);

      if (tileNum === 1) {
        const badge = document.createElement('span');
        badge.className = 'tile-badge';
        badge.textContent = '🚩';
        cell.appendChild(badge);
      } else if (tileNum === 100) {
        const badge = document.createElement('span');
        badge.className = 'tile-badge';
        badge.textContent = '👑';
        cell.appendChild(badge);
      }

      dom.boardGrid.appendChild(cell);
    }
  }
}

function createSvgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

function drawLadder(ladder) {
  const start = getTileCoords(ladder.from);
  const end = getTileCoords(ladder.to);
  const dx = end.svgX - start.svgX;
  const dy = end.svgY - start.svgY;
  const len = Math.hypot(dx, dy);
  const ux = dx / len;
  const uy = dy / len;
  // Perpendicular unit vector
  const px = -uy;
  const py = ux;
  const halfW = 16;

  const g = createSvgEl('g', {
    class: 'ladder-group',
    'data-ladder-from': ladder.from,
  });

  // Shadow
  const shadow = createSvgEl('line', {
    x1: start.svgX + 4,
    y1: start.svgY + 5,
    x2: end.svgX + 4,
    y2: end.svgY + 5,
    stroke: 'rgba(0,0,0,0.22)',
    'stroke-width': 38,
    'stroke-linecap': 'round',
  });
  g.appendChild(shadow);

  // Rungs
  const rungCount = Math.max(4, Math.floor(len / 42));
  for (let i = 1; i < rungCount; i++) {
    const t = i / rungCount;
    const cx = start.svgX + dx * t;
    const cy = start.svgY + dy * t;
    g.appendChild(
      createSvgEl('line', {
        x1: cx - px * halfW,
        y1: cy - py * halfW,
        x2: cx + px * halfW,
        y2: cy + py * halfW,
        stroke: '#92400e',
        'stroke-width': 8,
        'stroke-linecap': 'round',
      })
    );
    g.appendChild(
      createSvgEl('line', {
        x1: cx - px * halfW,
        y1: cy - py * halfW,
        x2: cx + px * halfW,
        y2: cy + py * halfW,
        stroke: '#fbbf24',
        'stroke-width': 3,
        'stroke-linecap': 'round',
        opacity: 0.7,
      })
    );
  }

  // Side rails
  [-1, 1].forEach((side) => {
    const ox = px * halfW * side;
    const oy = py * halfW * side;
    g.appendChild(
      createSvgEl('line', {
        x1: start.svgX + ox,
        y1: start.svgY + oy,
        x2: end.svgX + ox,
        y2: end.svgY + oy,
        stroke: '#78350f',
        'stroke-width': 10,
        'stroke-linecap': 'round',
      })
    );
    g.appendChild(
      createSvgEl('line', {
        x1: start.svgX + ox,
        y1: start.svgY + oy,
        x2: end.svgX + ox,
        y2: end.svgY + oy,
        stroke: '#d97706',
        'stroke-width': 4,
        'stroke-linecap': 'round',
      })
    );
  });

  return g;
}

function drawSnake(snake, idx) {
  const head = getTileCoords(snake.from);
  const tail = getTileCoords(snake.to);
  const dx = tail.svgX - head.svgX;
  const dy = tail.svgY - head.svgY;
  const len = Math.hypot(dx, dy);
  const px = -dy / len;
  const py = dx / len;
  const amp = Math.min(68, Math.max(36, len * 0.18)) * (idx % 2 === 0 ? 1 : -1);

  const c1x = head.svgX + dx * 0.33 + px * amp;
  const c1y = head.svgY + dy * 0.33 + py * amp;
  const c2x = head.svgX + dx * 0.68 - px * amp;
  const c2y = head.svgY + dy * 0.68 - py * amp;

  const pathD = `M ${head.svgX} ${head.svgY} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${tail.svgX} ${tail.svgY}`;

  const g = createSvgEl('g', {
    class: 'snake-group',
    style: `animation-delay: ${idx * 0.45}s`,
  });

  // Drop shadow
  g.appendChild(
    createSvgEl('path', {
      d: pathD,
      fill: 'none',
      stroke: 'rgba(0,0,0,0.26)',
      'stroke-width': 24,
      'stroke-linecap': 'round',
      transform: 'translate(4, 5)',
    })
  );

  // Outer body
  g.appendChild(
    createSvgEl('path', {
      d: pathD,
      fill: 'none',
      stroke: snake.stripe,
      'stroke-width': 22,
      'stroke-linecap': 'round',
    })
  );

  // Inner vibrant body
  g.appendChild(
    createSvgEl('path', {
      d: pathD,
      fill: 'none',
      stroke: snake.color,
      'stroke-width': 15,
      'stroke-linecap': 'round',
    })
  );

  // Patterned spots along body
  g.appendChild(
    createSvgEl('path', {
      d: pathD,
      fill: 'none',
      stroke: '#fef9c3',
      'stroke-width': 7,
      'stroke-dasharray': '4 18',
      'stroke-linecap': 'round',
      opacity: 0.78,
    })
  );

  // Forked tongue
  const angle = Math.atan2(dy, dx);
  const tx = head.svgX - Math.cos(angle) * 20;
  const ty = head.svgY - Math.sin(angle) * 20;
  g.appendChild(
    createSvgEl('line', {
      x1: head.svgX,
      y1: head.svgY,
      x2: tx,
      y2: ty,
      stroke: '#ef4444',
      'stroke-width': 3.5,
      'stroke-linecap': 'round',
    })
  );

  // Snake Head
  g.appendChild(
    createSvgEl('circle', {
      cx: head.svgX,
      cy: head.svgY,
      r: 17,
      fill: snake.color,
      stroke: snake.stripe,
      'stroke-width': 3.5,
    })
  );

  // Eyes
  [-6, 6].forEach((offset) => {
    const ex = head.svgX + px * offset;
    const ey = head.svgY + py * offset;
    g.appendChild(createSvgEl('circle', { cx: ex, cy: ey, r: 4.5, fill: '#fff' }));
    g.appendChild(createSvgEl('circle', { cx: ex, cy: ey, r: 2.2, fill: '#111827' }));
  });

  return g;
}

function renderBoardOverlay() {
  dom.boardOverlay.innerHTML = '';
  LADDERS.forEach((l) => dom.boardOverlay.appendChild(drawLadder(l)));
  SNAKES.forEach((s, i) => dom.boardOverlay.appendChild(drawSnake(s, i)));
}

/* ---------------- Pawns & Player Strip ---------------- */

function renderPlayersStrip() {
  dom.playersStrip.innerHTML = '';
  state.players.forEach((p, idx) => {
    const chip = document.createElement('div');
    chip.className = `player-chip ${idx === state.currentPlayerIndex && !state.gameOver ? 'active' : ''}`;

    const dot = document.createElement('span');
    dot.className = 'chip-pawn-dot';
    dot.style.background = p.gradient;

    const info = document.createElement('div');
    info.className = 'chip-info';

    const name = document.createElement('span');
    name.className = 'chip-name';
    name.textContent = p.isBot ? `🤖 ${p.name}` : p.name;

    const tile = document.createElement('span');
    tile.className = 'chip-tile';
    tile.textContent = `Tile ${p.pos}`;

    info.appendChild(name);
    info.appendChild(tile);
    chip.appendChild(dot);
    chip.appendChild(info);
    dom.playersStrip.appendChild(chip);
  });
}

function renderPawns() {
  // Group players by tile so overlapping pawns offset cleanly
  const groups = new Map();
  state.players.forEach((p) => {
    if (!groups.has(p.pos)) groups.set(p.pos, []);
    groups.get(p.pos).push(p);
  });

  const offsets = [
    [0, 0],
    [-2.1, -1.8],
    [2.1, -1.8],
    [-2.1, 2.0],
    [2.1, 2.0],
  ];

  state.players.forEach((p, idx) => {
    let pawnEl = document.getElementById(`pawn-${p.id}`);
    if (!pawnEl) {
      pawnEl = document.createElement('div');
      pawnEl.id = `pawn-${p.id}`;
      pawnEl.className = 'pawn';
      pawnEl.style.background = p.gradient;
      const lbl = document.createElement('span');
      lbl.className = 'pawn-label';
      lbl.textContent = p.short;
      pawnEl.appendChild(lbl);
      dom.pawnsLayer.appendChild(pawnEl);
    }

    const coords = getTileCoords(p.pos);
    const siblings = groups.get(p.pos) || [p];
    const slotIdx = siblings.length === 1 ? 0 : (siblings.indexOf(p) % 4) + 1;
    const [ox, oy] = offsets[slotIdx];

    pawnEl.style.left = `${coords.xPercent + ox}%`;
    pawnEl.style.top = `${coords.yPercent + oy}%`;
    pawnEl.classList.toggle('active-pawn', idx === state.currentPlayerIndex && !state.gameOver);
  });
}

function updateControlsUI() {
  const player = state.players[state.currentPlayerIndex];
  const isHumanTurn = Boolean(player && !player.isBot && !state.isAnimating && !state.gameOver);

  dom.btnRoll.disabled = !isHumanTurn;
  if (player) {
    dom.btnRollSub.textContent = player.isBot ? `${player.name} thinking...` : `${player.name}'s turn`;
  }

  // Show Lucky Re-Roll button when human's turn, not animating, and not yet used this match
  const showReroll = isHumanTurn && !state.luckyRerollUsed;
  dom.btnLuckyReroll.classList.toggle('hidden', !showReroll);
}

function setStatus(text) {
  dom.statusBanner.textContent = text;
}

/* ---------------- Match Setup & Turn Flow ---------------- */

function startMatch(mode) {
  audio.playClick();
  stopConfetti();
  state.mode = mode;
  state.currentPlayerIndex = 0;
  state.isAnimating = false;
  state.gameOver = false;
  state.matchActive = true;
  state.shieldUsedThisMatch = false;
  state.luckyRerollUsed = false;
  state.turnsCount = 0;
  state.laddersClimbed = 0;
  state.snakesHit = 0;

  dom.pawnsLayer.innerHTML = '';
  dom.modalMenu.classList.add('hidden');
  dom.modalVictory.classList.add('hidden');
  dom.modalShield.classList.add('hidden');

  const firstHumanName = state.tgUser.name || 'Explorer';
  const players = [];

  if (mode === 'bot-2') {
    dom.modeBadge.textContent = '1v1 VS Smart Bot';
    players.push({ ...PLAYER_PRESETS[0], name: firstHumanName, isBot: false, pos: 1 });
    players.push({ ...PLAYER_PRESETS[1], name: BOT_NAMES[0], isBot: true, pos: 1 });
  } else if (mode === 'bot-4') {
    dom.modeBadge.textContent = '4P VS Smart Bots';
    players.push({ ...PLAYER_PRESETS[0], name: firstHumanName, isBot: false, pos: 1 });
    for (let i = 1; i <= 3; i++) {
      players.push({ ...PLAYER_PRESETS[i], name: BOT_NAMES[i - 1], isBot: true, pos: 1 });
    }
  } else {
    const count = Number(mode.split('-')[1]) || 2;
    dom.modeBadge.textContent = `Pass & Play (${count}P)`;
    players.push({ ...PLAYER_PRESETS[0], name: firstHumanName, isBot: false, pos: 1 });
    for (let i = 1; i < count; i++) {
      players.push({ ...PLAYER_PRESETS[i], name: `Player ${i + 1}`, isBot: false, pos: 1 });
    }
  }

  state.players = players;
  dom.diceCube.dataset.face = '1';
  renderPlayersStrip();
  renderPawns();
  updateControlsUI();
  setStatus(`${players[0].name}'s turn — Roll the dice!`);
}

async function rollDiceAnimation() {
  audio.playDiceRoll();
  telegram.haptic('medium');
  dom.diceCube.classList.add('rolling');
  await sleep(520);
  const roll = Math.floor(Math.random() * 6) + 1;
  dom.diceCube.classList.remove('rolling');
  dom.diceCube.dataset.face = String(roll);
  await sleep(220);
  return roll;
}

function pulseTile(tileNum) {
  const cell = dom.boardGrid.querySelector(`[data-tile="${tileNum}"]`);
  if (!cell) return;
  cell.classList.remove('tile-highlight');
  void cell.offsetWidth;
  cell.classList.add('tile-highlight');
}

function askSnakeShield(fromTile, toTile) {
  return new Promise((resolve) => {
    dom.shieldFrom.textContent = String(fromTile);
    dom.shieldTo.textContent = String(toTile);
    dom.modalShield.classList.remove('hidden');
    state.pendingShieldResolve = resolve;
  });
}

async function executeTurn(isBonusReroll = false) {
  if (state.isAnimating || state.gameOver) return;
  const player = state.players[state.currentPlayerIndex];
  if (!player) return;

  state.isAnimating = true;
  if (!isBonusReroll) state.turnsCount += 1;
  updateControlsUI();

  setStatus(`${player.name} is rolling...`);
  const roll = await rollDiceAnimation();
  setStatus(`${player.name} rolled a ${roll}!`);

  // Check exact finish rule
  if (player.pos + roll > 100) {
    const needed = 100 - player.pos;
    setStatus(`${player.name} rolled ${roll} — needs ${needed} to win!`);
    await sleep(750);
    advanceTurn(false);
    return;
  }

  // Step-by-step hop animation
  for (let step = 0; step < roll; step++) {
    player.pos += 1;
    audio.playStepHop(step);
    pulseTile(player.pos);
    renderPawns();
    renderPlayersStrip();
    await sleep(210);
  }

  // Check Ladder
  const ladder = LADDER_MAP[player.pos];
  if (ladder) {
    state.laddersClimbed += 1;
    setStatus(`🪜 ${player.name} climbs ladder ${ladder.from} → ${ladder.to}!`);
    const ladderGroup = dom.boardOverlay.querySelector(`[data-ladder-from="${ladder.from}"]`);
    if (ladderGroup) ladderGroup.classList.add('climbing');
    audio.playLadderClimb();
    telegram.haptic('light');

    const pawnEl = document.getElementById(`pawn-${player.id}`);
    if (pawnEl) pawnEl.classList.add('is-climbing');
    player.pos = ladder.to;
    renderPawns();
    renderPlayersStrip();
    await sleep(680);
    if (pawnEl) pawnEl.classList.remove('is-climbing');
    if (ladderGroup) ladderGroup.classList.remove('climbing');
  }

  // Check Snake
  const snake = SNAKE_MAP[player.pos];
  if (snake) {
    state.snakesHit += 1;
    let shielded = false;

    if (!player.isBot && !state.shieldUsedThisMatch) {
      shielded = await askSnakeShield(snake.from, snake.to);
    }

    if (shielded) {
      audio.playShield();
      telegram.haptic('heavy');
      setStatus(`🛡️ ${player.name} blocked the ${snake.name}!`);
      await sleep(700);
    } else {
      setStatus(`🐍 ${snake.name} slides ${player.name} to ${snake.to}!`);
      audio.playSnakeSlide();
      telegram.haptic('heavy');

      const pawnEl = document.getElementById(`pawn-${player.id}`);
      if (pawnEl) pawnEl.classList.add('is-sliding');
      player.pos = snake.to;
      renderPawns();
      renderPlayersStrip();
      await sleep(780);
      if (pawnEl) pawnEl.classList.remove('is-sliding');
    }
  }

  // Check Victory
  if (player.pos === 100) {
    handleVictory(player);
    return;
  }

  // Extra turn on rolling 6
  const gotSix = roll === 6;
  if (gotSix) {
    setStatus(`🎲 ${player.name} rolled a 6! Bonus roll!`);
    await sleep(550);
  }
  advanceTurn(gotSix);
}

function advanceTurn(keepSamePlayer) {
  state.isAnimating = false;
  if (!keepSamePlayer) {
    state.currentPlayerIndex = (state.currentPlayerIndex + 1) % state.players.length;
  }
  renderPlayersStrip();
  renderPawns();
  updateControlsUI();

  const next = state.players[state.currentPlayerIndex];
  if (!keepSamePlayer) {
    setStatus(next.isBot ? `🤖 ${next.name}'s turn...` : `${next.name}'s turn — Roll!`);
  }

  if (next.isBot && !state.gameOver) {
    setTimeout(() => {
      if (!state.gameOver && state.players[state.currentPlayerIndex]?.isBot) {
        executeTurn(false);
      }
    }, 650);
  }
}

function handleVictory(winner) {
  state.gameOver = true;
  state.isAnimating = false;
  updateControlsUI();
  renderPlayersStrip();
  renderPawns();

  audio.playVictory();
  telegram.haptic('heavy');
  launchConfetti();

  setStatus(`🏆 ${winner.name} wins the Jungle Quest!`);
  dom.victoryTitle.textContent = winner.isBot ? `${winner.name} Wins!` : 'Royal Victory!';
  dom.victoryDesc.textContent = `${winner.name} reached tile 100 and claimed the Jungle Crown!`;
  dom.victoryStats.innerHTML = `
    <div><strong>${state.turnsCount}</strong><br/>Turns</div>
    <div><strong>${state.laddersClimbed}</strong><br/>Ladders</div>
    <div><strong>${state.snakesHit}</strong><br/>Snakes</div>
  `;
  dom.modalVictory.classList.remove('hidden');
}

/* ---------------- Confetti Celebration ---------------- */

function launchConfetti() {
  const canvas = dom.confettiCanvas;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const colors = ['#fbbf24', '#22c55e', '#ef4444', '#3b82f6', '#ec4899', '#fef08a'];
  const pieces = Array.from({ length: 95 }, () => ({
    x: Math.random() * canvas.width,
    y: -20 - Math.random() * canvas.height * 0.4,
    w: 7 + Math.random() * 6,
    h: 5 + Math.random() * 6,
    vx: (Math.random() - 0.5) * 3.5,
    vy: 2.5 + Math.random() * 4.2,
    rot: Math.random() * Math.PI * 2,
    vRot: (Math.random() - 0.5) * 0.16,
    color: colors[Math.floor(Math.random() * colors.length)],
  }));

  const startTime = performance.now();
  function frame(now) {
    const elapsed = now - startTime;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let alive = false;

    for (const p of pieces) {
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vRot;
      if (p.y < canvas.height + 30) alive = true;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }

    if (alive && elapsed < 4500) {
      state.confettiRaf = requestAnimationFrame(frame);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }
  state.confettiRaf = requestAnimationFrame(frame);
}

function stopConfetti() {
  if (state.confettiRaf) {
    cancelAnimationFrame(state.confettiRaf);
    state.confettiRaf = null;
  }
  const ctx = dom.confettiCanvas.getContext('2d');
  if (ctx) ctx.clearRect(0, 0, dom.confettiCanvas.width, dom.confettiCanvas.height);
}

/* ---------------- Event Listeners ---------------- */

function bindEvents() {
  // Mode selection buttons
  dom.modalMenu.querySelectorAll('.mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      startMatch(btn.dataset.mode);
    });
  });

  dom.btnRoll.addEventListener('click', () => {
    executeTurn(false);
  });

  dom.btnLuckyReroll.addEventListener('click', async () => {
    if (state.isAnimating || state.gameOver || state.luckyRerollUsed) return;
    audio.playClick();
    dom.btnLuckyReroll.disabled = true;
    await showRewardedAd(showToast);
    state.luckyRerollUsed = true;
    dom.btnLuckyReroll.disabled = false;
    showToast('🍀 Lucky Re-Roll activated!');
    executeTurn(true);
  });

  // Snake Shield Modal actions
  dom.btnUseShield.addEventListener('click', async () => {
    audio.playClick();
    dom.btnUseShield.disabled = true;
    await showRewardedAd(showToast);
    state.shieldUsedThisMatch = true;
    dom.btnUseShield.disabled = false;
    dom.modalShield.classList.add('hidden');
    if (state.pendingShieldResolve) {
      const resolve = state.pendingShieldResolve;
      state.pendingShieldResolve = null;
      resolve(true);
    }
  });

  dom.btnDeclineShield.addEventListener('click', () => {
    audio.playClick();
    dom.modalShield.classList.add('hidden');
    if (state.pendingShieldResolve) {
      const resolve = state.pendingShieldResolve;
      state.pendingShieldResolve = null;
      resolve(false);
    }
  });

  // Mute & Menu
  dom.btnMute.addEventListener('click', () => {
    audio.toggleMute();
    updateMuteUI();
  });

  dom.btnMenu.addEventListener('click', () => {
    audio.playClick();
    dom.btnResume.classList.toggle('hidden', !state.matchActive || state.gameOver);
    dom.modalMenu.classList.remove('hidden');
  });

  dom.btnResume.addEventListener('click', () => {
    audio.playClick();
    dom.modalMenu.classList.add('hidden');
  });

  // Victory Modal
  dom.btnPlayAgain.addEventListener('click', () => {
    if (state.mode) startMatch(state.mode);
  });

  dom.btnVictoryMenu.addEventListener('click', () => {
    audio.playClick();
    dom.modalVictory.classList.add('hidden');
    dom.btnResume.classList.add('hidden');
    dom.modalMenu.classList.remove('hidden');
  });

  // Challenge Friends buttons
  [dom.btnChallenge, dom.btnMenuChallenge, dom.btnVictoryChallenge].forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.playClick();
      telegram.challengeFriends(showToast);
    });
  });
}

/* ---------------- Bootstrap ---------------- */

function init() {
  initTelegramProfile();
  updateMuteUI();
  buildBoardGrid();
  renderBoardOverlay();
  bindEvents();
  updateControlsUI();
}

init();
