// 10x10 Board Geometry, Ladders, and Snakes Definitions
(function (global) {
  'use strict';

  var LADDERS = [
    { from: 4, to: 25 },
    { from: 13, to: 46 },
    { from: 33, to: 49 },
    { from: 42, to: 63 },
    { from: 50, to: 69 },
    { from: 62, to: 81 },
    { from: 74, to: 92 },
    { from: 85, to: 97 },
  ];

  var SNAKES = [
    { from: 27, to: 5, color: '#10b981', stripe: '#065f46', name: 'Emerald Viper' },
    { from: 40, to: 3, color: '#f97316', stripe: '#9a3412', name: 'Coral Cobra' },
    { from: 43, to: 18, color: '#eab308', stripe: '#854d0e', name: 'Golden Python' },
    { from: 54, to: 31, color: '#ec4899', stripe: '#831843', name: 'Orchid Adder' },
    { from: 66, to: 45, color: '#3b82f6', stripe: '#1e3a8a', name: 'Sapphire Serpent' },
    { from: 76, to: 58, color: '#ef4444', stripe: '#7f1d1d', name: 'Crimson Boa' },
    { from: 89, to: 53, color: '#a855f7', stripe: '#581c87', name: 'Amethyst Mamba' },
    { from: 99, to: 41, color: '#dc2626', stripe: '#450a0a', name: 'Royal King Cobra' },
  ];

  var LADDER_MAP = {};
  LADDERS.forEach(function (l) {
    LADDER_MAP[l.from] = l;
  });

  var SNAKE_MAP = {};
  SNAKES.forEach(function (s) {
    SNAKE_MAP[s.from] = s;
  });

  function getTileCoords(tile) {
    var clamped = Math.max(1, Math.min(100, tile));
    var zero = clamped - 1;
    var rowFromBottom = Math.floor(zero / 10);
    var colInRow = zero % 10;
    var col = rowFromBottom % 2 === 0 ? colInRow : 9 - colInRow;
    var rowFromTop = 9 - rowFromBottom;

    return {
      col: col,
      rowFromTop: rowFromTop,
      xPercent: col * 10 + 5,
      yPercent: rowFromTop * 10 + 5,
      svgX: col * 100 + 50,
      svgY: rowFromTop * 100 + 50,
    };
  }

  var PLAYER_PRESETS = [
    { id: 0, key: 'red', label: 'Ruby Red', gradient: 'radial-gradient(circle at 30% 30%, #fca5a5, #dc2626 65%, #7f1d1d)', solid: '#ef4444', short: 'P1' },
    { id: 1, key: 'blue', label: 'Sapphire Blue', gradient: 'radial-gradient(circle at 30% 30%, #93c5fd, #2563eb 65%, #1e3a8a)', solid: '#3b82f6', short: 'P2' },
    { id: 2, key: 'green', label: 'Emerald Green', gradient: 'radial-gradient(circle at 30% 30%, #86efac, #16a34a 65%, #14532d)', solid: '#22c55e', short: 'P3' },
    { id: 3, key: 'gold', label: 'Royal Gold', gradient: 'radial-gradient(circle at 30% 30%, #fef08a, #d97706 65%, #78350f)', solid: '#eab308', short: 'P4' },
  ];

  var BOT_NAMES = ['King Leo', 'Cleo', 'Bongo'];

  global.JungleQuest = global.JungleQuest || {};
  global.JungleQuest.boardData = {
    LADDERS: LADDERS,
    SNAKES: SNAKES,
    LADDER_MAP: LADDER_MAP,
    SNAKE_MAP: SNAKE_MAP,
    getTileCoords: getTileCoords,
    PLAYER_PRESETS: PLAYER_PRESETS,
    BOT_NAMES: BOT_NAMES,
  };
})(window);
