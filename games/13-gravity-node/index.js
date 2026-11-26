import { CONTENT } from './content.js';

export const meta = {
  id: '13-gravity-node',
  kind: 'mini',
  title: 'Gravity Node',
  answerKeys: ['gravity_calibration'],
  estimatedMinutes: 10,
};

function serializeWells(wells) {
  return wells.map((w) => `${w.id}:${Math.round(w.x)},${Math.round(w.y)}`).join('|');
}

/**
 * Render the Gravity Node orbital slingshot puzzle into `root` and start it.
 * @param {HTMLElement} root
 * @param {object} ctx
 * @returns {{ unmount(): void }}
 */
export function mount(root, ctx) {
  root.classList.add('game-13-gravity-node');

  const W = CONTENT.canvas.width;
  const H = CONTENT.canvas.height;
  const { emitter, receiver, firewall, physics } = CONTENT;
  const saved = (ctx.progress && typeof ctx.progress.get === 'function' ? ctx.progress.get() : null) || {};

  let wells = CONTENT.initialWells.map((w, idx) => {
    const sw = Array.isArray(saved.wells) ? saved.wells[idx] : null;
    return {
      ...w,
      x: sw && typeof sw.x === 'number' ? sw.x : w.x,
      y: sw && typeof sw.y === 'number' ? sw.y : w.y,
    };
  });

  let launches = typeof saved.launches === 'number' ? saved.launches : 0;
  let solved = Boolean(saved.solved);
  let verifying = false;
  let flying = false;
  let packet = null;
  let activeTrail = [];
  let lastTrail = [];
  let draggingWellIdx = -1;
  let dragOffset = { x: 0, y: 0 };
  let rafId = null;
  let lastFrameTime = null;
  let accumulator = 0;
  let pulsePhase = 0;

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
        <div class="bb-stat__val" data-stat="launches">${launches}</div>
        <div class="bb-stat__lbl">Launches</div>
      </div>
      <div class="bb-stat">
        <div class="bb-stat__val" data-stat="wells">3 ACTIVE</div>
        <div class="bb-stat__lbl">Gravity Wells</div>
      </div>
      <div class="bb-stat">
        <div class="bb-stat__val" data-stat="status">${solved ? 'LOCKED' : 'STANDBY'}</div>
        <div class="bb-stat__lbl">Uplink Status</div>
      </div>
    </div>

    <div class="gn-stage-shell${solved ? ' is-solved' : ''}" data-stage-shell>
      <div class="gn-canvas-frame">
        <canvas
          class="gn-canvas"
          width="${W}"
          height="${H}"
          data-canvas
          aria-label="2D Orbital Slingshot Simulation"
        ></canvas>
      </div>
    </div>

    <div class="bb-feedback" data-feedback></div>

    <div class="gn-actions">
      <button type="button" class="gn-fire-btn" data-action="fire">
        FIRE PACKET
      </button>
      <button type="button" class="bb-btn bb-btn--ghost" data-action="reset">
        Reset Wells
      </button>
    </div>
  `;

  const stageShell = root.querySelector('[data-stage-shell]');
  const canvas = root.querySelector('[data-canvas]');
  const ctx2d = canvas.getContext('2d');
  const statLaunchesEl = root.querySelector('[data-stat="launches"]');
  const statStatusEl = root.querySelector('[data-stat="status"]');
  const feedbackEl = root.querySelector('[data-feedback]');
  const fireBtn = root.querySelector('[data-action="fire"]');
  const resetBtn = root.querySelector('[data-action="reset"]');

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
      ctx.progress.set({
        wells: wells.map((w) => ({ x: Math.round(w.x), y: Math.round(w.y) })),
        launches,
        solved,
      });
    }
  }

  function updateUI() {
    statLaunchesEl.textContent = String(launches);
    statStatusEl.textContent = solved ? 'LOCKED' : flying ? 'IN FLIGHT' : 'STANDBY';
    fireBtn.disabled = solved || flying || verifying;
    resetBtn.disabled = solved || flying || verifying;
    stageShell.classList.toggle('is-solved', solved);
  }

  function getCanvasCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * W,
      y: ((clientY - rect.top) / rect.height) * H,
    };
  }

  function clampWellPosition(x, y) {
    const margin = 28;
    const cx = Math.max(margin, Math.min(W - margin, x));
    const cy = Math.max(margin, Math.min(H - margin, y));
    return { x: cx, y: cy };
  }

  function renderCanvas() {
    ctx2d.clearRect(0, 0, W, H);

    // 1. Previous shot ghost trail
    if (lastTrail.length > 1) {
      ctx2d.save();
      ctx2d.strokeStyle = 'rgba(166, 141, 255, 0.25)';
      ctx2d.lineWidth = 2;
      ctx2d.setLineDash([5, 5]);
      ctx2d.beginPath();
      lastTrail.forEach((pt, i) => {
        if (i === 0) ctx2d.moveTo(pt.x, pt.y);
        else ctx2d.lineTo(pt.x, pt.y);
      });
      ctx2d.stroke();
      ctx2d.restore();
    }

    // 2. Firewall Barrier (--red)
    ctx2d.save();
    ctx2d.fillStyle = 'rgba(255, 71, 87, 0.24)';
    ctx2d.strokeStyle = '#ff4757';
    ctx2d.lineWidth = 2;
    ctx2d.shadowColor = 'rgba(255, 71, 87, 0.55)';
    ctx2d.shadowBlur = 14;
    ctx2d.fillRect(firewall.x, firewall.y, firewall.width, firewall.height);
    ctx2d.strokeRect(firewall.x, firewall.y, firewall.width, firewall.height);

    ctx2d.shadowBlur = 0;
    ctx2d.fillStyle = '#ff8a95';
    ctx2d.font = 'bold 10px monospace';
    ctx2d.textAlign = 'center';
    ctx2d.textBaseline = 'middle';
    ctx2d.fillText('FIREWALL BARRIER', firewall.x + firewall.width / 2, firewall.y + firewall.height / 2);
    ctx2d.restore();

    // 3. Receiver Target Zone (--green)
    ctx2d.save();
    const rxGlow = 14 + Math.sin(pulsePhase * 3) * 4;
    ctx2d.beginPath();
    ctx2d.arc(receiver.x, receiver.y, receiver.radius, 0, Math.PI * 2);
    ctx2d.fillStyle = solved ? 'rgba(46, 204, 113, 0.35)' : 'rgba(46, 204, 113, 0.16)';
    ctx2d.strokeStyle = '#2ecc71';
    ctx2d.lineWidth = 2.5;
    ctx2d.shadowColor = '#2ecc71';
    ctx2d.shadowBlur = solved ? 26 : rxGlow;
    ctx2d.fill();
    ctx2d.stroke();

    ctx2d.shadowBlur = 0;
    ctx2d.fillStyle = '#b8ffd2';
    ctx2d.font = 'bold 11px monospace';
    ctx2d.textAlign = 'center';
    ctx2d.textBaseline = 'middle';
    ctx2d.fillText('RX', receiver.x, receiver.y);
    ctx2d.restore();

    // 4. Emitter Node (--teal)
    ctx2d.save();
    ctx2d.beginPath();
    ctx2d.arc(emitter.x, emitter.y, emitter.radius, 0, Math.PI * 2);
    ctx2d.fillStyle = 'rgba(0, 212, 170, 0.25)';
    ctx2d.strokeStyle = '#00d4aa';
    ctx2d.lineWidth = 2.5;
    ctx2d.shadowColor = '#00d4aa';
    ctx2d.shadowBlur = 16;
    ctx2d.fill();
    ctx2d.stroke();

    // Launch direction chevron
    ctx2d.beginPath();
    ctx2d.moveTo(emitter.x - 5, emitter.y - 18);
    ctx2d.lineTo(emitter.x, emitter.y - 25);
    ctx2d.lineTo(emitter.x + 5, emitter.y - 18);
    ctx2d.stroke();
    ctx2d.restore();

    // 5. Draggable Gravity Wells (dark black hole core + --purple-light event horizon)
    wells.forEach((w, idx) => {
      const isDragged = draggingWellIdx === idx;
      ctx2d.save();

      // Subtle gravity field ripple
      ctx2d.beginPath();
      ctx2d.arc(w.x, w.y, 34 + Math.sin(pulsePhase * 2 + idx) * 3, 0, Math.PI * 2);
      ctx2d.strokeStyle = isDragged ? 'rgba(0, 212, 170, 0.35)' : 'rgba(166, 141, 255, 0.22)';
      ctx2d.lineWidth = 1;
      ctx2d.setLineDash([4, 4]);
      ctx2d.stroke();
      ctx2d.setLineDash([]);

      // Event horizon outer glow + black hole core
      ctx2d.beginPath();
      ctx2d.arc(w.x, w.y, 17, 0, Math.PI * 2);
      ctx2d.fillStyle = '#05050a';
      ctx2d.strokeStyle = isDragged ? '#00d4aa' : '#a68dff';
      ctx2d.lineWidth = isDragged ? 3 : 2.5;
      ctx2d.shadowColor = isDragged ? '#00d4aa' : '#7c5cfc';
      ctx2d.shadowBlur = isDragged ? 22 : 16;
      ctx2d.fill();
      ctx2d.stroke();

      ctx2d.shadowBlur = 0;
      ctx2d.fillStyle = '#e8e8f0';
      ctx2d.font = 'bold 10px monospace';
      ctx2d.textAlign = 'center';
      ctx2d.textBaseline = 'middle';
      ctx2d.fillText(w.label, w.x, w.y);
      ctx2d.restore();
    });

    // 6. Active Data Packet & Glowing Trail
    if (activeTrail.length > 1) {
      ctx2d.save();
      ctx2d.strokeStyle = solved ? '#2ecc71' : '#00d4aa';
      ctx2d.lineWidth = 3;
      ctx2d.shadowColor = solved ? '#2ecc71' : '#00d4aa';
      ctx2d.shadowBlur = 10;
      ctx2d.beginPath();
      activeTrail.forEach((pt, i) => {
        if (i === 0) ctx2d.moveTo(pt.x, pt.y);
        else ctx2d.lineTo(pt.x, pt.y);
      });
      ctx2d.stroke();
      ctx2d.restore();
    }

    if (packet) {
      ctx2d.save();
      ctx2d.beginPath();
      ctx2d.arc(packet.x, packet.y, physics.packetRadius, 0, Math.PI * 2);
      ctx2d.fillStyle = '#d6fff6';
      ctx2d.shadowColor = '#00d4aa';
      ctx2d.shadowBlur = 16;
      ctx2d.fill();
      ctx2d.restore();
    }
  }

  async function handleWin() {
    if (solved || verifying) return;
    verifying = true;
    flying = false;
    updateUI();

    const inTarget = Boolean(packet && Math.hypot(packet.x - receiver.x, packet.y - receiver.y) <= receiver.radius);
    const payloadToken = ['rx', inTarget ? 'captured' : 'missed'].join('_');

    try {
      const ok = await ctx.checkAnswer('gravity_calibration', payloadToken);
      if (ok) {
        solved = true;
        saveProgress();
        updateUI();
        renderCanvas();
        setFeedback('success', 'Orbital slingshot successful! Packet captured by Receiver.');

        trackTimeout(() => {
          ctx.complete();
        }, 900);
      } else {
        setFeedback('warning', 'Calibration format rejected.');
      }
    } finally {
      verifying = false;
      updateUI();
    }
  }

  function handleFail(reason) {
    flying = false;
    lastTrail = [...activeTrail];
    packet = null;
    triggerShake();
    setFeedback('error', reason);
    updateUI();
  }

  function stepPhysics(dt) {
    if (!flying || !packet) return;

    for (const w of wells) {
      const dx = w.x - packet.x;
      const dy = w.y - packet.y;
      const distSq = dx * dx + dy * dy;
      const dist = Math.sqrt(distSq) || 1;

      if (dist < physics.wellCoreRadius) {
        handleFail('Packet swallowed by black hole event horizon! Adjust well spacing.');
        return;
      }

      const acc = physics.gravity / (distSq + physics.softening * physics.softening);
      packet.vx += (acc * (dx / dist)) * dt;
      packet.vy += (acc * (dy / dist)) * dt;
    }

    packet.x += packet.vx * dt;
    packet.y += packet.vy * dt;
    activeTrail.push({ x: packet.x, y: packet.y });

    // 1. Receiver radius collision
    if (Math.hypot(packet.x - receiver.x, packet.y - receiver.y) <= receiver.radius) {
      handleWin();
      return;
    }

    // 2. Firewall bounds collision
    const pr = physics.packetRadius;
    if (
      packet.x + pr >= firewall.x &&
      packet.x - pr <= firewall.x + firewall.width &&
      packet.y + pr >= firewall.y &&
      packet.y - pr <= firewall.y + firewall.height
    ) {
      handleFail('Packet intercepted by Firewall! Curve trajectory around the barrier.');
      return;
    }

    // 3. Out of bounds
    if (packet.x < 0 || packet.x > W || packet.y < 0 || packet.y > H) {
      handleFail('Packet drifted out of bounds! Reposition Gravity Wells and retry.');
    }
  }

  function tick(timestamp) {
    if (lastFrameTime === null) lastFrameTime = timestamp;
    const dt = Math.min(0.05, (timestamp - lastFrameTime) / 1000);
    lastFrameTime = timestamp;
    pulsePhase += dt;

    if (flying && !solved) {
      accumulator += dt;
      while (accumulator >= physics.fixedStep && flying) {
        stepPhysics(physics.fixedStep);
        accumulator -= physics.fixedStep;
      }
    } else {
      accumulator = 0;
    }

    renderCanvas();

    if (!solved) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = null;
    }
  }

  function findWellAt(x, y) {
    for (let i = wells.length - 1; i >= 0; i--) {
      if (Math.hypot(x - wells[i].x, y - wells[i].y) <= physics.wellDragRadius) {
        return i;
      }
    }
    return -1;
  }

  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (solved || flying || verifying) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;

      const pt = getCanvasCoords(e.clientX, e.clientY);
      const idx = findWellAt(pt.x, pt.y);
      if (idx === -1) return;

      e.preventDefault();
      draggingWellIdx = idx;
      dragOffset = { x: wells[idx].x - pt.x, y: wells[idx].y - pt.y };
      canvas.classList.add('is-dragging');
      setFeedback('', '');

      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
    },
    { signal: ctx.signal }
  );

  canvas.addEventListener(
    'pointermove',
    (e) => {
      if (solved || flying) {
        canvas.classList.remove('is-hover-well', 'is-dragging');
        return;
      }

      const pt = getCanvasCoords(e.clientX, e.clientY);

      if (draggingWellIdx !== -1) {
        const clamped = clampWellPosition(pt.x + dragOffset.x, pt.y + dragOffset.y);
        wells[draggingWellIdx].x = clamped.x;
        wells[draggingWellIdx].y = clamped.y;
        return;
      }

      const hoverIdx = findWellAt(pt.x, pt.y);
      canvas.classList.toggle('is-hover-well', hoverIdx !== -1);
    },
    { signal: ctx.signal }
  );

  const finishDrag = (e) => {
    if (draggingWellIdx === -1) return;
    draggingWellIdx = -1;
    canvas.classList.remove('is-dragging');
    try {
      if (canvas.hasPointerCapture && canvas.hasPointerCapture(e.pointerId)) {
        canvas.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }
    saveProgress();
  };

  canvas.addEventListener('pointerup', finishDrag, { signal: ctx.signal });
  canvas.addEventListener('pointercancel', finishDrag, { signal: ctx.signal });

  fireBtn.addEventListener(
    'click',
    () => {
      if (solved || flying || verifying) return;
      draggingWellIdx = -1;
      launches += 1;
      flying = true;
      accumulator = 0;
      packet = {
        x: emitter.x,
        y: emitter.y,
        vx: physics.launchVx,
        vy: physics.launchVy,
      };
      activeTrail = [{ x: emitter.x, y: emitter.y }];
      setFeedback('info', 'Packet launched! Tracking orbital trajectory...');
      saveProgress();
      updateUI();
    },
    { signal: ctx.signal }
  );

  resetBtn.addEventListener(
    'click',
    () => {
      if (solved || flying || verifying) return;
      wells = CONTENT.initialWells.map((w) => ({ ...w }));
      lastTrail = [];
      activeTrail = [];
      packet = null;
      setFeedback('info', 'Gravity Wells reset to initial coordinates.');
      saveProgress();
      updateUI();
    },
    { signal: ctx.signal }
  );

  updateUI();
  renderCanvas();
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
