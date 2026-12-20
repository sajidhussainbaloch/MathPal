/** Emoji + colour pairings for each curriculum strand (safe, static Tailwind classes). */
const STRAND_VISUALS = {
  'Numbers and place value': { emoji: '🔢', tile: 'bg-sky-100', ring: 'ring-sky-200' },
  Addition: { emoji: '➕', tile: 'bg-violet-100', ring: 'ring-violet-200' },
  Subtraction: { emoji: '➖', tile: 'bg-rose-100', ring: 'ring-rose-200' },
  Multiplication: { emoji: '✖️', tile: 'bg-amber-100', ring: 'ring-amber-200' },
  Division: { emoji: '➗', tile: 'bg-emerald-100', ring: 'ring-emerald-200' },
  Fractions: { emoji: '🍕', tile: 'bg-orange-100', ring: 'ring-orange-200' },
  Decimals: { emoji: '🔟', tile: 'bg-cyan-100', ring: 'ring-cyan-200' },
  Percentages: { emoji: '💯', tile: 'bg-pink-100', ring: 'ring-pink-200' },
  Money: { emoji: '🪙', tile: 'bg-yellow-100', ring: 'ring-yellow-200' },
  Time: { emoji: '⏰', tile: 'bg-indigo-100', ring: 'ring-indigo-200' },
  Measurement: { emoji: '📏', tile: 'bg-teal-100', ring: 'ring-teal-200' },
  'Word problems': { emoji: '📖', tile: 'bg-fuchsia-100', ring: 'ring-fuchsia-200' },
};

const FALLBACK = { emoji: '📘', tile: 'bg-brand-100', ring: 'ring-brand-200' };
const AVATAR_EMOJI = { fox: '🦊', owl: '🦉', panda: '🐼', otter: '🦦' };
const AVATAR_TILE = {
  fox: 'bg-orange-100',
  owl: 'bg-violet-100',
  panda: 'bg-slate-100',
  otter: 'bg-sky-100',
};

export function strandVisual(name) {
  return STRAND_VISUALS[name] ?? FALLBACK;
}

export function avatarEmoji(avatar) {
  return AVATAR_EMOJI[avatar] ?? '🦊';
}

export function avatarTile(avatar) {
  return AVATAR_TILE[avatar] ?? 'bg-orange-100';
}

export const AVATAR_OPTIONS = ['fox', 'owl', 'panda', 'otter'];
