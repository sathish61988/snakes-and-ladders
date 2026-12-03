// Core Game Engine for Snakes & Ladders: Jungle Quest
(function (global) {
  'use strict';

  var jq = global.JungleQuest;
  var audio = jq.audio;
  var telegram = jq.telegram;
  var showRewardedAd = jq.showRewardedAd;
  var boardData = jq.boardData;

  var LADDERS = boardData.LADDERS;
  var SNAKES = boardData.SNAKES;
  var LADDER_MAP = boardData.LADDER_MAP;
  var SNAKE_MAP = boardData.SNAKE_MAP;
  var getTileCoords = boardData.getTileCoords;
  var PLAYER_PRESETS = boardData.PLAYER_PRESETS;
  var BOT_NAMES = boardData.BOT_NAMES;

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var dom = {};

  var state = {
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

  function cacheDom() {
    dom = {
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
  }

  function sleep(ms) {
    return new Promise(function (resolve) {
      setTimeout(resolve, ms);
    });
  }

  function showToast(message) {
    if (state.toastTimer) clearTimeout(state.toastTimer);
    dom.toast.textContent = message;
    dom.toast.classList.remove('hidden');
    state.toastTimer = setTimeout(function () {
      dom.toast.classList.add('hidden');
    }, 2600);
  }

  function updateMuteUI() {
    dom.muteIcon.textContent = audio.isMuted() ? '🔇' : '🔊';
  }

  function initTelegramProfile() {
    var user = telegram.init();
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
    for (var rowTop = 0; rowTop < 10; rowTop++) {
      var rowBottom = 9 - rowTop;
      for (var col = 0; col < 10; col++) {
        var colInRow = rowBottom % 2 === 0 ? col : 9 - col;
        var tileNum = rowBottom * 10 + colInRow + 1;

        var cell = document.createElement('div');
        var tone = (rowTop + col) % 4;
        cell.className = 'board-tile tone-' + tone;
        cell.dataset.tile = String(tileNum);

        if (tileNum === 1) cell.classList.add('tile-start');
        if (tileNum === 100) cell.classList.add('tile-finish');

        var numSpan = document.createElement('span');
        numSpan.textContent = String(tileNum);
        cell.appendChild(numSpan);

        if (tileNum === 1) {
          var startBadge = document.createElement('span');
          startBadge.className = 'tile-badge';
          startBadge.textContent = '🚩';
          cell.appendChild(startBadge);
        } else if (tileNum === 100) {
          var endBadge = document.createElement('span');
          endBadge.className = 'tile-badge';
          endBadge.textContent = '👑';
          cell.appendChild(endBadge);
        }

        dom.boardGrid.appendChild(cell);
      }
    }
  }

  function createSvgEl(tag, attrs) {
    var el = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        el.setAttribute(k, String(attrs[k]));
      });
    }
    return el;
  }

  function drawLadder(ladder) {
    var start = getTileCoords(ladder.from);
    var end = getTileCoords(ladder.to);
    var dx = end.svgX - start.svgX;
    var dy = end.svgY - start.svgY;
    var len = Math.hypot(dx, dy);
    var ux = dx / len;
    var uy = dy / len;
    var px = -uy;
    var py = ux;
    var halfW = 16;

    var g = createSvgEl('g', {
      class: 'ladder-group',
      'data-ladder-from': ladder.from,
    });

    g.appendChild(
      createSvgEl('line', {
        x1: start.svgX + 4,
        y1: start.svgY + 5,
        x2: end.svgX + 4,
        y2: end.svgY + 5,
        stroke: 'rgba(0,0,0,0.22)',
        'stroke-width': 38,
        'stroke-linecap': 'round',
      })
    );

    var rungCount = Math.max(4, Math.floor(len / 42));
    for (var i = 1; i < rungCount; i++) {
      var t = i / rungCount;
      var cx = start.svgX + dx * t;
      var cy = start.svgY + dy * t;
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
          opacity: 0.75,
        })
      );
    }

    [-1, 1].forEach(function (side) {
      var ox = px * halfW * side;
      var oy = py * halfW * side;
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
          stroke: '#f59e0b',
          'stroke-width': 4,
          'stroke-linecap': 'round',
        })
      );
    });

    return g;
  }

  function drawSnake(snake, idx) {
    var head = getTileCoords(snake.from);
    var tail = getTileCoords(snake.to);
    var dx = tail.svgX - head.svgX;
    var dy = tail.svgY - head.svgY;
    var len = Math.hypot(dx, dy);
    var px = -dy / len;
    var py = dx / len;
    var amp = Math.min(68, Math.max(36, len * 0.18)) * (idx % 2 === 0 ? 1 : -1);

    var c1x = head.svgX + dx * 0.33 + px * amp;
    var c1y = head.svgY + dy * 0.33 + py * amp;
    var c2x = head.svgX + dx * 0.68 - px * amp;
    var c2y = head.svgY + dy * 0.68 - py * amp;

    var pathD = 'M ' + head.svgX + ' ' + head.svgY + ' C ' + c1x + ' ' + c1y + ', ' + c2x + ' ' + c2y + ', ' + tail.svgX + ' ' + tail.svgY;

    var g = createSvgEl('g', {
      class: 'snake-group',
      style: 'animation-delay: ' + idx * 0.45 + 's',
    });

    g.appendChild(
      createSvgEl('path', {
        d: pathD,
        fill: 'none',
        stroke: 'rgba(0,0,0,0.24)',
        'stroke-width': 24,
        'stroke-linecap': 'round',
        transform: 'translate(4, 5)',
      })
    );

    g.appendChild(
      createSvgEl('path', {
        d: pathD,
        fill: 'none',
        stroke: snake.stripe,
        'stroke-width': 22,
        'stroke-linecap': 'round',
      })
    );

    g.appendChild(
      createSvgEl('path', {
        d: pathD,
        fill: 'none',
        stroke: snake.color,
        'stroke-width': 15,
        'stroke-linecap': 'round',
      })
    );

    g.appendChild(
      createSvgEl('path', {
        d: pathD,
        fill: 'none',
        stroke: '#fef9c3',
        'stroke-width': 7,
        'stroke-dasharray': '4 18',
        'stroke-linecap': 'round',
        opacity: 0.82,
      })
    );

    var angle = Math.atan2(dy, dx);
    var tx = head.svgX - Math.cos(angle) * 20;
    var ty = head.svgY - Math.sin(angle) * 20;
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

    [-6, 6].forEach(function (offset) {
      var ex = head.svgX + px * offset;
      var ey = head.svgY + py * offset;
      g.appendChild(createSvgEl('circle', { cx: ex, cy: ey, r: 4.5, fill: '#fff' }));
      g.appendChild(createSvgEl('circle', { cx: ex, cy: ey, r: 2.2, fill: '#111827' }));
    });

    return g;
  }

  function renderBoardOverlay() {
    dom.boardOverlay.innerHTML = '';
    LADDERS.forEach(function (l) {
      dom.boardOverlay.appendChild(drawLadder(l));
    });
    SNAKES.forEach(function (s, i) {
      dom.boardOverlay.appendChild(drawSnake(s, i));
    });
  }

  /* ---------------- Pawns & Player Strip ---------------- */

  function renderPlayersStrip() {
    dom.playersStrip.innerHTML = '';
    state.players.forEach(function (p, idx) {
      var chip = document.createElement('div');
      chip.className = 'player-chip' + (idx === state.currentPlayerIndex && !state.gameOver ? ' active' : '');

      var dot = document.createElement('span');
      dot.className = 'chip-pawn-dot';
      dot.style.background = p.gradient;

      var info = document.createElement('div');
      info.className = 'chip-info';

      var name = document.createElement('span');
      name.className = 'chip-name';
      name.textContent = p.isBot ? '🤖 ' + p.name : p.name;

      var tile = document.createElement('span');
      tile.className = 'chip-tile';
      tile.textContent = 'Tile ' + p.pos;

      info.appendChild(name);
      info.appendChild(tile);
      chip.appendChild(dot);
      chip.appendChild(info);
      dom.playersStrip.appendChild(chip);
    });
  }

  function renderPawns() {
    var groups = {};
    state.players.forEach(function (p) {
      if (!groups[p.pos]) groups[p.pos] = [];
      groups[p.pos].push(p);
    });

    var offsets = [
      [0, 0],
      [-2.1, -1.8],
      [2.1, -1.8],
      [-2.1, 2.0],
      [2.1, 2.0],
    ];

    state.players.forEach(function (p, idx) {
      var pawnEl = document.getElementById('pawn-' + p.id);
      if (!pawnEl) {
        pawnEl = document.createElement('div');
        pawnEl.id = 'pawn-' + p.id;
        pawnEl.className = 'pawn';
        pawnEl.style.background = p.gradient;
        var lbl = document.createElement('span');
        lbl.className = 'pawn-label';
        lbl.textContent = p.short;
        pawnEl.appendChild(lbl);
        dom.pawnsLayer.appendChild(pawnEl);
      }

      var coords = getTileCoords(p.pos);
      var siblings = groups[p.pos] || [p];
      var slotIdx = siblings.length === 1 ? 0 : (siblings.indexOf(p) % 4) + 1;
      var ox = offsets[slotIdx][0];
      var oy = offsets[slotIdx][1];

      pawnEl.style.left = coords.xPercent + ox + '%';
      pawnEl.style.top = coords.yPercent + oy + '%';
      pawnEl.classList.toggle('active-pawn', idx === state.currentPlayerIndex && !state.gameOver);
    });
  }

  function updateControlsUI() {
    var player = state.players[state.currentPlayerIndex];
    var isHumanTurn = Boolean(player && !player.isBot && !state.isAnimating && !state.gameOver);

    dom.btnRoll.disabled = !isHumanTurn;
    if (player) {
      dom.btnRollSub.textContent = player.isBot ? player.name + ' thinking...' : player.name + "'s turn";
    } else {
      dom.btnRollSub.textContent = 'Select a mode';
    }

    var showReroll = isHumanTurn && !state.luckyRerollUsed;
    dom.btnLuckyReroll.classList.toggle('hidden', !showReroll);
  }

  function setStatus(text) {
    dom.statusBanner.textContent = text;
  }

  /* ---------------- Match Setup & Turn Flow ---------------- */

  function clonePreset(preset, name, isBot) {
    return {
      id: preset.id,
      gradient: preset.gradient,
      solid: preset.solid,
      short: preset.short,
      name: name,
      isBot: isBot,
      pos: 1,
    };
  }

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

    var firstHumanName = state.tgUser.name || 'Explorer';
    var players = [];

    if (mode === 'bot-2') {
      dom.modeBadge.textContent = '1v1 VS Smart Bot';
      players.push(clonePreset(PLAYER_PRESETS[0], firstHumanName, false));
      players.push(clonePreset(PLAYER_PRESETS[1], BOT_NAMES[0], true));
    } else if (mode === 'bot-4') {
      dom.modeBadge.textContent = '4P VS Smart Bots';
      players.push(clonePreset(PLAYER_PRESETS[0], firstHumanName, false));
      for (var i = 1; i <= 3; i++) {
        players.push(clonePreset(PLAYER_PRESETS[i], BOT_NAMES[i - 1], true));
      }
    } else {
      var count = Number((mode || 'pvp-2').split('-')[1]) || 2;
      dom.modeBadge.textContent = 'Pass & Play (' + count + 'P)';
      players.push(clonePreset(PLAYER_PRESETS[0], firstHumanName, false));
      for (var j = 1; j < count; j++) {
        players.push(clonePreset(PLAYER_PRESETS[j], 'Player ' + (j + 1), false));
      }
    }

    state.players = players;
    dom.diceCube.dataset.face = '1';
    renderPlayersStrip();
    renderPawns();
    updateControlsUI();
    setStatus(players[0].name + "'s turn — Roll the dice!");
  }

  function rollDiceAnimation() {
    audio.playDiceRoll();
    telegram.haptic('medium');
    dom.diceCube.classList.add('rolling');
    return sleep(520).then(function () {
      var roll = Math.floor(Math.random() * 6) + 1;
      dom.diceCube.classList.remove('rolling');
      dom.diceCube.dataset.face = String(roll);
      return sleep(220).then(function () {
        return roll;
      });
    });
  }

  function pulseTile(tileNum) {
    var cell = dom.boardGrid.querySelector('[data-tile="' + tileNum + '"]');
    if (!cell) return;
    cell.classList.remove('tile-highlight');
    void cell.offsetWidth;
    cell.classList.add('tile-highlight');
  }

  function askSnakeShield(fromTile, toTile) {
    return new Promise(function (resolve) {
      dom.shieldFrom.textContent = String(fromTile);
      dom.shieldTo.textContent = String(toTile);
      dom.modalShield.classList.remove('hidden');
      state.pendingShieldResolve = resolve;
    });
  }

  async function executeTurn(isBonusReroll) {
    if (state.isAnimating || state.gameOver) return;
    var player = state.players[state.currentPlayerIndex];
    if (!player) return;

    state.isAnimating = true;
    if (!isBonusReroll) state.turnsCount += 1;
    updateControlsUI();

    setStatus(player.name + ' is rolling...');
    var roll = await rollDiceAnimation();
    setStatus(player.name + ' rolled a ' + roll + '!');

    if (player.pos + roll > 100) {
      var needed = 100 - player.pos;
      setStatus(player.name + ' rolled ' + roll + ' — needs ' + needed + ' to win!');
      await sleep(750);
      advanceTurn(false);
      return;
    }

    for (var step = 0; step < roll; step++) {
      player.pos += 1;
      audio.playStepHop(step);
      pulseTile(player.pos);
      renderPawns();
      renderPlayersStrip();
      await sleep(210);
    }

    var ladder = LADDER_MAP[player.pos];
    if (ladder) {
      state.laddersClimbed += 1;
      setStatus('🪜 ' + player.name + ' climbs ladder ' + ladder.from + ' → ' + ladder.to + '!');
      var ladderGroup = dom.boardOverlay.querySelector('[data-ladder-from="' + ladder.from + '"]');
      if (ladderGroup) ladderGroup.classList.add('climbing');
      audio.playLadderClimb();
      telegram.haptic('light');

      var climbPawnEl = document.getElementById('pawn-' + player.id);
      if (climbPawnEl) climbPawnEl.classList.add('is-climbing');
      player.pos = ladder.to;
      renderPawns();
      renderPlayersStrip();
      await sleep(680);
      if (climbPawnEl) climbPawnEl.classList.remove('is-climbing');
      if (ladderGroup) ladderGroup.classList.remove('climbing');
    }

    var snake = SNAKE_MAP[player.pos];
    if (snake) {
      state.snakesHit += 1;
      var shielded = false;

      if (!player.isBot && !state.shieldUsedThisMatch) {
        shielded = await askSnakeShield(snake.from, snake.to);
      }

      if (shielded) {
        audio.playShield();
        telegram.haptic('heavy');
        setStatus('🛡️ ' + player.name + ' blocked the ' + snake.name + '!');
        await sleep(700);
      } else {
        setStatus('🐍 ' + snake.name + ' slides ' + player.name + ' to ' + snake.to + '!');
        audio.playSnakeSlide();
        telegram.haptic('heavy');

        var slidePawnEl = document.getElementById('pawn-' + player.id);
        if (slidePawnEl) slidePawnEl.classList.add('is-sliding');
        player.pos = snake.to;
        renderPawns();
        renderPlayersStrip();
        await sleep(780);
        if (slidePawnEl) slidePawnEl.classList.remove('is-sliding');
      }
    }

    if (player.pos === 100) {
      handleVictory(player);
      return;
    }

    var gotSix = roll === 6;
    if (gotSix) {
      setStatus('🎲 ' + player.name + ' rolled a 6! Bonus roll!');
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

    var next = state.players[state.currentPlayerIndex];
    if (!keepSamePlayer) {
      setStatus(next.isBot ? '🤖 ' + next.name + "'s turn..." : next.name + "'s turn — Roll!");
    }

    if (next.isBot && !state.gameOver) {
      setTimeout(function () {
        var current = state.players[state.currentPlayerIndex];
        if (!state.gameOver && current && current.isBot) {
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

    setStatus('🏆 ' + winner.name + ' wins the Jungle Quest!');
    dom.victoryTitle.textContent = winner.isBot ? winner.name + ' Wins!' : 'Royal Victory!';
    dom.victoryDesc.textContent = winner.name + ' reached tile 100 and claimed the Jungle Crown!';
    dom.victoryStats.innerHTML =
      '<div><strong>' + state.turnsCount + '</strong><br/>Turns</div>' +
      '<div><strong>' + state.laddersClimbed + '</strong><br/>Ladders</div>' +
      '<div><strong>' + state.snakesHit + '</strong><br/>Snakes</div>';
    dom.modalVictory.classList.remove('hidden');
  }

  /* ---------------- Confetti Celebration ---------------- */

  function launchConfetti() {
    var canvas = dom.confettiCanvas;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = global.innerWidth;
    canvas.height = global.innerHeight;

    var colors = ['#fbbf24', '#22c55e', '#ef4444', '#3b82f6', '#ec4899', '#fef08a'];
    var pieces = [];
    for (var i = 0; i < 95; i++) {
      pieces.push({
        x: Math.random() * canvas.width,
        y: -20 - Math.random() * canvas.height * 0.4,
        w: 7 + Math.random() * 6,
        h: 5 + Math.random() * 6,
        vx: (Math.random() - 0.5) * 3.5,
        vy: 2.5 + Math.random() * 4.2,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.16,
        color: colors[Math.floor(Math.random() * colors.length)],
      });
    }

    var startTime = performance.now();
    function frame(now) {
      var elapsed = now - startTime;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      var alive = false;

      for (var k = 0; k < pieces.length; k++) {
        var p = pieces[k];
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
    var ctx = dom.confettiCanvas.getContext('2d');
    if (ctx) ctx.clearRect(0, 0, dom.confettiCanvas.width, dom.confettiCanvas.height);
  }

  /* ---------------- Event Listeners ---------------- */

  function bindEvents() {
    var modeButtons = dom.modalMenu.querySelectorAll('.mode-btn');
    modeButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        startMatch(btn.dataset.mode);
      });
    });

    dom.btnRoll.addEventListener('click', function () {
      executeTurn(false);
    });

    dom.btnLuckyReroll.addEventListener('click', async function () {
      if (state.isAnimating || state.gameOver || state.luckyRerollUsed) return;
      audio.playClick();
      dom.btnLuckyReroll.disabled = true;
      await showRewardedAd(showToast);
      state.luckyRerollUsed = true;
      dom.btnLuckyReroll.disabled = false;
      showToast('🍀 Lucky Re-Roll activated!');
      executeTurn(true);
    });

    dom.btnUseShield.addEventListener('click', async function () {
      audio.playClick();
      dom.btnUseShield.disabled = true;
      await showRewardedAd(showToast);
      state.shieldUsedThisMatch = true;
      dom.btnUseShield.disabled = false;
      dom.modalShield.classList.add('hidden');
      if (state.pendingShieldResolve) {
        var resolve = state.pendingShieldResolve;
        state.pendingShieldResolve = null;
        resolve(true);
      }
    });

    dom.btnDeclineShield.addEventListener('click', function () {
      audio.playClick();
      dom.modalShield.classList.add('hidden');
      if (state.pendingShieldResolve) {
        var resolve = state.pendingShieldResolve;
        state.pendingShieldResolve = null;
        resolve(false);
      }
    });

    dom.btnMute.addEventListener('click', function () {
      audio.toggleMute();
      updateMuteUI();
    });

    dom.btnMenu.addEventListener('click', function () {
      audio.playClick();
      dom.btnResume.classList.toggle('hidden', !state.matchActive || state.gameOver);
      dom.modalMenu.classList.remove('hidden');
    });

    dom.btnResume.addEventListener('click', function () {
      audio.playClick();
      dom.modalMenu.classList.add('hidden');
    });

    dom.btnPlayAgain.addEventListener('click', function () {
      if (state.mode) startMatch(state.mode);
    });

    dom.btnVictoryMenu.addEventListener('click', function () {
      audio.playClick();
      dom.modalVictory.classList.add('hidden');
      dom.btnResume.classList.add('hidden');
      dom.modalMenu.classList.remove('hidden');
    });

    [dom.btnChallenge, dom.btnMenuChallenge, dom.btnVictoryChallenge].forEach(function (btn) {
      btn.addEventListener('click', function () {
        audio.playClick();
        telegram.challengeFriends(showToast);
      });
    });
  }

  /* ---------------- Bootstrap ---------------- */

  function init() {
    cacheDom();
    initTelegramProfile();
    updateMuteUI();
    buildBoardGrid();
    renderBoardOverlay();
    bindEvents();
    updateControlsUI();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
