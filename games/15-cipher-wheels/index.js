import { CONTENT } from './content.js';

export const meta = {
  id: '15-cipher-wheels',
  kind: 'mini',
  title: 'Cipher Wheels',
  answerKeys: ['cipher_alignment'],
  estimatedMinutes: 12,
};

/**
 * Compute which sector index (0..7) is positioned at 12 o'clock (0deg)
 * when a ring has rotated by `step * 45deg` clockwise.
 */
function getLaserSectorIndex(step, sectorCount) {
  return (((-step) % sectorCount) + sectorCount) % sectorCount;
}

/**
 * Determine which ring index (if any) is mechanically coupled to `ringIdx`.
 */
function getCoupledTarget(ringIdx) {
  if (ringIdx === 1) return { index: 2, dirMultiplier: -1 }; // Inner -> Middle (opposite)
  if (ringIdx === 2) return { index: 3, dirMultiplier: 1 };  // Middle -> Outer (same)
  return null;
}

export function mount(root, ctx) {
  root.classList.add('game-15-cipher-wheels');

  const rings = CONTENT.rings;
  const sectorCount = CONTENT.sectorCount;
  const stepDeg = CONTENT.stepDegrees;

  const saved = ctx?.progress?.get?.();
  let steps = Array.isArray(saved?.steps) && saved.steps.length === rings.length
    ? saved.steps.map((n) => Number(n) || 0)
    : rings.map((r) => r.initialStep);
  let selectedIdx = Number.isInteger(saved?.selectedIdx) ? saved.selectedIdx : 0;
  let moves = Number(saved?.moves) || 0;
  let solved = Boolean(saved?.solved);
  let verifying = false;

  const ringEls = [];
  const glyphEls = []; // glyphEls[ringIdx][sectorIdx]
  const tabEls = [];
  const readoutCharEls = [];
  let winTimer = null;

  // Build Root Markup
  root.innerHTML = '';

  // 1. Header Banner
  const header = document.createElement('div');
  header.className = 'cw-header';

  const titleGroup = document.createElement('div');
  titleGroup.className = 'cw-title-group';
  const kicker = document.createElement('div');
  kicker.className = 'cw-kicker';
  kicker.textContent = CONTENT.subtitle;
  const subtitle = document.createElement('div');
  subtitle.className = 'cw-subtitle';
  subtitle.textContent = CONTENT.instructions;
  titleGroup.append(kicker, subtitle);

  const hashPanel = document.createElement('div');
  hashPanel.className = 'cw-hash-panel';

  const targetBox = document.createElement('div');
  targetBox.className = 'cw-hash-box';
  const targetLabel = document.createElement('div');
  targetLabel.className = 'cw-hash-label';
  targetLabel.textContent = 'Target Hash (Core → Outer)';
  const targetTokens = document.createElement('div');
  targetTokens.className = 'cw-hash-tokens';
  CONTENT.targetHashDisplay.forEach((ch, idx) => {
    const span = document.createElement('span');
    span.textContent = ch;
    targetTokens.appendChild(span);
    if (idx < CONTENT.targetHashDisplay.length - 1) {
      const sep = document.createElement('span');
      sep.className = 'cw-hash-sep';
      sep.textContent = '-';
      targetTokens.appendChild(sep);
    }
  });
  targetBox.append(targetLabel, targetTokens);

  const readoutBox = document.createElement('div');
  readoutBox.className = 'cw-readout-box';
  const readoutLabel = document.createElement('div');
  readoutLabel.className = 'cw-hash-label';
  readoutLabel.textContent = '12:00 Alignment Laser';
  const readoutTokens = document.createElement('div');
  readoutTokens.className = 'cw-hash-tokens';
  rings.forEach((_, idx) => {
    const chEl = document.createElement('span');
    chEl.className = 'cw-readout-char';
    readoutCharEls.push(chEl);
    readoutTokens.appendChild(chEl);
    if (idx < rings.length - 1) {
      const sep = document.createElement('span');
      sep.className = 'cw-hash-sep';
      sep.textContent = '-';
      readoutTokens.appendChild(sep);
    }
  });
  readoutBox.append(readoutLabel, readoutTokens);

  hashPanel.append(targetBox, readoutBox);
  header.append(titleGroup, hashPanel);

  // 2. Concentric Wheel Stage
  const stageCard = document.createElement('div');
  stageCard.className = 'cw-stage-card';

  const viewport = document.createElement('div');
  viewport.className = 'cw-wheel-viewport';

  const axisTag = document.createElement('div');
  axisTag.className = 'cw-axis-tag';
  axisTag.textContent = '12:00 LASER';

  const laser = document.createElement('div');
  laser.className = 'cw-alignment-laser';

  const coreHub = document.createElement('div');
  coreHub.className = 'cw-core-hub';
  coreHub.textContent = 'LOCK';

  viewport.append(axisTag, laser, coreHub);

  // Render outer-to-inner or inner-to-outer (z-index handles stacking)
  for (let rIdx = rings.length - 1; rIdx >= 0; rIdx--) {
    const ring = rings[rIdx];
    const ringEl = document.createElement('div');
    ringEl.className = 'cw-ring';
    ringEl.dataset.ring = ring.id;
    ringEl.style.width = `${ring.diameterPx}px`;
    ringEl.style.height = `${ring.diameterPx}px`;
    ringEl.title = `Select ${ring.label} Ring`;

    // Sector spoke dividers (between characters, at +22.5 deg offsets)
    for (let s = 0; s < sectorCount; s++) {
      const spoke = document.createElement('div');
      spoke.className = 'cw-spoke';
      const spokeAngle = s * stepDeg + stepDeg / 2;
      spoke.style.transform = `translate(-50%, -50%) rotate(${spokeAngle}deg) translateY(-${ring.radiusPx}px)`;
      ringEl.appendChild(spoke);
    }

    const glyphsForRing = [];
    ring.chars.forEach((char, sIdx) => {
      const sectorEl = document.createElement('div');
      sectorEl.className = 'cw-sector';
      sectorEl.style.setProperty('--sector-angle', `${sIdx * stepDeg}deg`);
      sectorEl.style.setProperty('--ring-radius', `${ring.radiusPx}px`);

      const glyphEl = document.createElement('span');
      glyphEl.className = 'cw-glyph';
      glyphEl.textContent = char;

      sectorEl.appendChild(glyphEl);
      ringEl.appendChild(sectorEl);
      glyphsForRing.push(glyphEl);
    });

    ringEls[rIdx] = ringEl;
    glyphEls[rIdx] = glyphsForRing;

    ringEl.addEventListener(
      'click',
      (e) => {
        e.stopPropagation();
        if (solved) return;
        selectedIdx = rIdx;
        persistState();
        render();
      },
      { signal: ctx?.signal }
    );

    viewport.appendChild(ringEl);
  }

  stageCard.appendChild(viewport);

  // 3. Controls & Ring Tabs
  const controls = document.createElement('div');
  controls.className = 'cw-controls';

  const tabsRow = document.createElement('div');
  tabsRow.className = 'cw-ring-tabs';
  rings.forEach((ring, rIdx) => {
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.className = 'cw-ring-tab';

    const nameEl = document.createElement('span');
    nameEl.textContent = `${rIdx + 1}. ${ring.shortLabel}`;
    const subEl = document.createElement('span');
    subEl.className = 'cw-tab-sub';
    subEl.textContent =
      rIdx === 1 ? '↔ MID (-1)' : rIdx === 2 ? '→ OUT (+1)' : 'INDEPENDENT';

    tab.append(nameEl, subEl);
    tab.addEventListener(
      'click',
      () => {
        if (solved) return;
        selectedIdx = rIdx;
        persistState();
        render();
      },
      { signal: ctx?.signal }
    );

    tabEls.push(tab);
    tabsRow.appendChild(tab);
  });

  const actionRow = document.createElement('div');
  actionRow.className = 'cw-action-row';

  const spinBtns = document.createElement('div');
  spinBtns.className = 'cw-spin-buttons';

  const leftBtn = document.createElement('button');
  leftBtn.type = 'button';
  leftBtn.className = 'cw-btn cw-btn-spin';
  leftBtn.textContent = '↺ Rotate Left (CCW −45°)';

  const rightBtn = document.createElement('button');
  rightBtn.type = 'button';
  rightBtn.className = 'cw-btn cw-btn-spin';
  rightBtn.textContent = 'Rotate Right (CW +45°) ↻';

  const resetBtn = document.createElement('button');
  resetBtn.type = 'button';
  resetBtn.className = 'cw-btn cw-btn-reset';
  resetBtn.textContent = 'Reset Rings';

  spinBtns.append(leftBtn, rightBtn);
  actionRow.append(spinBtns, resetBtn);

  const statusBar = document.createElement('div');
  statusBar.className = 'cw-status-bar';
  const couplingBadge = document.createElement('span');
  couplingBadge.className = 'cw-coupling-badge';
  const movesBadge = document.createElement('span');
  const statusMsg = document.createElement('span');
  statusMsg.className = 'cw-status-msg';

  statusBar.append(couplingBadge, movesBadge, statusMsg);
  controls.append(tabsRow, actionRow, statusBar);

  root.append(header, stageCard, controls);

  function getCurrentAlignedChars() {
    return rings.map((ring, rIdx) => {
      const sectorIdx = getLaserSectorIndex(steps[rIdx], sectorCount);
      return ring.chars[sectorIdx];
    });
  }

  function persistState() {
    ctx?.progress?.set?.({
      steps,
      selectedIdx,
      moves,
      solved,
    });
  }

  function render() {
    const coupled = getCoupledTarget(selectedIdx);
    const alignedChars = getCurrentAlignedChars();

    if (solved) {
      root.classList.add('is-solved');
      coreHub.textContent = 'OPEN';
    } else {
      root.classList.remove('is-solved');
      coreHub.textContent = 'LOCK';
    }

    rings.forEach((ring, rIdx) => {
      const ringEl = ringEls[rIdx];
      const angleDeg = steps[rIdx] * stepDeg;
      ringEl.style.setProperty('--ring-angle', `${angleDeg}deg`);
      ringEl.classList.toggle('is-selected', !solved && rIdx === selectedIdx);
      ringEl.classList.toggle(
        'is-coupled',
        !solved && coupled !== null && coupled.index === rIdx
      );

      const activeLaserIdx = getLaserSectorIndex(steps[rIdx], sectorCount);
      glyphEls[rIdx].forEach((gEl, sIdx) => {
        gEl.classList.toggle('is-at-laser', sIdx === activeLaserIdx);
      });

      const tab = tabEls[rIdx];
      tab.classList.toggle('is-selected', !solved && rIdx === selectedIdx);
      tab.classList.toggle(
        'is-coupled',
        !solved && coupled !== null && coupled.index === rIdx
      );

      const readoutEl = readoutCharEls[rIdx];
      readoutEl.textContent = alignedChars[rIdx];
      readoutEl.classList.toggle(
        'is-match',
        alignedChars[rIdx] === CONTENT.targetHashDisplay[rIdx]
      );
    });

    leftBtn.disabled = solved || verifying;
    rightBtn.disabled = solved || verifying;
    resetBtn.disabled = solved || verifying;

    couplingBadge.textContent = `${rings[selectedIdx].shortLabel}: ${rings[selectedIdx].couplingNote}`;
    movesBadge.textContent = `MOVES: ${moves}`;
    statusMsg.textContent = solved
      ? 'DECRYPTION LOCK ALIGNED — CIPHER BYPASSED'
      : `ALIGNED: ${alignedChars.join('-')}`;
  }

  async function rotateSelected(delta) {
    if (solved || verifying) return;

    steps[selectedIdx] += delta;
    const coupled = getCoupledTarget(selectedIdx);
    if (coupled) {
      steps[coupled.index] += delta * coupled.dirMultiplier;
    }
    moves += 1;

    const alignedChars = getCurrentAlignedChars();
    const isMatch = alignedChars.every((ch, i) => ch === CONTENT.targetHashDisplay[i]);

    persistState();
    render();

    if (!isMatch) return;

    verifying = true;
    render();
    try {
      const currentAlignment = alignedChars.join(',');
      const isCorrect = await ctx?.checkAnswer?.('cipher_alignment', currentAlignment);
      if (isCorrect) {
        solved = true;
        persistState();
        render();
        winTimer = setTimeout(() => {
          ctx?.complete?.({
            alignment: currentAlignment,
            moves,
          });
        }, 400);
      }
    } finally {
      verifying = false;
      render();
    }
  }

  leftBtn.addEventListener('click', () => rotateSelected(-1), {
    signal: ctx?.signal,
  });
  rightBtn.addEventListener('click', () => rotateSelected(1), {
    signal: ctx?.signal,
  });

  resetBtn.addEventListener(
    'click',
    () => {
      if (solved || verifying) return;
      steps = rings.map((r) => r.initialStep);
      selectedIdx = 0;
      moves = 0;
      persistState();
      render();
    },
    { signal: ctx?.signal }
  );

  root.ownerDocument.addEventListener(
    'keydown',
    (e) => {
      if (solved || verifying) return;
      const tag = e.target && e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        rotateSelected(-1);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        rotateSelected(1);
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        selectedIdx = Math.min(rings.length - 1, selectedIdx + 1);
        persistState();
        render();
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        selectedIdx = Math.max(0, selectedIdx - 1);
        persistState();
        render();
      }
    },
    { signal: ctx?.signal }
  );

  render();

  return {
    unmount() {
      if (winTimer !== null) {
        clearTimeout(winTimer);
        winTimer = null;
      }
      root.classList.remove('game-15-cipher-wheels', 'is-solved');
      root.innerHTML = '';
    },
  };
}
