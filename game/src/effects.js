// Tidefire Duels — transient visual effects: floating combat numbers, hit shakes,
// lane flashes and end-screen embers. All DOM/CSS driven; the rules never wait on them.

/** Float a damage/heal number up from an element's centre. */
export function floatText(stage, targetEl, text, className) {
  if (!targetEl) return;
  const stageRect = stage.getBoundingClientRect();
  const rect = targetEl.getBoundingClientRect();
  const scale = stageRect.width / 1280;
  const el = document.createElement('div');
  el.className = `float-text ${className}`;
  el.textContent = text;
  el.style.left = `${(rect.left + rect.width / 2 - stageRect.left) / scale}px`;
  el.style.top = `${(rect.top + rect.height / 3 - stageRect.top) / scale}px`;
  stage.appendChild(el);
  setTimeout(() => el.remove(), 1150);
}

/** Brief shake + flash on a struck unit tile or hero panel. */
export function shake(el) {
  if (!el) return;
  el.classList.remove('shake');
  void el.offsetWidth; // restart the animation
  el.classList.add('shake');
  setTimeout(() => el.classList.remove('shake'), 420);
}

/** Pulse a lane column when a card lands or a spell resolves there. */
export function flashLane(laneEl, element) {
  if (!laneEl) return;
  laneEl.classList.remove('lane-flash');
  laneEl.dataset.flash = element;
  void laneEl.offsetWidth;
  laneEl.classList.add('lane-flash');
  setTimeout(() => laneEl.classList.remove('lane-flash'), 650);
}

/**
 * Deterministic ember/confetti field for the victory screen (seeded positions, so the
 * screenshot scene renders the same frame every time; CSS animates them in live play).
 */
export function emberField(count, seed) {
  let s = seed >>> 0 || 1;
  const next = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const colors = ['#ffd23c', '#ff8a3c', '#39c2d7', '#7ed957', '#ff9ecb'];
  let html = '<div class="ember-field" aria-hidden="true">';
  for (let i = 0; i < count; i += 1) {
    const left = (next() * 100).toFixed(1);
    const size = (5 + next() * 8).toFixed(0);
    const delay = (next() * 2.4).toFixed(2);
    const color = colors[Math.floor(next() * colors.length)];
    html += `<span style="left:${left}%;width:${size}px;height:${size}px;background:${color};animation-delay:${delay}s"></span>`;
  }
  return `${html}</div>`;
}
