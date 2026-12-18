// Tidefire Duels — keyboard controls.
//
// 1–8 select a hand card, Q/W/E play it into the Ember/Tide/Thorn lane, Space ends the
// turn (the Clash), H toggles help, M mutes, Esc closes overlays / deselects. This module
// only translates keys into intents; main.js decides what they mean in the current screen.

const LANE_KEYS = { q: 'ember', w: 'tide', e: 'thorn' };

/** Translate a keydown event into an intent object, or null when unbound. */
export function keyIntent(event) {
  if (event.metaKey || event.ctrlKey || event.altKey) return null;
  const key = event.key.toLowerCase();
  if (/^[1-8]$/.test(key)) return { type: 'select', index: Number(key) - 1 };
  if (LANE_KEYS[key]) return { type: 'lane', lane: LANE_KEYS[key] };
  if (key === ' ' || key === 'enter') return { type: 'end-turn' };
  if (key === 'h' || key === '?') return { type: 'help' };
  if (key === 'm') return { type: 'mute' };
  if (key === 'escape') return { type: 'escape' };
  return null;
}
