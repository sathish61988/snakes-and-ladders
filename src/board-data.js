// 10x10 Board Geometry, Ladders, and Snakes Definitions

export const LADDERS = [
  { from: 4, to: 25 },
  { from: 13, to: 46 },
  { from: 33, to: 49 },
  { from: 42, to: 63 },
  { from: 50, to: 69 },
  { from: 62, to: 81 },
  { from: 74, to: 92 },
  { from: 85, to: 97 },
];

export const SNAKES = [
  { from: 27, to: 5, color: '#10b981', stripe: '#065f46', name: 'Emerald Viper' },
  { from: 40, to: 3, color: '#f97316', stripe: '#9a3412', name: 'Coral Cobra' },
  { from: 43, to: 18, color: '#eab308', stripe: '#854d0e', name: 'Golden Python' },
  { from: 54, to: 31, color: '#ec4899', stripe: '#831843', name: 'Orchid Adder' },
  { from: 66, to: 45, color: '#3b82f6', stripe: '#1e3a8a', name: 'Sapphire Serpent' },
  { from: 76, to: 58, color: '#ef4444', stripe: '#7f1d1d', name: 'Crimson Boa' },
  { from: 89, to: 53, color: '#a855f7', stripe: '#581c87', name: 'Amethyst Mamba' },
  { from: 99, to: 41, color: '#dc2626', stripe: '#450a0a', name: 'Royal King Cobra' },
];

export const LADDER_MAP = Object.fromEntries(LADDERS.map((l) => [l.from, l]));
export const SNAKE_MAP = Object.fromEntries(SNAKES.map((s) => [s.from, s]));

/**
 * Returns { col, rowFromTop, xPercent, yPercent, svgX, svgY } for tile 1..100
 */
export function getTileCoords(tile) {
  const clamped = Math.max(1, Math.min(100, tile));
  const zero = clamped - 1;
  const rowFromBottom = Math.floor(zero / 10);
  const colInRow = zero % 10;
  const col = rowFromBottom % 2 === 0 ? colInRow : 9 - colInRow;
  const rowFromTop = 9 - rowFromBottom;

  return {
    col,
    rowFromTop,
    xPercent: col * 10 + 5,
    yPercent: rowFromTop * 10 + 5,
    svgX: col * 100 + 50,
    svgY: rowFromTop * 100 + 50,
  };
}

export const PLAYER_PRESETS = [
  { id: 0, gradient: 'radial-gradient(circle at 30% 30%, #fca5a5, #dc2626 65%, #7f1d1d)', solid: '#ef4444', short: 'P1' },
  { id: 1, gradient: 'radial-gradient(circle at 30% 30%, #93c5fd, #2563eb 65%, #1e3a8a)', solid: '#3b82f6', short: 'P2' },
  { id: 2, gradient: 'radial-gradient(circle at 30% 30%, #fde047, #eab308 65%, #854d0e)', solid: '#eab308', short: 'P3' },
  { id: 3, gradient: 'radial-gradient(circle at 30% 30%, #d8b4fe, #9333ea 65%, #581c87)', solid: '#a855f7', short: 'P4' },
];

export const BOT_NAMES = ['King Leo', 'Cleo', 'Bongo'];
