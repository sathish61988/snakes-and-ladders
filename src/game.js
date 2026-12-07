// Core Game Engine for Snakes & Ladders: Jungle Quest
(function (global) {
  'use strict';

  var jq = global.JungleQuest;
  var audio = jq.audio;
  var telegram = jq.telegram;
  var triggerHaptic = global.triggerHaptic || function (evt) { telegram.triggerHaptic(evt); };
  var showRewardedAd = jq.showRewardedAd;
  var boardData = jq.boardData;
  var mp = jq.mp;
  var mpUtils = jq.mpUtils;

  var LADDERS = boardData.LADDERS;
  var SNAKES = boardData.SNAKES;
  var LADDER_MAP = boardData.LADDER_MAP;
  var SNAKE_MAP = boardData.SNAKE_MAP;
  var getTileCoords = boardData.getTileCoords;
  var PLAYER_PRESETS = boardData.PLAYER_PRESETS;
  var BOT_NAMES = boardData.BOT_NAMES;

  var POKE_COOLDOWN_MS = 2000;
  var POKE_PHRASES = [
    { text: 'Hey, quick!', emoji: '⏰' },
    { text: 'Roll fast!', emoji: '🎲' },
    { text: 'Too slow!', emoji: '🐢' },
    { text: 'Watch out!', emoji: '👀' },
    { text: 'Haha, missed!', emoji: '😂' },
    { text: 'Boom! Incoming!', emoji: '💥' },
    { text: 'Oops! Unlucky!', emoji: '😜' },
    { text: 'Nice move!', emoji: '👏' },
  ];

  var dom = {};

  var state = {
    tgUser: { name: 'Explorer', avatarUrl: null, initials: 'EX' },
    selectedPawnIndex: 0,
    pvpSetup: [],
    onlineCount: 2,
    mode: null,
    players: [],
    currentPlayerIndex: 0,
    isAnimating: false,
    isDiceRolling: false,
    gameOver: false,
    matchActive: false,
    shieldUsedThisMatch: false,
    luckyRerollUsed: false,
    turnsCount: 0,
    laddersClimbed: 0,
    snakesHit: 0,
    pendingShieldResolve: null,
    pendingRemoteShieldResolve: null,
    toastTimer: null,
    pokeBubbleTimer: null,
    botIdlePokeTimer: null,
    botEventPokeTimer: null,
    matchTimerInterval: null,
    matchElapsedSec: 0,
    matchTimerRunning: false,
    isGamePaused: false,
    hasMadeFirstMove: false,
    tier: (function () {
      try {
        return Math.max(1, parseInt(localStorage.getItem('snakesLadders_tier_v1') || '1', 10) || 1);
      } catch (_) {
        return 1;
      }
    })(),
    modeBaseLabel: 'Royal Safari',
    lastLocalPokeAt: 0,
    lastBotPokeAt: 0,
    activePokeTarget: null,
    pokedUntilByIdx: {},
    confettiRaf: null,
    fireflyRaf: null,
    heroRaf: null,
    boardRaf: null,
    snakeAnim: null,
    activeLadderFrom: null,
    climbSparkles: [],
  };

  function cacheDom() {
    dom = {
      jungleBgCanvas: document.getElementById('jungle-bg-canvas'),
      heroShowcaseCanvas: document.getElementById('hero-showcase-canvas'),
      woodFrame: document.querySelector('.wood-frame'),
      boardGrid: document.getElementById('board-grid'),
      boardOverlay: document.getElementById('board-overlay'),
      pawnsLayer: document.getElementById('pawns-layer'),
      playersStrip: document.getElementById('players-strip'),
      statusBanner: document.getElementById('status-banner'),
      modeBadge: document.getElementById('mode-badge'),
      diceUnit: document.getElementById('dice-unit'),
      dicePedestal: document.getElementById('dice-pedestal'),
      diceScene: document.getElementById('dice-scene'),
      diceCube: document.getElementById('dice-cube'),
      diceTapLabel: document.getElementById('dice-tap-label'),
      btnRoll: document.getElementById('btn-roll'),
      btnRollSub: document.getElementById('btn-roll-sub'),
      btnLuckyReroll: document.getElementById('btn-lucky-reroll'),
      btnChallenge: document.getElementById('btn-challenge'),
      btnMute: document.getElementById('btn-mute'),
      muteIcon: document.getElementById('mute-icon'),
      btnLobbyMute: document.getElementById('btn-lobby-mute'),
      lobbyMuteIcon: document.getElementById('lobby-mute-icon'),
      audioPopover: document.getElementById('audio-popover'),
      btnToggleBgm: document.getElementById('btn-toggle-bgm'),
      btnToggleSfx: document.getElementById('btn-toggle-sfx'),
      bgmStatusPill: document.getElementById('bgm-status-pill'),
      sfxStatusPill: document.getElementById('sfx-status-pill'),
      btnLobbyHelp: document.getElementById('btn-lobby-help'),
      modalRules: document.getElementById('modal-rules'),
      btnCloseRules: document.getElementById('btn-close-rules'),
      pawnSwatches: document.getElementById('pawn-swatches'),
      btnMenu: document.getElementById('btn-menu'),
      modalMenu: document.getElementById('modal-menu'),
      passPlaySetupModal: document.getElementById('passPlaySetupModal'),
      passPlayRows: document.getElementById('pass-play-rows'),
      btnPvpStart: document.getElementById('btn-pvp-start'),
      btnPvpBack: document.getElementById('btn-pvp-back'),
      onlineCountSelector: document.getElementById('online-count-selector'),
      btnCreateRoom: document.getElementById('btn-create-room'),
      inputRoomCode: document.getElementById('input-room-code'),
      btnJoinRoom: document.getElementById('btn-join-room'),
      modalWaiting: document.getElementById('modal-waiting'),
      waitingRoomCode: document.getElementById('waiting-room-code'),
      waitingPlayersList: document.getElementById('waiting-players-list'),
      waitingStatusText: document.getElementById('waiting-status-text'),
      btnStartOnline: document.getElementById('btn-start-online'),
      btnCopyRoom: document.getElementById('btn-copy-room'),
      btnInviteRoom: document.getElementById('btn-invite-room'),
      btnLeaveRoom: document.getElementById('btn-leave-room'),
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
      pokePopover: document.getElementById('poke-popover'),
      pokePopoverTitle: document.getElementById('poke-popover-title'),
      pokePopoverClose: document.getElementById('poke-popover-close'),
      pokePhrasesGrid: document.getElementById('poke-phrases-grid'),
      pokeBubble: document.getElementById('poke-bubble'),
      pokeBubbleText: document.getElementById('poke-bubble-text'),
      pokeFxLayer: document.getElementById('poke-fx-layer'),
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
    if (dom.bgmStatusPill) {
      var bgmOn = !audio.isBgmMuted();
      dom.bgmStatusPill.textContent = bgmOn ? 'ON' : 'OFF';
      dom.bgmStatusPill.className = 'audio-pill ' + (bgmOn ? 'on' : 'off');
    }
    if (dom.sfxStatusPill) {
      var sfxOn = !audio.isSfxMuted();
      dom.sfxStatusPill.textContent = sfxOn ? 'ON' : 'OFF';
      dom.sfxStatusPill.className = 'audio-pill ' + (sfxOn ? 'on' : 'off');
    }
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

  /* ---------------- 60fps Canvas Snakes, Ladders & Sparkles ---------------- */

  function evalCubic(p0, c1, c2, p1, t) {
    var u = 1 - t;
    var tt = t * t;
    var uu = u * u;
    var uuu = uu * u;
    var ttt = tt * t;
    return {
      x: uuu * p0.x + 3 * uu * t * c1.x + 3 * u * tt * c2.x + ttt * p1.x,
      y: uuu * p0.y + 3 * uu * t * c1.y + 3 * u * tt * c2.y + ttt * p1.y,
    };
  }

  function getSnakeCurve(snake, idx) {
    var headCoords = getTileCoords(snake.from);
    var tailCoords = getTileCoords(snake.to);
    var head = { x: headCoords.svgX, y: headCoords.svgY };
    var tail = { x: tailCoords.svgX, y: tailCoords.svgY };
    var dx = tail.x - head.x;
    var dy = tail.y - head.y;
    var len = Math.hypot(dx, dy);
    var px = -dy / len;
    var py = dx / len;
    var amp = Math.min(68, Math.max(36, len * 0.18)) * (idx % 2 === 0 ? 1 : -1);

    return {
      head: head,
      tail: tail,
      c1: { x: head.x + dx * 0.33 + px * amp, y: head.y + dy * 0.33 + py * amp },
      c2: { x: head.x + dx * 0.68 - px * amp, y: head.y + dy * 0.68 - py * amp },
      px: px,
      py: py,
      dx: dx,
      dy: dy,
      len: len,
    };
  }

  function drawCanvasLadder(ctx, ladder, idx, now) {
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
    var isClimbingThis = state.activeLadderFrom === ladder.from;

    ctx.save();
    ctx.lineCap = 'round';

    if (isClimbingThis) {
      ctx.shadowColor = '#fde047';
      ctx.shadowBlur = 18;
    }

    // Soft cast shadow onto tiles
    ctx.beginPath();
    ctx.moveTo(start.svgX + 6, start.svgY + 8);
    ctx.lineTo(end.svgX + 6, end.svgY + 8);
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.25)';
    ctx.lineWidth = 40;
    ctx.stroke();

    // Rungs + gold bindings
    var rungCount = Math.max(4, Math.floor(len / 40));
    for (var i = 1; i < rungCount; i++) {
      var t = i / rungCount;
      var cx = start.svgX + dx * t;
      var cy = start.svgY + dy * t;
      var x1 = cx - px * halfW;
      var y1 = cy - py * halfW;
      var x2 = cx + px * halfW;
      var y2 = cy + py * halfW;

      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = '#854d0e';
      ctx.lineWidth = 9;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(x1, y1 - 1);
      ctx.lineTo(x2, y2 - 1);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3.5;
      ctx.stroke();

      [-1, 1].forEach(function (side) {
        ctx.beginPath();
        ctx.arc(cx + px * halfW * side, cy + py * halfW * side, 5.2, 0, Math.PI * 2);
        ctx.fillStyle = '#f59e0b';
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = '#78350f';
        ctx.stroke();
      });
    }

    // Side rails
    var railGrad = ctx.createLinearGradient(start.svgX, start.svgY, end.svgX, end.svgY);
    railGrad.addColorStop(0, '#fef08a');
    railGrad.addColorStop(0.5, '#ca8a04');
    railGrad.addColorStop(1, '#713f12');

    [-1, 1].forEach(function (side) {
      var ox = px * halfW * side;
      var oy = py * halfW * side;

      ctx.beginPath();
      ctx.moveTo(start.svgX + ox, start.svgY + oy);
      ctx.lineTo(end.svgX + ox, end.svgY + oy);
      ctx.strokeStyle = '#713f12';
      ctx.lineWidth = 12;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(start.svgX + ox, start.svgY + oy);
      ctx.lineTo(end.svgX + ox, end.svgY + oy);
      ctx.strokeStyle = railGrad;
      ctx.lineWidth = 8;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(start.svgX + ox - 1.5, start.svgY + oy - 1.5);
      ctx.lineTo(end.svgX + ox - 1.5, end.svgY + oy - 1.5);
      ctx.strokeStyle = 'rgba(254, 249, 195, 0.85)';
      ctx.lineWidth = 2.2;
      ctx.stroke();
    });

    // Upward-travelling golden light shimmer
    var shimmerT = (now * 0.00055 + idx * 0.17) % 1;
    var sx = start.svgX + dx * shimmerT;
    var sy = start.svgY + dy * shimmerT;
    var shimGrad = ctx.createRadialGradient(sx, sy, 2, sx, sy, 34);
    shimGrad.addColorStop(0, 'rgba(254, 249, 195, 0.85)');
    shimGrad.addColorStop(0.5, 'rgba(253, 224, 71, 0.35)');
    shimGrad.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = shimGrad;
    ctx.beginPath();
    ctx.arc(sx, sy, 34, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawCanvasSnake(ctx, snake, idx, now, activeHumanPos) {
    var curve = getSnakeCurve(snake, idx);
    var isDanger = activeHumanPos !== null && snake.from - activeHumanPos >= 1 && snake.from - activeHumanPos <= 6;
    var anim = state.snakeAnim && state.snakeAnim.snakeFrom === snake.from ? state.snakeAnim : null;

    // Sample 28 points with sinusoidal breathing/slithering ripple
    var pts = [];
    var steps = 28;
    for (var i = 0; i <= steps; i++) {
      var t = i / steps;
      var basePt = evalCubic(curve.head, curve.c1, curve.c2, curve.tail, t);
      var ripple = Math.sin(now * 0.0042 + t * 8.2 + idx * 1.3) * 10.5 * Math.sin(t * Math.PI);
      pts.push({
        x: basePt.x + curve.px * ripple,
        y: basePt.y + curve.py * ripple,
      });
    }

    function tracePts(offsetX, offsetY) {
      ctx.beginPath();
      ctx.moveTo(pts[0].x + offsetX, pts[0].y + offsetY);
      for (var k = 1; k < pts.length; k++) {
        ctx.lineTo(pts[k].x + offsetX, pts[k].y + offsetY);
      }
    }

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Ambient drop shadow
    tracePts(5, 7);
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.36)';
    ctx.lineWidth = 30;
    ctx.stroke();

    // Outer dark stripe rim
    tracePts(0, 0);
    ctx.strokeStyle = snake.stripe;
    ctx.lineWidth = 27;
    ctx.stroke();

    // Plump vibrant mid-body
    tracePts(0, 0);
    ctx.strokeStyle = snake.color;
    ctx.lineWidth = 19;
    ctx.stroke();

    // Scale spots
    ctx.setLineDash([3, 17]);
    tracePts(0, 0);
    ctx.strokeStyle = 'rgba(254, 249, 195, 0.72)';
    ctx.lineWidth = 7.5;
    ctx.stroke();
    ctx.setLineDash([]);

    // Dorsal specular highlight
    tracePts(-2, -2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
    ctx.lineWidth = 3.8;
    ctx.stroke();

    // Swallow-bulge lump travelling down curve
    if (anim && anim.type === 'swallow') {
      var bt = Math.min(1, (now - anim.startTime) / anim.duration);
      var bIdx = Math.min(steps - 1, Math.floor(bt * steps));
      var frac = bt * steps - bIdx;
      var bx = pts[bIdx].x + (pts[bIdx + 1].x - pts[bIdx].x) * frac;
      var by = pts[bIdx].y + (pts[bIdx + 1].y - pts[bIdx].y) * frac;
      var bulgeGrad = ctx.createRadialGradient(bx - 5, by - 5, 3, bx, by, 24);
      bulgeGrad.addColorStop(0, '#fef9c3');
      bulgeGrad.addColorStop(0.35, snake.color);
      bulgeGrad.addColorStop(1, snake.stripe);
      ctx.beginPath();
      ctx.arc(bx, by, 23, 0, Math.PI * 2);
      ctx.fillStyle = bulgeGrad;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = snake.stripe;
      ctx.stroke();
    }

    // Head position with bite lunge or stunned recoil
    var hx = pts[0].x;
    var hy = pts[0].y;
    var angle = Math.atan2(curve.dy, curve.dx);
    if (anim && anim.type === 'bite') {
      var biteP = Math.sin(Math.min(1, (now - anim.startTime) / 360) * Math.PI);
      hx -= Math.cos(angle) * 14 * biteP;
      hy -= Math.sin(angle) * 14 * biteP;
    } else if (anim && anim.type === 'stunned') {
      var stunP = Math.sin(Math.min(1, (now - anim.startTime) / 600) * Math.PI);
      hx += Math.cos(angle) * 12 * stunP;
      hy += Math.sin(angle) * 12 * stunP;
    }

    // Danger proximity warning aura
    if (isDanger) {
      var pulse = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(now * 0.009));
      var warnGrad = ctx.createRadialGradient(hx, hy, 12, hx, hy, 44);
      warnGrad.addColorStop(0, 'rgba(239, 68, 68, ' + pulse.toFixed(2) + ')');
      warnGrad.addColorStop(0.6, 'rgba(245, 158, 11, ' + (pulse * 0.55).toFixed(2) + ')');
      warnGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = warnGrad;
      ctx.beginPath();
      ctx.arc(hx, hy, 44, 0, Math.PI * 2);
      ctx.fill();
    }

    // Animated red forked-tongue flick
    var tongueFreq = isDanger ? 0.009 : 0.0055;
    var tongueWave = Math.sin(now * tongueFreq + idx * 1.9);
    if (tongueWave > 0.25 || (anim && anim.type === 'bite')) {
      var ext = anim && anim.type === 'bite' ? 1 : (tongueWave - 0.25) / 0.75;
      var tLen = 14 + ext * 14;
      var tx = hx - Math.cos(angle) * tLen;
      var ty = hy - Math.sin(angle) * tLen;
      ctx.beginPath();
      ctx.moveTo(hx, hy);
      ctx.lineTo(tx, ty);
      // Fork tips
      ctx.lineTo(tx - Math.cos(angle + 0.45) * 7, ty - Math.sin(angle + 0.45) * 7);
      ctx.moveTo(tx, ty);
      ctx.lineTo(tx - Math.cos(angle - 0.45) * 7, ty - Math.sin(angle - 0.45) * 7);
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    // Head shadow
    ctx.beginPath();
    ctx.arc(hx + 3, hy + 4, 20, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.32)';
    ctx.fill();

    // Raised 3D Snake Head
    var headGrad = ctx.createRadialGradient(hx - 6, hy - 6, 2, hx, hy, 22);
    headGrad.addColorStop(0, '#fef9c3');
    headGrad.addColorStop(0.28, snake.color);
    headGrad.addColorStop(1, snake.stripe);
    ctx.beginPath();
    ctx.arc(hx, hy, anim && anim.type === 'bite' ? 23 : 19.5, 0, Math.PI * 2);
    ctx.fillStyle = headGrad;
    ctx.fill();
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = snake.stripe;
    ctx.stroke();

    // Open-jaw mouth during bite
    if (anim && anim.type === 'bite') {
      ctx.beginPath();
      ctx.arc(hx - Math.cos(angle) * 6, hy - Math.sin(angle) * 6, 10, 0, Math.PI * 2);
      ctx.fillStyle = '#7f1d1d';
      ctx.fill();
    }

    // Periodic eye blink
    var blinkCycle = (now * 0.001 + idx * 0.7) % 3.8;
    var isBlinking = blinkCycle > 3.62;

    [-6.8, 6.8].forEach(function (offset) {
      var ex = hx + curve.px * offset;
      var ey = hy + curve.py * offset;
      ctx.save();
      ctx.translate(ex, ey);
      ctx.scale(1, isBlinking ? 0.15 : 1);
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#fef08a';
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = '#78350f';
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, 0, 1.8, 3.6, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#111827';
      ctx.fill();
      ctx.restore();
    });

    // Dizzy stars when stunned by Snake Shield
    if (anim && anim.type === 'stunned') {
      for (var st = 0; st < 3; st++) {
        var sa = now * 0.01 + (st * Math.PI * 2) / 3;
        var sx = hx + Math.cos(sa) * 24;
        var sy = hy - 18 + Math.sin(sa) * 8;
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(sx, sy, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  function spawnClimbSparkles(x, y, count) {
    for (var i = 0; i < (count || 6); i++) {
      state.climbSparkles.push({
        x: x + (Math.random() - 0.5) * 26,
        y: y + (Math.random() - 0.5) * 26,
        vx: (Math.random() - 0.5) * 2.2,
        vy: -0.8 - Math.random() * 1.8,
        life: 1,
        size: 5 + Math.random() * 6,
      });
    }
  }

  function updateAndDrawSparkles(ctx) {
    for (var i = state.climbSparkles.length - 1; i >= 0; i--) {
      var sp = state.climbSparkles[i];
      sp.x += sp.vx;
      sp.y += sp.vy;
      sp.life -= 0.032;
      if (sp.life <= 0) {
        state.climbSparkles.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.translate(sp.x, sp.y);
      ctx.fillStyle = 'rgba(254, 240, 138, ' + sp.life.toFixed(2) + ')';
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
  }

  function startBoardAnimationLoop() {
    var canvas = dom.boardOverlay;
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    function frame(now) {
      state.boardRaf = requestAnimationFrame(frame);
      try {
        ctx.clearRect(0, 0, 1000, 1000);

        var activePlayer = state.players && state.players[state.currentPlayerIndex];
        var activeHumanPos =
          activePlayer && !activePlayer.isBot && !state.gameOver ? activePlayer.pos : null;

        LADDERS.forEach(function (l, i) {
          drawCanvasLadder(ctx, l, i, now);
        });
        SNAKES.forEach(function (s, i) {
          drawCanvasSnake(ctx, s, i, now, activeHumanPos);
        });
        updateAndDrawSparkles(ctx);
      } catch (_) {}
    }

    if (state.boardRaf) cancelAnimationFrame(state.boardRaf);
    state.boardRaf = requestAnimationFrame(frame);
  }

  /* ---------------- 3D Pawns & Player Strip ---------------- */

  function isPlayerPokeable(p) {
    if (!state.matchActive || !p) return false;
    if (state.mode === 'online') return p.peerId !== mp.myPeerId;
    if (state.mode === 'bot-2' || state.mode === 'bot-4') return Boolean(p.isBot);
    return state.players.length >= 2;
  }

  function renderPlayersStrip() {
    dom.playersStrip.innerHTML = '';
    dom.playersStrip.classList.toggle('players-4', state.players.length >= 4);
    var now = Date.now();
    state.players.forEach(function (p, idx) {
      var pokeable = isPlayerPokeable(p);
      var chip = document.createElement('div');
      chip.className =
        'player-chip' +
        (idx === state.currentPlayerIndex && !state.gameOver ? ' active' : '') +
        (pokeable ? ' pokeable' : '') +
        (now < (state.pokedUntilByIdx[idx] || 0) ? ' poked' : '');
      chip.dataset.playerIndex = String(idx);
      if (pokeable) {
        chip.setAttribute('role', 'button');
        chip.tabIndex = 0;
        chip.setAttribute('aria-label', 'Poke ' + p.name);
        var pokeBadge = document.createElement('span');
        pokeBadge.className = 'chip-poke-badge';
        pokeBadge.setAttribute('aria-hidden', 'true');
        pokeBadge.textContent = '💬';
        chip.appendChild(pokeBadge);
      }

      var topRow = document.createElement('div');
      topRow.className = 'chip-top';

      var dot = document.createElement('span');
      dot.className = 'chip-pawn-dot';
      dot.style.background = p.gradient;
      if (p.isBot) dot.textContent = '🤖';

      var info = document.createElement('div');
      info.className = 'chip-info';

      var name = document.createElement('span');
      name.className = 'chip-name';
      name.textContent = p.name;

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

  function isBlockingModalOpen() {
    return Boolean(
      (dom.modalMenu && !dom.modalMenu.classList.contains('hidden')) ||
      (dom.passPlaySetupModal && !dom.passPlaySetupModal.classList.contains('hidden')) ||
      (dom.modalWaiting && !dom.modalWaiting.classList.contains('hidden')) ||
      (dom.modalRules && !dom.modalRules.classList.contains('hidden')) ||
      (dom.modalShield && !dom.modalShield.classList.contains('hidden')) ||
      (dom.modalVictory && !dom.modalVictory.classList.contains('hidden'))
    );
  }

  function canLocalPlayerRollDice() {
    if (!state.matchActive || state.isGamePaused || state.gameOver || state.isAnimating || state.isDiceRolling) return false;
    if (isBlockingModalOpen()) return false;
    var player = state.players[state.currentPlayerIndex];
    if (!player || player.isBot) return false;
    if (state.mode === 'online' && player.peerId !== mp.myPeerId) return false;
    return true;
  }

  function updateControlsUI() {
    var player = state.players[state.currentPlayerIndex];
    var isLocalOnlineTurn =
      state.mode !== 'online' || (player && player.peerId === mp.myPeerId);
    var canRoll = canLocalPlayerRollDice();

    dom.btnRoll.disabled = !canRoll;
    if (dom.dicePedestal) {
      dom.dicePedestal.classList.toggle('can-roll', canRoll);
      dom.dicePedestal.classList.toggle('is-rolling', state.isDiceRolling);
      dom.dicePedestal.classList.toggle('is-disabled', !canRoll);
      dom.dicePedestal.setAttribute('aria-disabled', String(!canRoll));
      dom.dicePedestal.tabIndex = canRoll ? 0 : -1;
    }
    if (dom.diceUnit) {
      dom.diceUnit.classList.toggle('can-roll', canRoll);
      dom.diceUnit.classList.toggle('is-disabled', !canRoll);
    }

    if (dom.diceTapLabel) {
      if (!state.matchActive || !player) {
        dom.diceTapLabel.textContent = 'TAP DICE';
      } else if (state.gameOver) {
        dom.diceTapLabel.textContent = 'DONE';
      } else if (state.isDiceRolling) {
        dom.diceTapLabel.textContent = 'ROLLING...';
      } else if (state.isAnimating) {
        dom.diceTapLabel.textContent = 'MOVING...';
      } else if (player.isBot) {
        dom.diceTapLabel.textContent = 'AI TURN';
      } else if (state.mode === 'online' && !isLocalOnlineTurn) {
        dom.diceTapLabel.textContent = 'WAIT...';
      } else {
        dom.diceTapLabel.textContent = 'TAP DICE';
      }
    }

    if (player) {
      if (player.isBot) {
        dom.btnRollSub.textContent = player.name + ' thinking...';
      } else if (state.mode === 'online' && !isLocalOnlineTurn) {
        dom.btnRollSub.textContent = 'Waiting for ' + player.name + '...';
      } else if (state.isDiceRolling) {
        dom.btnRollSub.textContent = 'Rolling...';
      } else if (state.isAnimating) {
        dom.btnRollSub.textContent = player.name + ' moving...';
      } else {
        dom.btnRollSub.textContent = player.name + "'s turn";
      }
    } else {
      dom.btnRollSub.textContent = 'Select a mode';
    }

    var showReroll = canRoll && !state.luckyRerollUsed;
    dom.btnLuckyReroll.classList.toggle('hidden', !showReroll);
  }

  function setStatus(text) {
    dom.statusBanner.textContent = text;
  }

  /* ---------------- Match Setup & Turn Flow ---------------- */

  function clonePreset(preset, name, isBot, peerId) {
    return {
      id: preset.id,
      gradient: preset.gradient,
      solid: preset.solid,
      short: preset.short,
      name: name,
      isBot: isBot,
      peerId: peerId || null,
      pos: 1,
    };
  }

  function startOnlineMatch(lobbyPlayers) {
    clearPokeTimers();
    closePokePopover();
    hidePokeBubble();
    audio.playClick();
    stopConfetti();
    state.mode = 'online';
    state.currentPlayerIndex = 0;
    state.isAnimating = false;
    state.isDiceRolling = false;
    state.gameOver = false;
    state.isGamePaused = false;
    state.hasMadeFirstMove = false;
    state.matchActive = true;
    document.getElementById('pauseModal')?.classList.add('hidden');
    document.getElementById('btnPauseGame')?.classList.remove('hidden');
    state.lastLocalPokeAt = 0;
    state.lastBotPokeAt = 0;
    state.pokedUntilByIdx = {};
    if (dom.dicePedestal) dom.dicePedestal.classList.remove('is-rolling', 'dice-landed', 'is-pressing');
    state.shieldUsedThisMatch = false;
    state.luckyRerollUsed = false;
    state.turnsCount = 0;
    state.laddersClimbed = 0;
    state.snakesHit = 0;

    dom.pawnsLayer.innerHTML = '';
    dom.modalMenu.classList.add('hidden');
    dom.modalWaiting.classList.add('hidden');
    dom.modalVictory.classList.add('hidden');
    dom.modalShield.classList.add('hidden');

    dom.modeBadge.textContent = 'Live P2P (' + mp.roomCode + ')';
    state.players = lobbyPlayers.map(function (lp) {
      var preset = PLAYER_PRESETS[lp.pawnIndex % PLAYER_PRESETS.length] || PLAYER_PRESETS[0];
      return clonePreset(preset, lp.name, false, lp.peerId);
    });

    dom.diceCube.dataset.face = '1';
    renderPlayersStrip();
    renderPawns();
    updateControlsUI();
    var first = state.players[0];
    setStatus(first ? first.name + "'s turn — Roll the dice!" : 'Match started!');
  }

  function startMatch(mode, customPlayers) {
    if (state.mode === 'online' && mode !== 'online') {
      mp.leave();
    }
    clearPokeTimers();
    closePokePopover();
    hidePokeBubble();
    audio.playClick();
    stopConfetti();
    state.mode = mode;
    state.currentPlayerIndex = 0;
    state.isAnimating = false;
    state.isDiceRolling = false;
    state.gameOver = false;
    state.isGamePaused = false;
    state.hasMadeFirstMove = false;
    state.matchActive = true;
    document.getElementById('pauseModal')?.classList.add('hidden');
    document.getElementById('btnPauseGame')?.classList.remove('hidden');
    state.lastLocalPokeAt = 0;
    state.lastBotPokeAt = 0;
    state.pokedUntilByIdx = {};
    if (dom.dicePedestal) dom.dicePedestal.classList.remove('is-rolling', 'dice-landed', 'is-pressing');
    state.shieldUsedThisMatch = false;
    state.luckyRerollUsed = false;
    state.turnsCount = 0;
    state.laddersClimbed = 0;
    state.snakesHit = 0;

    dom.pawnsLayer.innerHTML = '';
    dom.modalMenu.classList.add('hidden');
    if (dom.passPlaySetupModal) dom.passPlaySetupModal.classList.add('hidden');
    dom.modalVictory.classList.add('hidden');
    dom.modalShield.classList.add('hidden');

    var firstHumanName = state.tgUser.name || 'Explorer';
    var orderedPresets = [PLAYER_PRESETS[state.selectedPawnIndex]];
    PLAYER_PRESETS.forEach(function (preset, idx) {
      if (idx !== state.selectedPawnIndex) orderedPresets.push(preset);
    });
    var players = [];

    if (mode === 'bot-2') {
      state.modeBaseLabel = '1v1 VS Smart Bot';
      players.push(clonePreset(orderedPresets[0], firstHumanName, false));
      players.push(clonePreset(orderedPresets[1], BOT_NAMES[0], true));
    } else if (mode === 'bot-4') {
      state.modeBaseLabel = '4P VS Smart Bots';
      players.push(clonePreset(orderedPresets[0], firstHumanName, false));
      for (var i = 1; i <= 3; i++) {
        players.push(clonePreset(orderedPresets[i], BOT_NAMES[i - 1], true));
      }
    } else if (Array.isArray(customPlayers) && customPlayers.length >= 2) {
      state.modeBaseLabel = 'Pass & Play (' + customPlayers.length + 'P)';
      customPlayers.forEach(function (cp, idx) {
        var preset = PLAYER_PRESETS[cp.colorIndex % PLAYER_PRESETS.length] || PLAYER_PRESETS[idx];
        var cleanName = String(cp.name || '').trim() || ('Player ' + (idx + 1));
        players.push({
          id: idx,
          gradient: preset.gradient,
          solid: preset.solid,
          short: 'P' + (idx + 1),
          name: cleanName,
          isBot: false,
          peerId: null,
          pos: 1,
        });
      });
    } else {
      var count = Number((mode || 'pvp-2').split('-')[1]) || 2;
      state.modeBaseLabel = 'Pass & Play (' + count + 'P)';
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
    startMatchClock();
    scheduleHumanIdlePoke();
  }

  /* ---------------- Pass & Play Setup Modal ---------------- */

  var SWATCH_CLASSES = ['swatch-red', 'swatch-blue', 'swatch-green', 'swatch-gold'];
  var COLOR_SHORT_NAMES = ['Ruby', 'Sapphire', 'Emerald', 'Gold'];

  function renderPassPlayRows() {
    if (!dom.passPlayRows) return;
    dom.passPlayRows.innerHTML = '';

    state.pvpSetup.forEach(function (entry, rowIdx) {
      var row = document.createElement('div');
      row.className = 'pvp-player-row';

      var top = document.createElement('div');
      top.className = 'pvp-row-top';

      var badge = document.createElement('span');
      badge.className = 'pvp-row-badge';
      badge.textContent = 'P' + (rowIdx + 1);

      var input = document.createElement('input');
      input.type = 'text';
      input.maxLength = 16;
      input.className = 'pvp-name-input';
      input.value = entry.name;
      input.placeholder = 'Player ' + (rowIdx + 1);
      input.addEventListener('input', function () {
        entry.name = input.value;
      });

      top.appendChild(badge);
      top.appendChild(input);

      var picks = document.createElement('div');
      picks.className = 'pvp-color-picks';

      for (var cIdx = 0; cIdx < 4; cIdx++) {
        (function (colorIndex) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'pvp-color-btn' + (entry.colorIndex === colorIndex ? ' active' : '');

          var gem = document.createElement('span');
          gem.className = 'swatch-gem ' + SWATCH_CLASSES[colorIndex];

          var lbl = document.createElement('span');
          lbl.textContent = COLOR_SHORT_NAMES[colorIndex];

          btn.appendChild(gem);
          btn.appendChild(lbl);

          btn.addEventListener('click', function () {
            audio.playClick();
            if (entry.colorIndex === colorIndex) return;
            var prevColor = entry.colorIndex;
            // Auto-swap with any other player holding this color so no two share a color
            for (var k = 0; k < state.pvpSetup.length; k++) {
              if (k !== rowIdx && state.pvpSetup[k].colorIndex === colorIndex) {
                state.pvpSetup[k].colorIndex = prevColor;
                break;
              }
            }
            entry.colorIndex = colorIndex;
            renderPassPlayRows();
          });

          picks.appendChild(btn);
        })(cIdx);
      }

      row.appendChild(top);
      row.appendChild(picks);
      dom.passPlayRows.appendChild(row);
    });
  }

  function openPassPlaySetup(count) {
    audio.playClick();
    var numPlayers = Math.max(2, Math.min(4, Number(count) || 2));
    var usedColors = [];
    usedColors.push(state.selectedPawnIndex);
    for (var c = 0; c < 4; c++) {
      if (c !== state.selectedPawnIndex) usedColors.push(c);
    }

    state.pvpSetup = [];
    for (var i = 0; i < numPlayers; i++) {
      state.pvpSetup.push({
        name: i === 0 ? state.tgUser.name || 'Explorer' : 'Player ' + (i + 1),
        colorIndex: usedColors[i],
      });
    }

    renderPassPlayRows();
    dom.modalMenu.classList.add('hidden');
    if (dom.passPlaySetupModal) {
      dom.passPlaySetupModal.classList.remove('hidden');
    }
  }

  function rollDiceAnimation(forcedRoll) {
    state.isDiceRolling = true;
    if (dom.dicePedestal) {
      dom.dicePedestal.classList.remove('dice-landed', 'is-pressing');
      dom.dicePedestal.classList.add('is-rolling');
    }
    updateControlsUI();
    audio.playDiceRoll();
    triggerHaptic('dice_roll');
    dom.diceCube.classList.add('rolling');
    return sleep(460).then(function () {
      var roll = typeof forcedRoll === 'number' ? forcedRoll : Math.floor(Math.random() * 6) + 1;
      dom.diceCube.classList.remove('rolling');
      dom.diceCube.dataset.face = String(roll);
      return sleep(340).then(function () {
        state.isDiceRolling = false;
        if (dom.dicePedestal) {
          dom.dicePedestal.classList.remove('is-rolling');
          dom.dicePedestal.classList.add('dice-landed');
          setTimeout(function () {
            if (dom.dicePedestal) dom.dicePedestal.classList.remove('dice-landed');
          }, 250);
        }
        updateControlsUI();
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

  function waitForRemoteShield() {
    return new Promise(function (resolve) {
      state.pendingRemoteShieldResolve = resolve;
    });
  }

  async function executeTurn(isBonusReroll, forcedRoll) {
    if (state.isAnimating || state.gameOver) return;
    var player = state.players[state.currentPlayerIndex];
    if (!player) return;

    clearTimeout(state.botIdlePokeTimer);

    var rollValue = forcedRoll;
    if (state.mode === 'online' && typeof rollValue !== 'number') {
      if (player.peerId !== mp.myPeerId) return;
      rollValue = Math.floor(Math.random() * 6) + 1;
      mp.send({
        type: 'turn_roll',
        playerIndex: state.currentPlayerIndex,
        roll: rollValue,
        isBonusReroll: Boolean(isBonusReroll),
      });
    }

    state.isAnimating = true;
    if (!isBonusReroll) state.turnsCount += 1;
    updateControlsUI();

    setStatus(player.name + ' is rolling...');
    var roll = await rollDiceAnimation(rollValue);
    setStatus(player.name + ' rolled a ' + roll + '!');

    if (player.pos + roll > 100) {
      var needed = 100 - player.pos;
      setStatus(player.name + ' rolled ' + roll + ' — needs ' + needed + ' to win!');
      if (!player.isBot && isBotMode()) {
        scheduleBotReactionPoke(state.currentPlayerIndex, [POKE_PHRASES[4], POKE_PHRASES[6]], 250);
      }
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
      state.activeLadderFrom = ladder.from;
      setStatus('🪜 ' + player.name + ' climbs ladder ' + ladder.from + ' → ' + ladder.to + '!');
      audio.playLadderClimb();
      triggerHaptic('ladder_climb');

      var lStart = getTileCoords(ladder.from);
      var lEnd = getTileCoords(ladder.to);
      var climbPawnEl = document.getElementById('pawn-' + player.id);
      var climbSteps = 5;
      for (var c = 1; c <= climbSteps; c++) {
        var ct = c / climbSteps;
        if (climbPawnEl) {
          climbPawnEl.style.left = lStart.xPercent + (lEnd.xPercent - lStart.xPercent) * ct + '%';
          climbPawnEl.style.top = lStart.yPercent + (lEnd.yPercent - lStart.yPercent) * ct + '%';
        }
        triggerPawnHop(player.id);
        spawnClimbSparkles(
          lStart.svgX + (lEnd.svgX - lStart.svgX) * ct,
          lStart.svgY + (lEnd.svgY - lStart.svgY) * ct,
          7
        );
        await sleep(145);
      }

      player.pos = ladder.to;
      state.activeLadderFrom = null;
      renderPawns();
      renderPlayersStrip();
      if (isBotMode()) {
        if (player.isBot) {
          var humanTargetIdx = findFirstHumanIndex();
          if (humanTargetIdx >= 0) {
            scheduleBotSpecificPoke(state.currentPlayerIndex, humanTargetIdx, [POKE_PHRASES[5], POKE_PHRASES[3]], 240);
          }
        } else {
          scheduleBotReactionPoke(state.currentPlayerIndex, [POKE_PHRASES[7], POKE_PHRASES[3]], 260);
        }
      }
    }

    var snake = SNAKE_MAP[player.pos];
    if (snake) {
      state.snakesHit += 1;
      // Dramatic snake bite + red warning flash + hiss + haptic + board micro-shake
      state.snakeAnim = { type: 'bite', snakeFrom: snake.from, startTime: performance.now() };
      audio.playSnakeHiss();
      triggerHaptic('snake_bite');
      if (dom.woodFrame) {
        dom.woodFrame.classList.remove('board-shake', 'bite-flash');
        void dom.woodFrame.offsetWidth;
        dom.woodFrame.classList.add('board-shake', 'bite-flash');
      }
      setStatus('🐍 ' + snake.name + ' strikes at ' + player.name + '!');
      await sleep(380);

      var shielded = false;
      if (!player.isBot && !state.shieldUsedThisMatch) {
        if (state.mode === 'online') {
          if (player.peerId === mp.myPeerId) {
            shielded = await askSnakeShield(snake.from, snake.to);
            mp.send({
              type: 'shield_decision',
              playerIndex: state.currentPlayerIndex,
              shielded: shielded,
            });
          } else {
            setStatus('🛡️ Waiting for ' + player.name + "'s Snake Shield...");
            shielded = await waitForRemoteShield();
            if (shielded) state.shieldUsedThisMatch = true;
          }
        } else {
          shielded = await askSnakeShield(snake.from, snake.to);
        }
      }

      if (shielded) {
        state.snakeAnim = { type: 'stunned', snakeFrom: snake.from, startTime: performance.now() };
        audio.playShield();
        telegram.haptic('heavy');
        setStatus('🛡️ ' + player.name + ' stunned the ' + snake.name + '!');
        await sleep(650);
        state.snakeAnim = null;
      } else {
        setStatus('🐍 ' + snake.name + ' swallows ' + player.name + ' to ' + snake.to + '!');
        audio.playSnakeSlide();
        telegram.haptic('heavy');
        if (!player.isBot && isBotMode()) {
          scheduleBotReactionPoke(state.currentPlayerIndex, [POKE_PHRASES[4], POKE_PHRASES[6]], 300);
        }

        var slidePawnEl = document.getElementById('pawn-' + player.id);
        var snakeIdx = SNAKES.indexOf(snake);
        var slideCurve = getSnakeCurve(snake, snakeIdx >= 0 ? snakeIdx : 0);
        state.snakeAnim = { type: 'swallow', snakeFrom: snake.from, startTime: performance.now(), duration: 850 };

        // Smoothly slide the pawn down the snake's curved body from head to tail
        await new Promise(function (resolve) {
          var startTs = performance.now();
          var dur = 850;
          function slideFrame(ts) {
            var p = Math.min(1, (ts - startTs) / dur);
            var pt = evalCubic(slideCurve.head, slideCurve.c1, slideCurve.c2, slideCurve.tail, p);
            if (slidePawnEl) {
              slidePawnEl.style.left = (pt.x / 10) + '%';
              slidePawnEl.style.top = (pt.y / 10) + '%';
              slidePawnEl.style.transform = 'translate(-50%, -82%) scale(' + (1 - 0.15 * Math.sin(p * Math.PI)).toFixed(3) + ')';
            }
            if (p < 1) {
              requestAnimationFrame(slideFrame);
            } else {
              if (slidePawnEl) slidePawnEl.style.transform = '';
              resolve();
            }
          }
          requestAnimationFrame(slideFrame);
        });

        state.snakeAnim = null;
        if (dom.woodFrame) dom.woodFrame.classList.remove('bite-flash');

        player.pos = snake.to;
        if (slidePawnEl) {
          slidePawnEl.classList.add('is-dizzy');
        }
        renderPawns();
        renderPlayersStrip();
        await sleep(520);
        if (slidePawnEl) slidePawnEl.classList.remove('is-dizzy');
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

  /* ---------------- 4-Player Interactive Poke & Banter System ---------------- */

  function isBotMode() {
    return state.mode === 'bot-2' || state.mode === 'bot-4';
  }

  function findFirstHumanIndex() {
    for (var i = 0; i < state.players.length; i++) {
      if (!state.players[i].isBot) return i;
    }
    return -1;
  }

  function clearPokeTimers() {
    clearTimeout(state.botIdlePokeTimer);
    clearTimeout(state.botEventPokeTimer);
    clearInterval(state.matchTimerInterval);
    state.botIdlePokeTimer = null;
    state.botEventPokeTimer = null;
    state.matchTimerInterval = null;
    state.matchTimerRunning = false;
  }

  function updateModeBadgeClock() {
    if (!dom.modeBadge) return;
    var m = Math.floor(state.matchElapsedSec / 60);
    var s = state.matchElapsedSec % 60;
    var clock = String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
    dom.modeBadge.textContent = state.modeBaseLabel + ' • LV ' + state.tier + ' • ⏱️ ' + clock;
  }

  function startMatchClock() {
    clearInterval(state.matchTimerInterval);
    state.matchElapsedSec = 0;
    state.matchTimerRunning = true;
    updateModeBadgeClock();
    state.matchTimerInterval = setInterval(function () {
      if (!state.matchTimerRunning || !state.hasMadeFirstMove || state.isGamePaused || !state.matchActive || state.gameOver) return;
      if (dom.modalMenu && !dom.modalMenu.classList.contains('hidden')) return;
      if (dom.modalVictory && !dom.modalVictory.classList.contains('hidden')) return;
      if (dom.modalShield && !dom.modalShield.classList.contains('hidden')) return;
      state.matchElapsedSec += 1;
      updateModeBadgeClock();
    }, 1000);
  }

  function buildPokePopover() {
    if (!dom.pokePhrasesGrid) return;
    dom.pokePhrasesGrid.innerHTML = '';
    POKE_PHRASES.forEach(function (item, idx) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'poke-phrase-btn';
      btn.dataset.phraseIdx = String(idx);
      btn.textContent = item.text + ' ' + item.emoji;
      dom.pokePhrasesGrid.appendChild(btn);
    });
  }

  function closePokePopover() {
    state.activePokeTarget = null;
    if (dom.pokePopover) dom.pokePopover.classList.add('hidden');
  }

  function hidePokeBubble() {
    clearTimeout(state.pokeBubbleTimer);
    state.pokeBubbleTimer = null;
    if (dom.pokeBubble) dom.pokeBubble.classList.add('hidden');
  }

  function resolvePokeSenderIndex(toIndex) {
    if (state.mode === 'online') {
      for (var i = 0; i < state.players.length; i++) {
        if (state.players[i].peerId === mp.myPeerId) return i;
      }
      return 0;
    }
    if (isBotMode()) {
      var hIdx = findFirstHumanIndex();
      return hIdx >= 0 ? hIdx : 0;
    }
    if (toIndex !== state.currentPlayerIndex) return state.currentPlayerIndex;
    for (var j = 0; j < state.players.length; j++) {
      if (j !== toIndex) return j;
    }
    return 0;
  }

  function openPokePopover(chipEl, toIndex) {
    if (!state.matchActive || !dom.pokePopover || !chipEl) return;
    var target = state.players[toIndex];
    if (!target || !isPlayerPokeable(target)) return;

    if (
      state.activePokeTarget &&
      state.activePokeTarget.toIndex === toIndex &&
      !dom.pokePopover.classList.contains('hidden')
    ) {
      closePokePopover();
      return;
    }

    var fromIndex = resolvePokeSenderIndex(toIndex);
    state.activePokeTarget = { fromIndex: fromIndex, toIndex: toIndex };
    if (dom.pokePopoverTitle) {
      dom.pokePopoverTitle.textContent = 'Poke ' + target.name;
    }

    dom.pokePopover.classList.remove('hidden');
    var chipRect = chipEl.getBoundingClientRect();
    var popW = dom.pokePopover.offsetWidth;
    var popH = dom.pokePopover.offsetHeight;
    var desiredLeft = chipRect.left + chipRect.width / 2 - popW / 2;
    var clampedLeft = Math.max(8, Math.min(global.innerWidth - popW - 8, desiredLeft));
    var clampedTop = Math.min(global.innerHeight - popH - 12, chipRect.bottom + 8);
    dom.pokePopover.style.left = clampedLeft + 'px';
    dom.pokePopover.style.top = clampedTop + 'px';
    hidePokeBubble();

    var arrowEl = dom.pokePopover.querySelector('.poke-popover-arrow');
    if (arrowEl) {
      var arrowX = Math.max(18, Math.min(popW - 18, chipRect.left + chipRect.width / 2 - clampedLeft));
      arrowEl.style.left = arrowX + 'px';
    }
  }

  function spawnPokeParticles(chipEl, emoji) {
    if (!dom.pokeFxLayer || !chipEl) return;
    var rect = chipEl.getBoundingClientRect();
    var cx = rect.left + rect.width / 2;
    var cy = rect.top + rect.height / 2;
    var glyphs = [emoji || '💬', '✨', emoji || '💬'];
    var count = 9;
    for (var i = 0; i < count; i++) {
      var span = document.createElement('span');
      span.className = 'poke-emoji-particle';
      span.textContent = glyphs[i % glyphs.length];
      var angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      var dist = 36 + Math.random() * 42;
      var px = Math.cos(angle) * dist;
      var py = Math.sin(angle) * dist - 14;
      span.style.left = cx + 'px';
      span.style.top = cy + 'px';
      span.style.setProperty('--px', px.toFixed(1) + 'px');
      span.style.setProperty('--py', py.toFixed(1) + 'px');
      span.style.setProperty('--prot', Math.round((Math.random() - 0.5) * 65) + 'deg');
      dom.pokeFxLayer.appendChild(span);
      (function (node) {
        setTimeout(function () {
          if (node && node.parentNode) node.parentNode.removeChild(node);
        }, 1100);
      })(span);
    }
  }

  function showPokeBubble(chipEl, senderName, targetName, text, emoji) {
    if (!dom.pokeBubble || !dom.pokeBubbleText) return;
    var cleanText = String(text || '').trim();
    var cleanEmoji = String(emoji || '').trim();
    var phrase = cleanEmoji && cleanText.indexOf(cleanEmoji) === -1
      ? (cleanText + ' ' + cleanEmoji).trim()
      : cleanText || cleanEmoji;
    dom.pokeBubbleText.textContent = senderName + ' → ' + targetName + ': ' + phrase;
    dom.pokeBubble.classList.remove('hidden');

    var anchorRect = chipEl ? chipEl.getBoundingClientRect() : dom.playersStrip.getBoundingClientRect();
    var bW = dom.pokeBubble.offsetWidth;
    var bH = dom.pokeBubble.offsetHeight;
    var desiredLeft = anchorRect.left + anchorRect.width / 2 - bW / 2;
    var clampedLeft = Math.max(8, Math.min(global.innerWidth - bW - 8, desiredLeft));
    var topPos = Math.min(global.innerHeight - bH - 14, anchorRect.bottom + 9);
    dom.pokeBubble.style.left = clampedLeft + 'px';
    dom.pokeBubble.style.top = topPos + 'px';

    var arrowEl = dom.pokeBubble.querySelector('.poke-bubble-arrow');
    if (arrowEl) {
      var arrowX = Math.max(18, Math.min(bW - 18, anchorRect.left + anchorRect.width / 2 - clampedLeft));
      arrowEl.style.left = arrowX + 'px';
    }

    clearTimeout(state.pokeBubbleTimer);
    state.pokeBubbleTimer = setTimeout(function () {
      dom.pokeBubble.classList.add('hidden');
    }, 2600);
  }

  function triggerPokeEffect(fromIndex, toIndex, text, emoji) {
    if (!state.matchActive) return;
    var sender = state.players[fromIndex];
    var target = state.players[toIndex];
    if (!sender || !target) return;

    var targetChip = dom.playersStrip
      ? dom.playersStrip.querySelector('.player-chip[data-player-index="' + toIndex + '"]')
      : null;

    if (targetChip) {
      state.pokedUntilByIdx[toIndex] = Date.now() + 650;
      targetChip.classList.remove('poked');
      void targetChip.offsetWidth;
      targetChip.classList.add('poked');
      setTimeout(function () {
        if (targetChip) targetChip.classList.remove('poked');
      }, 650);
    }

    if (typeof audio.playPoke === 'function') audio.playPoke();
    telegram.haptic('light');
    spawnPokeParticles(targetChip, emoji);
    showPokeBubble(targetChip, sender.name, target.name, text, emoji);
  }

  function sendLocalPoke(phraseIdx) {
    if (!state.matchActive || !state.activePokeTarget) return;
    var phrase = POKE_PHRASES[phraseIdx];
    if (!phrase) return;

    var now = Date.now();
    var waitMs = POKE_COOLDOWN_MS - (now - state.lastLocalPokeAt);
    if (waitMs > 0) {
      showToast('Wait ' + Math.ceil(waitMs / 1000) + 's before poking again!');
      return;
    }
    state.lastLocalPokeAt = now;

    var fromIndex = state.activePokeTarget.fromIndex;
    var toIndex = state.activePokeTarget.toIndex;
    closePokePopover();
    triggerPokeEffect(fromIndex, toIndex, phrase.text, phrase.emoji);

    if (state.mode === 'online') {
      mp.send({
        type: 'POKE',
        fromIndex: fromIndex,
        toIndex: toIndex,
        text: phrase.text,
        emoji: phrase.emoji,
      });
    }
  }

  function scheduleHumanIdlePoke() {
    clearTimeout(state.botIdlePokeTimer);
    if (!state.matchActive || !isBotMode() || state.gameOver || state.isAnimating) return;
    if (isBlockingModalOpen()) return;
    var cur = state.players[state.currentPlayerIndex];
    if (!cur || cur.isBot) return;

    var botIndices = [];
    for (var i = 0; i < state.players.length; i++) {
      if (state.players[i].isBot) botIndices.push(i);
    }
    if (botIndices.length === 0) return;

    var humanIndex = state.currentPlayerIndex;
    state.botIdlePokeTimer = setTimeout(function () {
      if (!state.matchActive || !isBotMode() || state.gameOver || state.isAnimating) return;
      if (isBlockingModalOpen() || state.currentPlayerIndex !== humanIndex) return;
      if (Date.now() - state.lastBotPokeAt < 4500) return;
      state.lastBotPokeAt = Date.now();
      var fromIndex = botIndices[Math.floor(Math.random() * botIndices.length)];
      var pool = [POKE_PHRASES[0], POKE_PHRASES[1], POKE_PHRASES[2]];
      var pick = pool[Math.floor(Math.random() * pool.length)];
      triggerPokeEffect(fromIndex, humanIndex, pick.text, pick.emoji);
    }, 8500);
  }

  function scheduleBotSpecificPoke(fromIndex, toIndex, pool, delayMs) {
    if (!state.matchActive || !isBotMode()) return;
    if (Date.now() - state.lastBotPokeAt < 4500) return;
    if (fromIndex < 0 || toIndex < 0 || fromIndex === toIndex) return;
    state.lastBotPokeAt = Date.now();
    clearTimeout(state.botEventPokeTimer);
    state.botEventPokeTimer = setTimeout(function () {
      if (!state.matchActive || state.gameOver) return;
      var pick = pool[Math.floor(Math.random() * pool.length)];
      triggerPokeEffect(fromIndex, toIndex, pick.text, pick.emoji);
    }, delayMs || 260);
  }

  function scheduleBotReactionPoke(toIndex, pool, delayMs) {
    if (!state.matchActive || !isBotMode()) return;
    var botIndices = [];
    for (var i = 0; i < state.players.length; i++) {
      if (state.players[i].isBot) botIndices.push(i);
    }
    if (botIndices.length === 0) return;
    var fromIndex = botIndices[Math.floor(Math.random() * botIndices.length)];
    scheduleBotSpecificPoke(fromIndex, toIndex, pool, delayMs);
  }

  function advanceTurn(keepSamePlayer) {
    state.isAnimating = false;
    state.isDiceRolling = false;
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
    } else {
      scheduleHumanIdlePoke();
    }
  }

  function handleVictory(winner) {
    clearPokeTimers();
    closePokePopover();
    state.gameOver = true;
    state.isAnimating = false;
    if (winner && !winner.isBot) {
      state.tier += 1;
      try {
        localStorage.setItem('snakesLadders_tier_v1', String(state.tier));
      } catch (_) {}
    }
    var localWon =
      state.mode === 'online'
        ? Boolean(winner && mp.myPeerId && winner.peerId === mp.myPeerId)
        : Boolean(winner && !winner.isBot);
    if (global.TapZonePrize) {
      global.TapZonePrize.recordMatchEnd({ won: localWon });
    }
    updateControlsUI();
    renderPlayersStrip();
    renderPawns();

    audio.playVictory();
    triggerHaptic('win');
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

  function launchWithPrizeModal(allow1v1, defaultFriendId, startFn) {
    if (global.TapZonePrize) {
      global.TapZonePrize.openModeModal({
        allow1v1: allow1v1,
        defaultFriendId: defaultFriendId || '',
        onStart: startFn,
      });
    } else {
      startFn('free');
    }
  }

  function bindEvents() {
    var modeButtons = dom.modalMenu.querySelectorAll('.mode-btn[data-mode]');
    modeButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var mode = btn.dataset.mode;
        launchWithPrizeModal(true, '', function () {
          startMatch(mode);
        });
      });
    });

    var pvpButtons = dom.modalMenu.querySelectorAll('.pvp-setup-btn[data-pvp-count]');
    pvpButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        openPassPlaySetup(Number(btn.dataset.pvpCount));
      });
    });

    if (dom.btnPvpStart) {
      dom.btnPvpStart.addEventListener('click', function () {
        if (dom.passPlaySetupModal) dom.passPlaySetupModal.classList.add('hidden');
        launchWithPrizeModal(state.pvpSetup.length === 2, '', function () {
          startMatch('pvp-' + state.pvpSetup.length, state.pvpSetup);
        });
      });
    }

    if (dom.btnPvpBack) {
      dom.btnPvpBack.addEventListener('click', function () {
        audio.playClick();
        if (dom.passPlaySetupModal) dom.passPlaySetupModal.classList.add('hidden');
        dom.modalMenu.classList.remove('hidden');
      });
    }

    var diceTouchStart = null;
    var lastDiceTouchAt = 0;

    function handleDiceRollRequest(e) {
      if (e && e._jqDiceHandled) return;
      if (e) e._jqDiceHandled = true;
      if (!canLocalPlayerRollDice()) return;
      if (!state.hasMadeFirstMove) state.hasMadeFirstMove = true;
      executeTurn(false);
    }

    function bindDirectDiceTarget(targetEl) {
      if (!targetEl) return;
      targetEl.addEventListener('touchstart', function (e) {
        if (e._jqDiceTouchStart) return;
        e._jqDiceTouchStart = true;
        if (!canLocalPlayerRollDice()) {
          diceTouchStart = null;
          return;
        }
        var t = e.touches && e.touches[0];
        diceTouchStart = t ? { x: t.clientX, y: t.clientY } : { x: 0, y: 0 };
        if (dom.dicePedestal) dom.dicePedestal.classList.add('is-pressing');
      }, { passive: true });

      targetEl.addEventListener('touchend', function (e) {
        if (e._jqDiceTouchEnd) return;
        e._jqDiceTouchEnd = true;
        if (dom.dicePedestal) dom.dicePedestal.classList.remove('is-pressing');
        if (!diceTouchStart) return;
        var t = e.changedTouches && e.changedTouches[0];
        var dx = t ? Math.abs(t.clientX - diceTouchStart.x) : 0;
        var dy = t ? Math.abs(t.clientY - diceTouchStart.y) : 0;
        diceTouchStart = null;
        if (dx > 20 || dy > 20) return;
        if (!canLocalPlayerRollDice()) return;
        lastDiceTouchAt = Date.now();
        e.preventDefault();
        handleDiceRollRequest(e);
      }, { passive: false });

      targetEl.addEventListener('touchcancel', function () {
        diceTouchStart = null;
        if (dom.dicePedestal) dom.dicePedestal.classList.remove('is-pressing');
      }, { passive: true });

      targetEl.addEventListener('click', function (e) {
        if (Date.now() - lastDiceTouchAt < 450) return;
        handleDiceRollRequest(e);
      });
    }

    bindDirectDiceTarget(dom.diceCube);
    bindDirectDiceTarget(dom.dicePedestal);
    bindDirectDiceTarget(dom.diceTapLabel);

    if (dom.dicePedestal) {
      dom.dicePedestal.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleDiceRollRequest(e);
        }
      });
    }

    dom.btnRoll.addEventListener('click', function (e) {
      handleDiceRollRequest(e);
    });

    dom.btnLuckyReroll.addEventListener('click', function () {
      if (state.isAnimating || state.gameOver || state.luckyRerollUsed) return;
      audio.playClick();
      dom.btnLuckyReroll.disabled = true;
      showRewardedAd(
        function () {
          state.luckyRerollUsed = true;
          dom.btnLuckyReroll.disabled = false;
          audio.playShield();
          showToast('🍀 Lucky Re-Roll activated!');
          executeTurn(true);
        },
        function () {
          dom.btnLuckyReroll.disabled = false;
        }
      );
    });

    dom.btnUseShield.addEventListener('click', function () {
      audio.playClick();
      dom.btnUseShield.disabled = true;
      showRewardedAd(
        function () {
          state.shieldUsedThisMatch = true;
          dom.btnUseShield.disabled = false;
          dom.modalShield.classList.add('hidden');
          if (state.pendingShieldResolve) {
            var resolve = state.pendingShieldResolve;
            state.pendingShieldResolve = null;
            resolve(true);
          }
        },
        function () {
          dom.btnUseShield.disabled = false;
        }
      );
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

    function toggleAudioPopover(e) {
      e.stopPropagation();
      audio.playClick();
      if (dom.audioPopover) {
        dom.audioPopover.classList.toggle('hidden');
      }
    }

    dom.btnMute.addEventListener('click', toggleAudioPopover);

    if (dom.btnLobbyMute) {
      dom.btnLobbyMute.addEventListener('click', toggleAudioPopover);
    }

    if (dom.btnToggleBgm) {
      dom.btnToggleBgm.addEventListener('click', function (e) {
        e.stopPropagation();
        audio.toggleBgm();
        updateMuteUI();
      });
    }

    if (dom.btnToggleSfx) {
      dom.btnToggleSfx.addEventListener('click', function (e) {
        e.stopPropagation();
        audio.toggleSfx();
        updateMuteUI();
      });
    }

    document.addEventListener('click', function (e) {
      if (
        dom.audioPopover &&
        !dom.audioPopover.classList.contains('hidden') &&
        !dom.audioPopover.contains(e.target) &&
        e.target !== dom.btnMute &&
        e.target !== dom.btnLobbyMute
      ) {
        dom.audioPopover.classList.add('hidden');
      }
    });

    if (dom.btnLobbyHelp && dom.modalRules && dom.btnCloseRules) {
      dom.btnLobbyHelp.addEventListener('click', function () {
        audio.playClick();
        closePokePopover();
        clearTimeout(state.botIdlePokeTimer);
        dom.modalRules.classList.remove('hidden');
      });
      dom.btnCloseRules.addEventListener('click', function () {
        audio.playClick();
        dom.modalRules.classList.add('hidden');
        scheduleHumanIdlePoke();
      });
    }

    if (dom.playersStrip) {
      dom.playersStrip.addEventListener('click', function (e) {
        var chip = e.target.closest('.player-chip.pokeable');
        if (!chip) return;
        e.stopPropagation();
        openPokePopover(chip, Number(chip.dataset.playerIndex));
      });
      dom.playersStrip.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        var chip = e.target.closest('.player-chip.pokeable');
        if (!chip) return;
        e.preventDefault();
        e.stopPropagation();
        openPokePopover(chip, Number(chip.dataset.playerIndex));
      });
    }

    if (dom.pokePhrasesGrid) {
      dom.pokePhrasesGrid.addEventListener('click', function (e) {
        var btn = e.target.closest('.poke-phrase-btn');
        if (!btn) return;
        e.stopPropagation();
        sendLocalPoke(Number(btn.dataset.phraseIdx));
      });
    }

    if (dom.pokePopoverClose) {
      dom.pokePopoverClose.addEventListener('click', function (e) {
        e.stopPropagation();
        closePokePopover();
      });
    }

    document.addEventListener('click', function (e) {
      if (!dom.pokePopover || dom.pokePopover.classList.contains('hidden')) return;
      if (dom.pokePopover.contains(e.target) || e.target.closest('.player-chip.pokeable')) return;
      closePokePopover();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closePokePopover();
    });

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
      closePokePopover();
      clearTimeout(state.botIdlePokeTimer);
      dom.btnResume.classList.toggle('hidden', !state.matchActive || state.gameOver);
      dom.modalMenu.classList.remove('hidden');
      updateControlsUI();
    });

    dom.btnResume.addEventListener('click', function () {
      audio.playClick();
      dom.modalMenu.classList.add('hidden');
      updateControlsUI();
      scheduleHumanIdlePoke();
    });

    function showLevelTransitionAd(onComplete) {
      if (state.transitionAdBusy) return;
      state.transitionAdBusy = true;
      state.matchTimerRunning = false;

      var finished = false;
      var fallbackTimer = null;
      function finishOnce() {
        if (finished) return;
        finished = true;
        if (fallbackTimer) clearTimeout(fallbackTimer);
        state.transitionAdBusy = false;
        onComplete();
      }

      var initData = window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData;
      if (!initData || typeof initData !== 'string' || !initData.trim() || !window.Adsgram || typeof window.Adsgram.init !== 'function') {
        finishOnce();
        return;
      }

      fallbackTimer = setTimeout(finishOnce, 5000);
      try {
        var blockId = jq.getAdsgramBlockId ? jq.getAdsgramBlockId() : '64076';
        var adController = window.Adsgram.init({ blockId: blockId });
        if (adController && typeof adController.show === 'function') {
          adController.show()
            .then(finishOnce)
            .catch(finishOnce);
          return;
        }
      } catch (_) {}
      finishOnce();
    }

    function updatePauseSoundBtn() {
      var btn = document.getElementById('btnPauseSound');
      if (btn) btn.textContent = audio.muted ? '🔇 Sound: OFF' : '🔊 Sound: ON';
    }

    function pauseSnakesGame() {
      if (!state.matchActive || state.isGamePaused || state.gameOver || state.transitionAdBusy) return;
      if (dom.modalMenu && !dom.modalMenu.classList.contains('hidden')) return;
      state.isGamePaused = true;
      updatePauseSoundBtn();
      document.getElementById('pauseModal')?.classList.remove('hidden');
    }

    function resumeSnakesGame() {
      if (!state.isGamePaused) return;
      state.isGamePaused = false;
      document.getElementById('pauseModal')?.classList.add('hidden');
    }

    document.getElementById('btnPauseGame')?.addEventListener('click', function () {
      audio.playClick();
      pauseSnakesGame();
    });
    document.getElementById('btnPauseResume')?.addEventListener('click', function () {
      audio.playClick();
      resumeSnakesGame();
    });
    document.getElementById('btnPauseRestart')?.addEventListener('click', function () {
      audio.playClick();
      resumeSnakesGame();
      if (state.mode && state.mode !== 'online') startMatch(state.mode);
    });
    document.getElementById('btnPauseSound')?.addEventListener('click', function () {
      var muted = audio.toggleMute();
      dom.muteIcon.textContent = muted ? '🔇' : '🔊';
      updatePauseSoundBtn();
      if (!muted) audio.playClick();
    });
    document.getElementById('btnPauseLobby')?.addEventListener('click', function () {
      audio.playClick();
      var lobbyUrl = 'https://tapzone-arcade-lobby.vercel.app';
      if (global.Telegram && global.Telegram.WebApp && typeof global.Telegram.WebApp.openLink === 'function') {
        try {
          global.Telegram.WebApp.openLink(lobbyUrl);
          return;
        } catch (_) {}
      }
      global.location.href = lobbyUrl;
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && state.matchActive) {
        if (state.isGamePaused) resumeSnakesGame();
        else pauseSnakesGame();
      }
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && state.matchActive) {
        pauseSnakesGame();
      }
    });

    dom.btnPlayAgain.addEventListener('click', function () {
      if (state.mode === 'online') {
        if (mp.isHost) {
          showLevelTransitionAd(function () {
            mp.send({ type: 'rematch' });
            startOnlineMatch(mp.lobbyPlayers);
          });
        } else {
          showToast('Waiting for host to start rematch...');
        }
        return;
      }
      if (state.mode) {
        showLevelTransitionAd(function () {
          startMatch(state.mode);
        });
      }
    });

    dom.btnVictoryMenu.addEventListener('click', function () {
      audio.playClick();
      clearPokeTimers();
      closePokePopover();
      hidePokeBubble();
      if (state.mode === 'online') {
        mp.leave();
        state.mode = null;
        state.matchActive = false;
      }
      dom.modalVictory.classList.add('hidden');
      dom.btnResume.classList.add('hidden');
      dom.modalMenu.classList.remove('hidden');
    });

    [dom.btnChallenge, dom.btnMenuChallenge, dom.btnVictoryChallenge].forEach(function (btn) {
      btn.addEventListener('click', function () {
        audio.playClick();
        if (state.mode === 'online' && mp.roomCode) {
          mpUtils.inviteFriend(mp.roomCode, showToast);
        } else {
          telegram.challengeFriends(showToast);
        }
      });
    });

    bindOnlineEvents();
  }

  /* ---------------- PeerJS Online Lobby & Sync ---------------- */

  function renderWaitingRoom(info) {
    dom.waitingRoomCode.textContent = info.roomCode;
    dom.waitingPlayersList.innerHTML = '';

    info.players.forEach(function (p) {
      var preset = PLAYER_PRESETS[p.pawnIndex % PLAYER_PRESETS.length] || PLAYER_PRESETS[0];
      var row = document.createElement('div');
      row.className = 'waiting-player-row';

      var left = document.createElement('div');
      left.className = 'waiting-player-left';

      var dot = document.createElement('span');
      dot.className = 'chip-pawn-dot';
      dot.style.background = preset.gradient;

      var nameSpan = document.createElement('span');
      nameSpan.textContent = p.name + (p.peerId === mp.myPeerId ? ' (You)' : '');

      left.appendChild(dot);
      left.appendChild(nameSpan);

      var tag = document.createElement('span');
      tag.className = 'waiting-player-tag';
      tag.textContent = p.isHost ? 'HOST' : 'READY';

      row.appendChild(left);
      row.appendChild(tag);
      dom.waitingPlayersList.appendChild(row);
    });

    var count = info.players.length;
    if (info.isHost) {
      dom.btnStartOnline.classList.remove('hidden');
      dom.btnStartOnline.disabled = count < 2;
      dom.waitingStatusText.textContent =
        count < 2
          ? 'Share code ' + info.roomCode + ' (' + count + '/' + info.maxPlayers + ' joined)'
          : 'Ready! (' + count + '/' + info.maxPlayers + ' joined) — Tap Start Match';
    } else {
      dom.btnStartOnline.classList.add('hidden');
      dom.waitingStatusText.textContent =
        'Connected (' + count + '/' + info.maxPlayers + ') — Waiting for host to start...';
    }

    dom.modalMenu.classList.add('hidden');
    dom.modalWaiting.classList.remove('hidden');
  }

  function bindOnlineEvents() {
    mp.on({
      roomReady: function (info) {
        renderWaitingRoom(info);
      },
      message: function (msg) {
        if (!msg || !msg.type) return;
        if (msg.type === 'start_match') {
          startOnlineMatch(msg.players || mp.lobbyPlayers);
        } else if (msg.type === 'turn_roll') {
          if (msg.playerIndex === state.currentPlayerIndex) {
            executeTurn(Boolean(msg.isBonusReroll), msg.roll);
          }
        } else if (msg.type === 'shield_decision') {
          if (state.pendingRemoteShieldResolve) {
            var res = state.pendingRemoteShieldResolve;
            state.pendingRemoteShieldResolve = null;
            res(Boolean(msg.shielded));
          }
        } else if (msg.type === 'rematch') {
          startOnlineMatch(mp.lobbyPlayers);
        } else if (msg.type === 'POKE') {
          var fromIdx = Number(msg.fromIndex);
          var toIdx = Number(msg.toIndex);
          if (!Number.isInteger(fromIdx) || !Number.isInteger(toIdx) || fromIdx === toIdx) return;
          var safeText = String(msg.text || '').slice(0, 40);
          var safeEmoji = String(msg.emoji || '💬').slice(0, 8);
          triggerPokeEffect(fromIdx, toIdx, safeText, safeEmoji);
        }
      },
      peerLeft: function (info) {
        showToast((info && info.name ? info.name : 'Player') + ' disconnected');
        if (state.pendingRemoteShieldResolve) {
          var res = state.pendingRemoteShieldResolve;
          state.pendingRemoteShieldResolve = null;
          res(false);
        }
        if (info && info.isHostDisconnect && state.mode === 'online') {
          mp.leave();
          state.mode = null;
          state.matchActive = false;
          dom.modalWaiting.classList.add('hidden');
          dom.modalMenu.classList.remove('hidden');
        }
      },
      error: function (errMsg) {
        showToast(errMsg || 'Connection error');
        if (!mp.myPeerId) {
          dom.modalWaiting.classList.add('hidden');
        }
      },
    });

    if (dom.onlineCountSelector) {
      var pills = dom.onlineCountSelector.querySelectorAll('.count-pill');
      pills.forEach(function (pill) {
        pill.addEventListener('click', function () {
          audio.playClick();
          state.onlineCount = Number(pill.dataset.count) || 2;
          pills.forEach(function (p) {
            p.classList.toggle('active', p === pill);
          });
        });
      });
    }

    if (dom.btnCreateRoom) {
      dom.btnCreateRoom.addEventListener('click', function () {
        audio.playClick();
        showToast('Creating P2P room...');
        mp.createRoom(state.onlineCount, {
          name: state.tgUser.name || 'Explorer',
          pawnIndex: state.selectedPawnIndex,
        });
      });
    }

    if (dom.inputRoomCode) {
      dom.inputRoomCode.addEventListener('input', function () {
        dom.inputRoomCode.value = mpUtils.sanitizeCode(dom.inputRoomCode.value);
      });
    }

    if (dom.btnJoinRoom) {
      dom.btnJoinRoom.addEventListener('click', function () {
        audio.playClick();
        var code = mpUtils.sanitizeCode(dom.inputRoomCode ? dom.inputRoomCode.value : '');
        if (code.length !== 5) {
          showToast('Enter a valid 5-letter room code');
          return;
        }
        showToast('Joining room ' + code + '...');
        mp.joinRoom(code, {
          name: state.tgUser.name || 'Explorer',
          pawnIndex: state.selectedPawnIndex,
        });
      });
    }

    if (dom.btnStartOnline) {
      dom.btnStartOnline.addEventListener('click', function () {
        audio.playClick();
        launchWithPrizeModal(true, mp.roomCode || '', function () {
          mp.startOnlineMatch();
        });
      });
    }

    if (dom.btnCopyRoom) {
      dom.btnCopyRoom.addEventListener('click', function () {
        audio.playClick();
        if (mp.roomCode && navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(mp.roomCode).catch(function () {});
        }
        showToast('Room code ' + mp.roomCode + ' copied!');
      });
    }

    if (dom.btnInviteRoom) {
      dom.btnInviteRoom.addEventListener('click', function () {
        audio.playClick();
        mpUtils.inviteFriend(mp.roomCode, showToast);
      });
    }

    if (dom.btnLeaveRoom) {
      dom.btnLeaveRoom.addEventListener('click', function () {
        audio.playClick();
        mp.leave();
        dom.modalWaiting.classList.add('hidden');
        dom.modalMenu.classList.remove('hidden');
      });
    }
  }

  function checkAutoJoinStartParam() {
    var autoCode = mpUtils.getStartRoomCode();
    if (!autoCode) return;
    if (dom.inputRoomCode) dom.inputRoomCode.value = autoCode;
    showToast('Connecting to room ' + autoCode + '...');

    var attempts = 0;
    function tryConnect() {
      if (mp.isAvailable()) {
        mp.joinRoom(autoCode, {
          name: state.tgUser.name || 'Explorer',
          pawnIndex: state.selectedPawnIndex,
        });
      } else if (attempts < 15) {
        attempts += 1;
        setTimeout(tryConnect, 200);
      } else {
        showToast('Online P2P unavailable offline');
      }
    }
    tryConnect();
  }

  /* ---------------- Bootstrap ---------------- */

  function init() {
    cacheDom();
    initJungleAtmosphere();
    initHeroShowcase();
    initTelegramProfile();
    updateMuteUI();
    buildBoardGrid();
    buildPokePopover();
    startBoardAnimationLoop();
    bindEvents();
    updateControlsUI();
    checkAutoJoinStartParam();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
