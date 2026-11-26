import { CONTENT } from './content.js';

export const meta = {
  id: '05-frequency-sync',
  kind: 'mini',
  title: 'Frequency Sync',
  answerKeys: ['frequency_status'],
  estimatedMinutes: 5,
};

/**
 * Render the Frequency Sync oscilloscope reflex puzzle into `root` and start it.
 * @param {HTMLElement} root
 * @param {object} ctx
 * @returns {{ unmount(): void }}
 */
export function mount(root, ctx) {
  root.classList.add('game-05-frequency-sync');

  const packetWidth = CONTENT.packetWidthPct;
  const halfPacket = packetWidth / 2;
  const minCenter = halfPacket;
  const maxCenter = 100 - halfPacket;

  const saved = (ctx.progress && typeof ctx.progress.get === 'function' ? ctx.progress.get() : null) || {};
  let solved = Boolean(saved.solved);
  let attempts = typeof saved.attempts === 'number' ? saved.attempts : 0;

  // Initialize live track physics state
  const tracks = CONTENT.tracks.map((cfg) => ({
    ...cfg,
    centerPct: solved ? 50 : cfg.initialCenterPct,
    dir: cfg.initialDir,
    locked: solved,
    missFlash: false,
  }));

  let activeTrackIdx = solved ? tracks.length : 0;
  let verifying = false;
  let rafId = null;
  let lastTimestamp = null;
  let elapsedSec = 0;

  const activeTimers = new Set();

  function trackTimeout(fn, ms) {
    const id = setTimeout(() => {
      activeTimers.delete(id);
      fn();
    }, ms);
    activeTimers.add(id);
    return id;
  }

  root.innerHTML = `
    <p class="bb-subtitle">${CONTENT.subtitle}</p>
    <div class="bb-badge">${CONTENT.badgeText}</div>

    <div class="bb-instructions">
      ${CONTENT.rules
        .map(
          (r) => `
        <div class="bb-rule">
          <span>${r.icon}</span>
          <span>${r.html}</span>
        </div>
      `
        )
        .join('')}
    </div>

    <div class="bb-stats">
      <div class="bb-stat">
        <div class="bb-stat__val" data-stat="locked">${solved ? '3 / 3' : '0 / 3'}</div>
        <div class="bb-stat__lbl">Channels Locked</div>
      </div>
      <div class="bb-stat">
        <div class="bb-stat__val" data-stat="active">${solved ? 'SYNCED' : 'CH-01'}</div>
        <div class="bb-stat__lbl">Active Channel</div>
      </div>
      <div class="bb-stat">
        <div class="bb-stat__val" data-stat="attempts">${attempts}</div>
        <div class="bb-stat__lbl">Lock Attempts</div>
      </div>
    </div>

    <div class="fs-stage-shell${solved ? ' is-solved' : ''}" data-stage-shell>
      <div class="fs-tracks">
        ${tracks
          .map(
            (t, idx) => `
          <div class="fs-track-card${!solved && idx === 0 ? ' is-active' : ''}${solved ? ' is-locked' : ''}" data-track-card="${idx}">
            <div class="fs-track-hdr">
              <span class="fs-track-title">${t.label}</span>
              <span class="fs-track-badge" data-track-badge="${idx}">${solved ? 'LOCKED' : idx === 0 ? 'ACTIVE' : 'STANDBY'}</span>
            </div>
            <div class="fs-rail">
              <div class="fs-sweet-spot" style="width: ${t.sweetSpotWidthPct}%"></div>
              <div
                class="fs-packet is-${t.packetTone}"
                data-packet="${idx}"
                style="width: ${packetWidth}%; left: ${t.centerPct}%"
              ></div>
            </div>
          </div>
        `
          )
          .join('')}
      </div>
    </div>

    <div class="bb-feedback" data-feedback></div>

    <div class="fs-lock-wrap">
      <button type="button" class="bb-btn bb-btn--gradient fs-lock-btn" data-action="lock">
        LOCK SIGNAL
      </button>
    </div>
  `;

  const stageShell = root.querySelector('[data-stage-shell]');
  const trackCardEls = Array.from(root.querySelectorAll('[data-track-card]'));
  const trackBadgeEls = Array.from(root.querySelectorAll('[data-track-badge]'));
  const packetEls = Array.from(root.querySelectorAll('[data-packet]'));
  const statLockedEl = root.querySelector('[data-stat="locked"]');
  const statActiveEl = root.querySelector('[data-stat="active"]');
  const statAttemptsEl = root.querySelector('[data-stat="attempts"]');
  const feedbackEl = root.querySelector('[data-feedback]');
  const lockBtn = root.querySelector('[data-action="lock"]');

  function setFeedback(type, message) {
    feedbackEl.className = 'bb-feedback';
    if (!message) {
      feedbackEl.textContent = '';
      return;
    }
    feedbackEl.classList.add(`is-${type}`);
    feedbackEl.textContent = message;
  }

  function triggerShake() {
    stageShell.classList.remove('is-shake');
    void stageShell.offsetWidth;
    stageShell.classList.add('is-shake');
    trackTimeout(() => stageShell.classList.remove('is-shake'), 380);
  }

  function saveProgress() {
    if (ctx.progress && typeof ctx.progress.set === 'function') {
      ctx.progress.set({ attempts, solved });
    }
  }

  function renderUI() {
    const lockedCount = tracks.filter((t) => t.locked).length;
    statLockedEl.textContent = `${lockedCount} / 3`;
    statActiveEl.textContent = solved ? 'SYNCED' : `CH-0${Math.min(3, activeTrackIdx + 1)}`;
    statAttemptsEl.textContent = String(attempts);

    tracks.forEach((t, idx) => {
      const card = trackCardEls[idx];
      const badge = trackBadgeEls[idx];
      const isActive = !solved && idx === activeTrackIdx && !t.locked;

      card.classList.toggle('is-locked', t.locked);
      card.classList.toggle('is-active', isActive);
      card.classList.toggle('is-miss', t.missFlash);

      if (t.missFlash) {
        badge.textContent = 'DRIFT MISS';
      } else if (t.locked) {
        badge.textContent = 'LOCKED ✓';
      } else if (isActive) {
        badge.textContent = 'ACTIVE';
      } else {
        badge.textContent = 'STANDBY';
      }

      packetEls[idx].style.left = `${t.centerPct}%`;
    });

    stageShell.classList.toggle('is-solved', solved);
    lockBtn.disabled = solved || verifying;
    lockBtn.textContent = solved ? 'SIGNAL SYNCHRONIZED ✓' : 'LOCK SIGNAL';
  }

  function tick(timestamp) {
    if (solved) {
      rafId = null;
      return;
    }

    if (lastTimestamp === null) {
      lastTimestamp = timestamp;
    }

    const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000);
    lastTimestamp = timestamp;
    elapsedSec += dt;

    tracks.forEach((t, idx) => {
      if (t.locked) return;

      let speed = t.speed;
      if (t.erratic) {
        const mod = 1 + t.erraticAmp * Math.sin(elapsedSec * t.erraticFreq);
        speed = t.speed * Math.max(0.45, mod);
      }

      t.centerPct += t.dir * speed * dt;

      if (t.centerPct >= maxCenter) {
        t.centerPct = maxCenter - (t.centerPct - maxCenter);
        t.dir = -1;
      } else if (t.centerPct <= minCenter) {
        t.centerPct = minCenter + (minCenter - t.centerPct);
        t.dir = 1;
      }

      packetEls[idx].style.left = `${t.centerPct}%`;
    });

    rafId = requestAnimationFrame(tick);
  }

  async function validateAllLocked() {
    if (solved || verifying) return;
    verifying = true;
    renderUI();

    try {
      const lockCount = tracks.filter((t) => t.locked).length;
      const ok = await ctx.checkAnswer('frequency_status', `locked_${lockCount}`);
      if (ok) {
        solved = true;
        if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
        saveProgress();
        renderUI();
        setFeedback('success', 'All 3 carrier channels locked in phase! Frequency synchronized.');
        trackTimeout(() => {
          ctx.complete();
        }, 900);
      }
    } finally {
      verifying = false;
      if (!solved) renderUI();
    }
  }

  function onLockSignal() {
    if (solved || verifying || activeTrackIdx >= tracks.length) return;

    const current = tracks[activeTrackIdx];
    attempts += 1;

    // Fair sweet spot collision bounds
    const halfSweet = current.sweetSpotWidthPct / 2;
    const tolerance = halfPacket * 0.35;
    const isHit =
      current.centerPct >= 50 - halfSweet - tolerance &&
      current.centerPct <= 50 + halfSweet + tolerance;

    if (isHit) {
      current.locked = true;
      current.missFlash = false;
      activeTrackIdx += 1;

      if (activeTrackIdx >= tracks.length) {
        saveProgress();
        renderUI();
        validateAllLocked();
      } else {
        setFeedback(
          'success',
          `Channel 0${activeTrackIdx} locked! Now lock Channel 0${activeTrackIdx + 1}.`
        );
        saveProgress();
        renderUI();
      }
    } else {
      // Missed sweet spot -> flash red, shake, and unlock ALL tracks
      const missedIdx = activeTrackIdx;
      tracks.forEach((t, idx) => {
        t.locked = false;
        t.missFlash = idx === missedIdx;
      });
      activeTrackIdx = 0;

      triggerShake();
      setFeedback(
        'error',
        `Missed Sweet Spot on Channel 0${missedIdx + 1}! Signal drift — all channels unlocked.`
      );
      saveProgress();
      renderUI();

      trackTimeout(() => {
        tracks.forEach((t) => {
          t.missFlash = false;
        });
        renderUI();
      }, 420);
    }
  }

  lockBtn.addEventListener('click', onLockSignal, { signal: ctx.signal });

  // Spacebar reflex shortcut scoped to this game
  root.ownerDocument.addEventListener(
    'keydown',
    (e) => {
      if (solved || verifying) return;
      if (e.code === 'Space' && !e.repeat) {
        const tag = e.target && e.target.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        e.preventDefault();
        onLockSignal();
      }
    },
    { signal: ctx.signal }
  );

  renderUI();
  if (!solved) {
    rafId = requestAnimationFrame(tick);
  }

  return {
    unmount: () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      activeTimers.forEach((id) => clearTimeout(id));
      activeTimers.clear();
    },
  };
}
