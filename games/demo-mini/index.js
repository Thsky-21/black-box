// Placeholder mini game (framework-owned) so the flow can be played before the real games
// are integrated. Follows games/GEMINI.md. Answer (server-side): BLACKBOX.

export const meta = {
  id: 'demo-mini',
  kind: 'mini',
  title: 'Placeholder Puzzle',
  answerKeys: ['final'],
  estimatedMinutes: 1,
};

export function mount(root, ctx) {
  root.classList.add('game-demo-mini');
  root.innerHTML = `
    <p class="bb-subtitle">A stand-in until the real game for this slot is plugged in.</p>
    <div class="bb-instructions">
      <div class="bb-rule"><span>🎯</span><span>Type the word <strong>BLACKBOX</strong> and press <strong>Check</strong>.</span></div>
      <div class="bb-rule"><span>🧪</span><span>Try a wrong answer first to see the feedback.</span></div>
    </div>
    <div class="bb-card demo-mini-card">
      <input class="bb-input demo-mini-input" maxlength="40" placeholder="Your answer" autocomplete="off" spellcheck="false" />
      <button class="bb-btn bb-btn--gradient demo-mini-check">Check</button>
    </div>
    <div class="bb-feedback demo-mini-fb"></div>
  `;

  const card = root.querySelector('.demo-mini-card');
  const input = root.querySelector('.demo-mini-input');
  const btn = root.querySelector('.demo-mini-check');
  const fb = root.querySelector('.demo-mini-fb');
  let timer = 0;
  let done = false;

  function feedback(kind, text) {
    fb.className = 'bb-feedback demo-mini-fb is-' + kind;
    fb.textContent = text;
  }

  async function submit() {
    if (done || btn.disabled || !input.value.trim()) return;
    btn.disabled = true;
    const ok = await ctx.checkAnswer('final', input.value);
    if (ok) {
      done = true;
      input.classList.add('is-correct');
      input.disabled = true;
      card.classList.add('is-solved');
      feedback('success', '✅ Correct!');
      ctx.progress.set({ solved: true });
      timer = setTimeout(() => ctx.complete(), 900);
      return;
    }
    input.classList.remove('is-wrong');
    requestAnimationFrame(() => input.classList.add('is-wrong'));
    feedback('error', '❌ Not quite. Try again.');
    btn.disabled = false;
  }

  btn.addEventListener('click', submit, { signal: ctx.signal });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); }, { signal: ctx.signal });
  input.addEventListener('animationend', () => input.classList.remove('is-wrong'), { signal: ctx.signal });
  setTimeout(() => input.focus(), 50);

  return {
    unmount() { clearTimeout(timer); },
  };
}
