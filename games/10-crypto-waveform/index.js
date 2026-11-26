import { CONTENT } from './content.js';

export const meta = {
  id: '10-crypto-waveform',
  kind: 'mini',
  title: 'Cryptographic Waveform',
  answerKeys: ['waveform_calibration'],
  estimatedMinutes: 10,
};

function getTargetWave() {
  const { a, f, p, k } = CONTENT.targetRef;
  return {
    amp: a ^ k,
    freq: f / 2,
    phase: p ^ k,
  };
}

function serializeCalibration(state) {
  return `amp:${state.amp},freq:${state.freq},phase:${state.phase}`;
}

/**
 * Compute visual overlap percentage (0..100%) between telemetry and target wave samples.
 */
function computeOverlapPct(current, target) {
  let errSum = 0;
  const samples = 120;
  for (let i = 0; i < samples; i++) {
    const xNorm = i / samples;
    const yCur =
      Math.sin(xNorm * Math.PI * 2 * current.freq + (current.phase * Math.PI) / 180) *
      current.amp;
    const yTgt =
      Math.sin(xNorm * Math.PI * 2 * target.freq + (target.phase * Math.PI) / 180) *
      target.amp;
    errSum += Math.abs(yCur - yTgt);
  }
  const meanErr = errSum / samples;
  return Math.max(0, Math.min(100, Math.round(100 - (meanErr / 140) * 100)));
}

/**
 * Render the Cryptographic Waveform puzzle into `root` and start it.
 * @param {HTMLElement} root
 * @param {object} ctx
 * @returns {{ unmount(): void }}
 */
export function mount(root, ctx) {
  root.classList.add('game-10-crypto-waveform');

  const target = getTargetWave();
  const saved = (ctx.progress && typeof ctx.progress.get === 'function' ? ctx.progress.get() : null) || {};

  let state = {
    amp: typeof saved.amp === 'number' ? saved.amp : CONTENT.sliders.amp.initial,
    freq: typeof saved.freq === 'number' ? saved.freq : CONTENT.sliders.freq.initial,
    phase: typeof saved.phase === 'number' ? saved.phase : CONTENT.sliders.phase.initial,
  };

  let solved = Boolean(saved.solved);
  let verifying = false;
  let rafId = null;
  let scanPhase = 0;
  const activeTimers = new Set();

  function trackTimeout(fn, ms) {
    const id = setTimeout(() => {
      activeTimers.delete(id);
      fn();
    }, ms);
    activeTimers.add(id);
    return id;
  }

  const sliderKeys = ['amp', 'freq', 'phase'];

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
        <div class="bb-stat__val" data-stat="overlap">0%</div>
        <div class="bb-stat__lbl">Signal Overlap</div>
      </div>
      <div class="bb-stat">
        <div class="bb-stat__val" data-stat="freq">${state.freq} Hz</div>
        <div class="bb-stat__lbl">Carrier Freq</div>
      </div>
      <div class="bb-stat">
        <div class="bb-stat__val" data-stat="status">${solved ? 'LOCKED' : 'TUNING'}</div>
        <div class="bb-stat__lbl">Oscilloscope</div>
      </div>
    </div>

    <div class="cw-scope-shell${solved ? ' is-solved' : ''}" data-scope-shell>
      <div class="cw-canvas-frame">
        <canvas
          class="cw-canvas"
          width="${CONTENT.canvas.width}"
          height="${CONTENT.canvas.height}"
          data-canvas
          aria-label="Oscilloscope waveform display"
        ></canvas>
      </div>
      <div class="cw-legend">
        <div class="cw-legend-items">
          <span class="cw-legend-item">
            <span class="cw-swatch-target"></span>
            <span>Target Signal (Static)</span>
          </span>
          <span class="cw-legend-item">
            <span class="cw-swatch-live"></span>
            <span>Telemetry Signal (Live)</span>
          </span>
        </div>
        <span data-calib-str>${serializeCalibration(state)}</span>
      </div>
    </div>

    <div class="cw-controls">
      ${sliderKeys
        .map((key) => {
          const cfg = CONTENT.sliders[key];
          return `
          <div class="cw-slider-row">
            <div class="cw-slider-hdr">
              <label for="cw-slider-${key}" class="cw-slider-name">${cfg.label}</label>
              <span class="cw-slider-val" data-val="${key}">${state[key]}${cfg.unit}</span>
            </div>
            <input
              id="cw-slider-${key}"
              type="range"
              class="cw-range"
              data-slider="${key}"
              min="${cfg.min}"
              max="${cfg.max}"
              step="${cfg.step}"
              value="${state[key]}"
            />
          </div>
        `;
        })
        .join('')}
    </div>

    <div class="bb-feedback" data-feedback></div>

    <div class="cw-actions">
      <button type="button" class="bb-btn bb-btn--ghost" data-action="reset">
        Reset Calibration
      </button>
    </div>
  `;

  const scopeShell = root.querySelector('[data-scope-shell]');
  const canvas = root.querySelector('[data-canvas]');
  const ctx2d = canvas.getContext('2d');
  const calibStrEl = root.querySelector('[data-calib-str]');
  const statOverlapEl = root.querySelector('[data-stat="overlap"]');
  const statFreqEl = root.querySelector('[data-stat="freq"]');
  const statStatusEl = root.querySelector('[data-stat="status"]');
  const feedbackEl = root.querySelector('[data-feedback]');
  const resetBtn = root.querySelector('[data-action="reset"]');

  const sliderEls = {};
  const valEls = {};
  sliderKeys.forEach((key) => {
    sliderEls[key] = root.querySelector(`[data-slider="${key}"]`);
    valEls[key] = root.querySelector(`[data-val="${key}"]`);
  });

  function setFeedback(type, message) {
    feedbackEl.className = 'bb-feedback';
    if (!message) {
      feedbackEl.textContent = '';
      return;
    }
    feedbackEl.classList.add(`is-${type}`);
    feedbackEl.textContent = message;
  }

  function saveProgress() {
    if (ctx.progress && typeof ctx.progress.set === 'function') {
      ctx.progress.set({ ...state, solved });
    }
  }

  function updateReadouts() {
    const overlap = computeOverlapPct(state, target);
    statOverlapEl.textContent = `${overlap}%`;
    statFreqEl.textContent = `${state.freq} Hz`;
    statStatusEl.textContent = solved ? 'LOCKED' : overlap >= 95 ? 'NEAR LOCK' : 'TUNING';
    calibStrEl.textContent = serializeCalibration(state);

    sliderKeys.forEach((key) => {
      sliderEls[key].value = String(state[key]);
      sliderEls[key].disabled = solved;
      valEls[key].textContent = `${state[key]}${CONTENT.sliders[key].unit}`;
    });

    scopeShell.classList.toggle('is-solved', solved);
    resetBtn.disabled = solved;
  }

  function drawWave(waveParams, strokeStyle, lineWidth, dashed, shadowColor, shadowBlur) {
    const w = canvas.width;
    const h = canvas.height;
    const midY = h / 2;
    const phaseRad = (waveParams.phase * Math.PI) / 180;

    ctx2d.save();
    ctx2d.beginPath();
    ctx2d.lineWidth = lineWidth;
    ctx2d.strokeStyle = strokeStyle;
    ctx2d.setLineDash(dashed ? [9, 6] : []);
    if (shadowColor) {
      ctx2d.shadowColor = shadowColor;
      ctx2d.shadowBlur = shadowBlur;
    }

    for (let x = 0; x <= w; x += 2) {
      const xNorm = x / w;
      const y = midY - Math.sin(xNorm * Math.PI * 2 * waveParams.freq + phaseRad) * waveParams.amp;
      if (x === 0) ctx2d.moveTo(x, y);
      else ctx2d.lineTo(x, y);
    }
    ctx2d.stroke();
    ctx2d.restore();
  }

  function renderCanvasFrame() {
    const w = canvas.width;
    const h = canvas.height;
    const midY = h / 2;

    ctx2d.clearRect(0, 0, w, h);

    // Center zero-axis line
    ctx2d.save();
    ctx2d.strokeStyle = 'rgba(110, 110, 138, 0.35)';
    ctx2d.lineWidth = 1;
    ctx2d.beginPath();
    ctx2d.moveTo(0, midY);
    ctx2d.lineTo(w, midY);
    ctx2d.stroke();
    ctx2d.restore();

    // Subtle moving oscilloscope scan-line pulse
    const scanX = ((scanPhase % 1) * w);
    const grad = ctx2d.createLinearGradient(scanX - 40, 0, scanX + 4, 0);
    grad.addColorStop(0, 'rgba(0, 212, 170, 0)');
    grad.addColorStop(1, solved ? 'rgba(46, 204, 113, 0.14)' : 'rgba(0, 212, 170, 0.08)');
    ctx2d.fillStyle = grad;
    ctx2d.fillRect(scanX - 40, 0, 44, h);

    // 1. Static Target Wave (amber/red dashed)
    drawWave(target, 'rgba(245, 166, 35, 0.62)', 2.5, true, 'rgba(245, 166, 35, 0.35)', 6);

    // 2. Live Telemetry Wave (glowing teal, or green when solved)
    const liveColor = solved ? '#2ecc71' : '#00d4aa';
    const liveGlow = solved ? 'rgba(46, 204, 113, 0.85)' : 'rgba(0, 212, 170, 0.8)';
    drawWave(state, liveColor, 3.5, false, liveGlow, 14);
  }

  function loop() {
    scanPhase += 0.004;
    renderCanvasFrame();
    if (!solved) {
      rafId = requestAnimationFrame(loop);
    } else {
      rafId = null;
    }
  }

  async function validateCalibration() {
    if (solved || verifying) return;
    verifying = true;

    const serializedState = serializeCalibration(state);

    try {
      const ok = await ctx.checkAnswer('waveform_calibration', serializedState);
      if (ok) {
        solved = true;
        if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
        saveProgress();
        updateReadouts();
        renderCanvasFrame();
        setFeedback('success', 'Waveform phase-locked! Cryptographic carrier synchronized.');

        trackTimeout(() => {
          ctx.complete();
        }, 400);
      }
    } finally {
      verifying = false;
    }
  }

  sliderKeys.forEach((key) => {
    const el = sliderEls[key];

    el.addEventListener(
      'input',
      () => {
        if (solved) return;
        state[key] = Number(el.value);
        setFeedback('', '');
        updateReadouts();
        renderCanvasFrame();
      },
      { signal: ctx.signal }
    );

    el.addEventListener(
      'change',
      () => {
        if (solved) return;
        state[key] = Number(el.value);
        saveProgress();
        updateReadouts();
        renderCanvasFrame();
        if (state.amp === target.amp && state.freq === target.freq && state.phase === target.phase) {
          validateCalibration();
        }
      },
      { signal: ctx.signal }
    );
  });

  resetBtn.addEventListener(
    'click',
    () => {
      if (solved || verifying) return;
      state = {
        amp: CONTENT.sliders.amp.initial,
        freq: CONTENT.sliders.freq.initial,
        phase: CONTENT.sliders.phase.initial,
      };
      setFeedback('info', 'Oscilloscope sliders reset to baseline.');
      saveProgress();
      updateReadouts();
      renderCanvasFrame();
    },
    { signal: ctx.signal }
  );

  updateReadouts();
  renderCanvasFrame();
  if (!solved) {
    rafId = requestAnimationFrame(loop);
    if (state.amp === target.amp && state.freq === target.freq && state.phase === target.phase) {
      validateCalibration();
    }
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
