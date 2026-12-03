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
    selectedPawnIndex: 0,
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
    fireflyRaf: null,
    heroRaf: null,
  };

  function cacheDom() {
    dom = {
      jungleBgCanvas: document.getElementById('jungle-bg-canvas'),
      heroShowcaseCanvas: document.getElementById('hero-showcase-canvas'),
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
      btnLobbyMute: document.getElementById('btn-lobby-mute'),
      lobbyMuteIcon: document.getElementById('lobby-mute-icon'),
      btnLobbyHelp: document.getElementById('btn-lobby-help'),
      modalRules: document.getElementById('modal-rules'),
      btnCloseRules: document.getElementById('btn-close-rules'),
      pawnSwatches: document.getElementById('pawn-swatches'),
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
      lobbyAvatar: document.getElementById('lobby-avatar'),
      lobbyAvatarFallback: document.getElementById('lobby-avatar-fallback'),
      lobbyUsername: document.getElementById('lobby-username'),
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
    var icon = audio.isMuted() ? '🔇' : '🔊';
    dom.muteIcon.textContent = icon;
    if (dom.lobbyMuteIcon) dom.lobbyMuteIcon.textContent = icon;
  }

  function initTelegramProfile() {
    var user = telegram.init();
    state.tgUser = user;
    dom.tgUsername.textContent = user.name;
    if (dom.lobbyUsername) dom.lobbyUsername.textContent = user.name;

    if (user.avatarUrl) {
      dom.tgAvatar.src = user.avatarUrl;
      dom.tgAvatar.classList.remove('hidden');
      dom.tgAvatarFallback.classList.add('hidden');
      if (dom.lobbyAvatar && dom.lobbyAvatarFallback) {
        dom.lobbyAvatar.src = user.avatarUrl;
        dom.lobbyAvatar.classList.remove('hidden');
        dom.lobbyAvatarFallback.classList.add('hidden');
      }
    } else {
      dom.tgAvatarFallback.textContent = user.initials || '🌴';
      if (dom.lobbyAvatarFallback) dom.lobbyAvatarFallback.textContent = user.initials || '🌴';
    }
  }

  /* ---------------- Procedural Sunlit Jungle & Firefly Backdrop ---------------- */

  function initJungleAtmosphere() {
    var canvas = dom.jungleBgCanvas;
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    function resize() {
      canvas.width = global.innerWidth;
      canvas.height = global.innerHeight;
    }
    resize();
    global.addEventListener('resize', resize);

    var fireflies = [];
    for (var i = 0; i < 24; i++) {
      fireflies.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        r: 1.5 + Math.random() * 2.5,
        vx: (Math.random() - 0.5) * 0.35,
        vy: -0.15 - Math.random() * 0.3,
        phase: Math.random() * Math.PI * 2,
      });
    }

    function renderFrame(now) {
      var w = canvas.width;
      var h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Subtle sunlit beams from top
      var beam = ctx.createRadialGradient(w * 0.5, h * 0.05, 10, w * 0.5, h * 0.25, Math.max(w, h) * 0.65);
      beam.addColorStop(0, 'rgba(254, 240, 138, 0.14)');
      beam.addColorStop(0.5, 'rgba(134, 239, 172, 0.05)');
      beam.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = beam;
      ctx.fillRect(0, 0, w, h);

      // Drifting golden firefly particles
      for (var k = 0; k < fireflies.length; k++) {
        var f = fireflies[k];
        f.x += f.vx + Math.sin(now * 0.001 + f.phase) * 0.2;
        f.y += f.vy;
        if (f.y < -12) f.y = h + 12;
        if (f.x < -12) f.x = w + 12;
        if (f.x > w + 12) f.x = -12;

        var alpha = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(now * 0.003 + f.phase));
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r * 2.4, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(253, 224, 71, ' + (alpha * 0.28).toFixed(3) + ')';
        ctx.fill();

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(254, 249, 195, ' + alpha.toFixed(3) + ')';
        ctx.fill();
      }

      state.fireflyRaf = requestAnimationFrame(renderFrame);
    }

    state.fireflyRaf = requestAnimationFrame(renderFrame);
  }

  /* ---------------- Procedural 3D Hero Showcase Canvas ---------------- */

  function initHeroShowcase() {
    var canvas = dom.heroShowcaseCanvas;
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var sparkles = [];
    for (var s = 0; s < 14; s++) {
      sparkles.push({
        x: 20 + Math.random() * 320,
        y: 12 + Math.random() * 94,
        phase: Math.random() * Math.PI * 2,
        size: 2 + Math.random() * 2.5,
      });
    }

    function drawMiniPawn(x, y, cLight, cMid, cDark, scale) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);

      // Contact shadow
      ctx.beginPath();
      ctx.ellipse(0, 14, 12, 4.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.fill();

      // Body
      var bodyGrad = ctx.createLinearGradient(-10, -8, 10, 14);
      bodyGrad.addColorStop(0, cLight);
      bodyGrad.addColorStop(0.55, cMid);
      bodyGrad.addColorStop(1, cDark);
      ctx.beginPath();
      ctx.moveTo(-9, 13);
      ctx.quadraticCurveTo(-8, -4, 0, -6);
      ctx.quadraticCurveTo(8, -4, 9, 13);
      ctx.closePath();
      ctx.fillStyle = bodyGrad;
      ctx.fill();
      ctx.lineWidth = 1.3;
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.stroke();

      // Head
      var headGrad = ctx.createRadialGradient(-2.5, -13, 1, 0, -10, 8);
      headGrad.addColorStop(0, '#ffffff');
      headGrad.addColorStop(0.3, cLight);
      headGrad.addColorStop(1, cDark);
      ctx.beginPath();
      ctx.arc(0, -10, 7, 0, Math.PI * 2);
      ctx.fillStyle = headGrad;
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }

    function drawShowcase(now) {
      var w = canvas.width;
      var h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Rotating sunrays
      ctx.save();
      ctx.translate(w * 0.5, h * 0.55);
      ctx.rotate(now * 0.00025);
      for (var r = 0; r < 12; r++) {
        ctx.rotate((Math.PI * 2) / 12);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-18, -180);
        ctx.lineTo(18, -180);
        ctx.closePath();
        ctx.fillStyle = 'rgba(254, 240, 138, 0.08)';
        ctx.fill();
      }
      ctx.restore();

      // Gleaming Golden Bamboo Ladder (right side)
      ctx.save();
      ctx.translate(275, 62);
      ctx.rotate(0.28);
      for (var rg = -32; rg <= 32; rg += 16) {
        ctx.beginPath();
        ctx.moveTo(-14, rg);
        ctx.lineTo(14, rg);
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#ca8a04';
        ctx.stroke();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#fef08a';
        ctx.stroke();
      }
      [-14, 14].forEach(function (rx) {
        ctx.beginPath();
        ctx.moveTo(rx, -46);
        ctx.lineTo(rx, 46);
        ctx.lineWidth = 6.5;
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#92400e';
        ctx.stroke();
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = '#fde047';
        ctx.stroke();
      });
      ctx.restore();

      // Coiled Royal Emerald-and-Gold Cobra (left-center)
      var bob = Math.sin(now * 0.003) * 2.5;
      ctx.save();
      ctx.translate(82, 66 + bob);
      // Coils shadow
      ctx.beginPath();
      ctx.ellipse(0, 26, 36, 10, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.fill();
      // Coiled body
      var snakeGrad = ctx.createLinearGradient(-30, -20, 30, 25);
      snakeGrad.addColorStop(0, '#4ade80');
      snakeGrad.addColorStop(0.5, '#16a34a');
      snakeGrad.addColorStop(1, '#064e3b');
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-26, 20);
      ctx.bezierCurveTo(-36, 2, 26, 10, 20, -6);
      ctx.bezierCurveTo(16, -20, -14, -18, -6, -34);
      ctx.lineWidth = 14;
      ctx.strokeStyle = '#064e3b';
      ctx.stroke();
      ctx.lineWidth = 10;
      ctx.strokeStyle = snakeGrad;
      ctx.stroke();
      // Gold spots
      ctx.setLineDash([2, 9]);
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#fde047';
      ctx.stroke();
      ctx.setLineDash([]);
      // Cobra head & hood
      ctx.beginPath();
      ctx.ellipse(-6, -36, 12, 10, -0.2, 0, Math.PI * 2);
      ctx.fillStyle = '#22c55e';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#fde047';
      ctx.stroke();
      // Eyes
      [-10, -2].forEach(function (ex) {
        ctx.beginPath();
        ctx.arc(ex, -38, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = '#fef08a';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(ex, -38, 1.1, 0, Math.PI * 2);
        ctx.fillStyle = '#111827';
        ctx.fill();
      });
      // Forked tongue
      ctx.beginPath();
      ctx.moveTo(-14, -32);
      ctx.lineTo(-22, -28);
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = '#ef4444';
      ctx.stroke();
      ctx.restore();

      // 4 Glossy 3D Pawns in center stage
      drawMiniPawn(144, 78 + Math.sin(now * 0.004) * 2, '#fca5a5', '#dc2626', '#7f1d1d', 0.92);
      drawMiniPawn(170, 82 + Math.sin(now * 0.004 + 1) * 2, '#93c5fd', '#2563eb', '#1e3a8a', 0.98);
      drawMiniPawn(196, 80 + Math.sin(now * 0.004 + 2) * 2, '#86efac', '#16a34a', '#14532d', 0.95);
      drawMiniPawn(222, 83 + Math.sin(now * 0.004 + 3) * 2, '#fef08a', '#d97706', '#78350f', 1.0);

      // 3D Ivory-Gold Dice (center-top)
      ctx.save();
      ctx.translate(182, 34 + Math.sin(now * 0.0035) * 3);
      ctx.rotate(Math.sin(now * 0.002) * 0.14);
      ctx.fillStyle = '#fffbeb';
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(-14, -14, 28, 28, 6);
      ctx.fill();
      ctx.stroke();
      // Pips (5)
      [[-6, -6], [6, -6], [0, 0], [-6, 6], [6, 6]].forEach(function (pt, idx) {
        ctx.beginPath();
        ctx.arc(pt[0], pt[1], idx === 2 ? 2.8 : 2.2, 0, Math.PI * 2);
        ctx.fillStyle = idx === 2 ? '#dc2626' : '#1e293b';
        ctx.fill();
      });
      ctx.restore();

      // Animated Sparkles
      for (var i = 0; i < sparkles.length; i++) {
        var sp = sparkles[i];
        var a = 0.25 + 0.75 * Math.abs(Math.sin(now * 0.003 + sp.phase));
        ctx.save();
        ctx.translate(sp.x, sp.y);
        ctx.fillStyle = 'rgba(254, 240, 138, ' + a.toFixed(2) + ')';
        ctx.beginPath();
        ctx.moveTo(0, -sp.size);
        ctx.lineTo(sp.size * 0.35, -sp.size * 0.35);
        ctx.lineTo(sp.size, 0);
        ctx.lineTo(sp.size * 0.35, sp.size * 0.35);
        ctx.lineTo(0, sp.size);
        ctx.lineTo(-sp.size * 0.35, sp.size * 0.35);
        ctx.lineTo(-sp.size, 0);
        ctx.lineTo(-sp.size * 0.35, -sp.size * 0.35);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      state.heroRaf = requestAnimationFrame(drawShowcase);
    }

    state.heroRaf = requestAnimationFrame(drawShowcase);
  }

  /* ---------------- Board & 3D SVG Rendering ---------------- */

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
          startBadge.textContent = '⭐';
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

  function buildSvgDefs() {
    var defs = createSvgEl('defs');

    // Bamboo rail gradient
    var bambooGrad = createSvgEl('linearGradient', { id: 'bamboo-grad', x1: '0%', y1: '0%', x2: '100%', y2: '100%' });
    bambooGrad.appendChild(createSvgEl('stop', { offset: '0%', 'stop-color': '#fef08a' }));
    bambooGrad.appendChild(createSvgEl('stop', { offset: '50%', 'stop-color': '#ca8a04' }));
    bambooGrad.appendChild(createSvgEl('stop', { offset: '100%', 'stop-color': '#713f12' }));
    defs.appendChild(bambooGrad);

    // Metallic gold binding gradient
    var goldBind = createSvgEl('linearGradient', { id: 'gold-bind', x1: '0%', y1: '0%', x2: '100%', y2: '0%' });
    goldBind.appendChild(createSvgEl('stop', { offset: '0%', 'stop-color': '#fef9c3' }));
    goldBind.appendChild(createSvgEl('stop', { offset: '50%', 'stop-color': '#f59e0b' }));
    goldBind.appendChild(createSvgEl('stop', { offset: '100%', 'stop-color': '#92400e' }));
    defs.appendChild(goldBind);

    // Radial gradients for 3D snake heads
    SNAKES.forEach(function (snake, idx) {
      var rad = createSvgEl('radialGradient', { id: 'snake-head-' + idx, cx: '35%', cy: '32%', r: '68%' });
      rad.appendChild(createSvgEl('stop', { offset: '0%', 'stop-color': '#fef9c3', 'stop-opacity': '0.9' }));
      rad.appendChild(createSvgEl('stop', { offset: '28%', 'stop-color': snake.color }));
      rad.appendChild(createSvgEl('stop', { offset: '100%', 'stop-color': snake.stripe }));
      defs.appendChild(rad);
    });

    return defs;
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
    var halfW = 17;

    var g = createSvgEl('g', {
      class: 'ladder-group',
      'data-ladder-from': ladder.from,
    });

    // Soft cast shadow onto tiles
    g.appendChild(
      createSvgEl('line', {
        x1: start.svgX + 6,
        y1: start.svgY + 8,
        x2: end.svgX + 6,
        y2: end.svgY + 8,
        stroke: 'rgba(15, 23, 42, 0.28)',
        'stroke-width': 42,
        'stroke-linecap': 'round',
      })
    );

    // Bamboo rungs + metallic gold bindings
    var rungCount = Math.max(4, Math.floor(len / 40));
    for (var i = 1; i < rungCount; i++) {
      var t = i / rungCount;
      var cx = start.svgX + dx * t;
      var cy = start.svgY + dy * t;
      var x1 = cx - px * halfW;
      var y1 = cy - py * halfW;
      var x2 = cx + px * halfW;
      var y2 = cy + py * halfW;

      // Rung shadow
      g.appendChild(
        createSvgEl('line', {
          x1: x1 + 2,
          y1: y1 + 3,
          x2: x2 + 2,
          y2: y2 + 3,
          stroke: 'rgba(0,0,0,0.25)',
          'stroke-width': 9,
          'stroke-linecap': 'round',
        })
      );

      // Rung cylindrical base
      g.appendChild(
        createSvgEl('line', {
          x1: x1,
          y1: y1,
          x2: x2,
          y2: y2,
          stroke: '#854d0e',
          'stroke-width': 9,
          'stroke-linecap': 'round',
        })
      );

      // Rung specular highlight
      g.appendChild(
        createSvgEl('line', {
          x1: x1,
          y1: y1 - 1,
          x2: x2,
          y2: y2 - 1,
          stroke: '#fde047',
          'stroke-width': 3.5,
          'stroke-linecap': 'round',
        })
      );

      // Metallic gold joint bindings at each rail
      [-1, 1].forEach(function (side) {
        g.appendChild(
          createSvgEl('circle', {
            cx: cx + px * halfW * side,
            cy: cy + py * halfW * side,
            r: 5.2,
            fill: 'url(#gold-bind)',
            stroke: '#78350f',
            'stroke-width': 1.5,
          })
        );
      });
    }

    // Thick 3D cylindrical bamboo side rails
    [-1, 1].forEach(function (side) {
      var ox = px * halfW * side;
      var oy = py * halfW * side;
      // Outer dark wood rim
      g.appendChild(
        createSvgEl('line', {
          x1: start.svgX + ox,
          y1: start.svgY + oy,
          x2: end.svgX + ox,
          y2: end.svgY + oy,
          stroke: '#713f12',
          'stroke-width': 12,
          'stroke-linecap': 'round',
        })
      );
      // Bamboo body
      g.appendChild(
        createSvgEl('line', {
          x1: start.svgX + ox,
          y1: start.svgY + oy,
          x2: end.svgX + ox,
          y2: end.svgY + oy,
          stroke: 'url(#bamboo-grad)',
          'stroke-width': 8,
          'stroke-linecap': 'round',
        })
      );
      // Cylindrical top highlight
      g.appendChild(
        createSvgEl('line', {
          x1: start.svgX + ox - 1.5,
          y1: start.svgY + oy - 1.5,
          x2: end.svgX + ox - 1.5,
          y2: end.svgY + oy - 1.5,
          stroke: '#fef9c3',
          'stroke-width': 2.2,
          'stroke-linecap': 'round',
          opacity: 0.85,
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

    // Soft ambient drop shadow beneath body
    g.appendChild(
      createSvgEl('path', {
        d: pathD,
        fill: 'none',
        stroke: 'rgba(15, 23, 42, 0.3)',
        'stroke-width': 27,
        'stroke-linecap': 'round',
        transform: 'translate(5, 7)',
      })
    );

    // Dark shaded underside rim
    g.appendChild(
      createSvgEl('path', {
        d: pathD,
        fill: 'none',
        stroke: snake.stripe,
        'stroke-width': 24,
        'stroke-linecap': 'round',
      })
    );

    // Plump vibrant mid-body
    g.appendChild(
      createSvgEl('path', {
        d: pathD,
        fill: 'none',
        stroke: snake.color,
        'stroke-width': 17,
        'stroke-linecap': 'round',
      })
    );

    // Scale pattern spots
    g.appendChild(
      createSvgEl('path', {
        d: pathD,
        fill: 'none',
        stroke: '#fef9c3',
        'stroke-width': 8,
        'stroke-dasharray': '3 17',
        'stroke-linecap': 'round',
        opacity: 0.72,
      })
    );

    // 3D Dorsal specular highlight
    g.appendChild(
      createSvgEl('path', {
        d: pathD,
        fill: 'none',
        stroke: 'rgba(255, 255, 255, 0.42)',
        'stroke-width': 4,
        'stroke-linecap': 'round',
        transform: 'translate(-2, -2)',
      })
    );

    // Forked crimson tongue
    var angle = Math.atan2(dy, dx);
    var tx = head.svgX - Math.cos(angle) * 24;
    var ty = head.svgY - Math.sin(angle) * 24;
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

    // Raised 3D Head Shadow
    g.appendChild(
      createSvgEl('circle', {
        cx: head.svgX + 3,
        cy: head.svgY + 4,
        r: 19,
        fill: 'rgba(15, 23, 42, 0.32)',
      })
    );

    // Raised 3D Snake Head
    g.appendChild(
      createSvgEl('circle', {
        cx: head.svgX,
        cy: head.svgY,
        r: 19,
        fill: 'url(#snake-head-' + idx + ')',
        stroke: snake.stripe,
        'stroke-width': 3.2,
      })
    );

    // Glowing golden eyes with vertical slit pupils
    [-6.5, 6.5].forEach(function (offset) {
      var ex = head.svgX + px * offset;
      var ey = head.svgY + py * offset;
      g.appendChild(createSvgEl('circle', { cx: ex, cy: ey, r: 5, fill: '#fef08a', stroke: '#78350f', 'stroke-width': 1 }));
      g.appendChild(createSvgEl('ellipse', { cx: ex, cy: ey, rx: 1.8, ry: 3.6, fill: '#111827' }));
    });

    return g;
  }

  function renderBoardOverlay() {
    dom.boardOverlay.innerHTML = '';
    dom.boardOverlay.appendChild(buildSvgDefs());
    LADDERS.forEach(function (l) {
      dom.boardOverlay.appendChild(drawLadder(l));
    });
    SNAKES.forEach(function (s, i) {
      dom.boardOverlay.appendChild(drawSnake(s, i));
    });
  }

  /* ---------------- 3D Pawns & Player Strip ---------------- */

  function renderPlayersStrip() {
    dom.playersStrip.innerHTML = '';
    state.players.forEach(function (p, idx) {
      var chip = document.createElement('div');
      chip.className = 'player-chip' + (idx === state.currentPlayerIndex && !state.gameOver ? ' active' : '');

      var topRow = document.createElement('div');
      topRow.className = 'chip-top';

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
      tile.textContent = 'Tile ' + p.pos + '/100';

      info.appendChild(name);
      info.appendChild(tile);
      topRow.appendChild(dot);
      topRow.appendChild(info);

      var track = document.createElement('div');
      track.className = 'chip-progress-track';
      var fill = document.createElement('div');
      fill.className = 'chip-progress-fill';
      fill.style.width = Math.max(4, p.pos) + '%';
      track.appendChild(fill);

      chip.appendChild(topRow);
      chip.appendChild(track);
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
      [-2.2, -1.6],
      [2.2, -1.6],
      [-2.2, 1.8],
      [2.2, 1.8],
    ];

    state.players.forEach(function (p, idx) {
      var pawnEl = document.getElementById('pawn-' + p.id);
      if (!pawnEl) {
        pawnEl = document.createElement('div');
        pawnEl.id = 'pawn-' + p.id;
        pawnEl.className = 'pawn';

        var fig = document.createElement('div');
        fig.className = 'pawn-figure';

        var head = document.createElement('div');
        head.className = 'pawn-head';
        head.style.background = p.gradient;

        var body = document.createElement('div');
        body.className = 'pawn-body';
        body.style.background = p.gradient;

        var lbl = document.createElement('span');
        lbl.className = 'pawn-label';
        lbl.textContent = p.short;

        body.appendChild(lbl);
        fig.appendChild(head);
        fig.appendChild(body);
        pawnEl.appendChild(fig);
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

  function triggerPawnHop(playerId) {
    var pawnEl = document.getElementById('pawn-' + playerId);
    if (!pawnEl) return;
    var fig = pawnEl.querySelector('.pawn-figure');
    if (!fig) return;
    fig.classList.remove('is-hopping');
    void fig.offsetWidth;
    fig.classList.add('is-hopping');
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
    var orderedPresets = [PLAYER_PRESETS[state.selectedPawnIndex]];
    PLAYER_PRESETS.forEach(function (preset, idx) {
      if (idx !== state.selectedPawnIndex) orderedPresets.push(preset);
    });
    var players = [];

    if (mode === 'bot-2') {
      dom.modeBadge.textContent = '1v1 VS Smart Bot';
      players.push(clonePreset(orderedPresets[0], firstHumanName, false));
      players.push(clonePreset(orderedPresets[1], BOT_NAMES[0], true));
    } else if (mode === 'bot-4') {
      dom.modeBadge.textContent = '4P VS Smart Bots';
      players.push(clonePreset(orderedPresets[0], firstHumanName, false));
      for (var i = 1; i <= 3; i++) {
        players.push(clonePreset(orderedPresets[i], BOT_NAMES[i - 1], true));
      }
    } else {
      var count = Number((mode || 'pvp-2').split('-')[1]) || 2;
      dom.modeBadge.textContent = 'Pass & Play (' + count + 'P)';
      players.push(clonePreset(orderedPresets[0], firstHumanName, false));
      for (var j = 1; j < count; j++) {
        players.push(clonePreset(orderedPresets[j], 'Player ' + (j + 1), false));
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
    return sleep(540).then(function () {
      var roll = Math.floor(Math.random() * 6) + 1;
      dom.diceCube.classList.remove('rolling');
      dom.diceCube.dataset.face = String(roll);
      return sleep(260).then(function () {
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
      triggerPawnHop(player.id);
      renderPlayersStrip();
      await sleep(220);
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

    if (dom.btnLobbyMute) {
      dom.btnLobbyMute.addEventListener('click', function () {
        audio.toggleMute();
        updateMuteUI();
      });
    }

    if (dom.btnLobbyHelp && dom.modalRules && dom.btnCloseRules) {
      dom.btnLobbyHelp.addEventListener('click', function () {
        audio.playClick();
        dom.modalRules.classList.remove('hidden');
      });
      dom.btnCloseRules.addEventListener('click', function () {
        audio.playClick();
        dom.modalRules.classList.add('hidden');
      });
    }

    if (dom.pawnSwatches) {
      var swatches = dom.pawnSwatches.querySelectorAll('.pawn-swatch');
      swatches.forEach(function (sw) {
        sw.addEventListener('click', function () {
          audio.playClick();
          state.selectedPawnIndex = Number(sw.dataset.pawnIndex) || 0;
          swatches.forEach(function (other) {
            var isSel = other === sw;
            other.classList.toggle('active', isSel);
            other.setAttribute('aria-checked', String(isSel));
          });
        });
      });
    }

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
    initJungleAtmosphere();
    initHeroShowcase();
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
