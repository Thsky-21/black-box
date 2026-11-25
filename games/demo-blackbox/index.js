// Placeholder Black Box game (framework-owned) so the flow and the hint purchase can be
// played before the real games are integrated. Follows games/GEMINI.md. Answer: NAND.

export const meta = {
  id: 'demo-blackbox',
  kind: 'blackbox',
  title: 'Placeholder Black Box',
  answerKeys: ['final'],
  estimatedMinutes: 2,
};

const ROWS = [['0', '0', '1'], ['0', '1', '1'], ['1', '0', '1'], ['1', '1', '0']];

export function mount(root, ctx) {
  root.classList.add('game-demo-blackbox');
  root.innerHTML = `
    <div class="bb-badge">⚡ Black Box game: 100 points. Hints cost points.</div>
    <p class="bb-subtitle">Probe the box: the table shows what comes out for every input. Name the gate inside.</p>
    <div class="bb-instructions">
      <div class="bb-rule"><span>🔍</span><span>Study the truth table of the <strong>hidden gate</strong>.</span></div>
      <div class="bb-rule"><span>💡</span><span>Stuck? Buy a hint. Hints cost <strong>${ctx.hintCosts.join(', ')}</strong> points in order.</span></div>
    </div>
    <div class="bb-card demo-bb-table-wrap">
      <table class="demo-bb-table">
        <thead><tr><th>A</th><th>B</th><th>OUT</th></tr></thead>
        <tbody>${ROWS.map((r) => `<tr><td>${r[0]}</td><td>${r[1]}</td><td class="demo-bb-out">${r[2]}</td></tr>`).join('')}</tbody>
      </table>
    </div>
    <div class="demo-bb-answer">
      <input class="bb-input demo-bb-input" maxlength="40" placeholder="Gate name" autocomplete="off" spellcheck="false" />
      <button class="bb-btn bb-btn--gradient demo-bb-check">Check</button>
    </div>
    <div class="bb-feedback demo-bb-fb"></div>
    <div class="demo-bb-hints">
      <button class="bb-btn bb-btn--ghost demo-bb-buy"></button>
      <div class="bb-card demo-bb-confirm" hidden>
        <p class="demo-bb-confirm-text"></p>
        <div class="demo-bb-confirm-btns">
          <button class="bb-btn bb-btn--primary demo-bb-yes">Yes, buy it</button>
          <button class="bb-btn bb-btn--ghost demo-bb-no">Cancel</button>
        </div>
      </div>
      <ol class="demo-bb-hint-list"></ol>
    </div>
  `;

  const $ = (s) => root.querySelector(s);
  const input = $('.demo-bb-input');
  const check = $('.demo-bb-check');
  const fb = $('.demo-bb-fb');
  const buy = $('.demo-bb-buy');
  const confirmBox = $('.demo-bb-confirm');
  const list = $('.demo-bb-hint-list');
  const saved = ctx.progress.get();
  let hints = Array.isArray(saved.hints) ? saved.hints : [];
  let timer = 0;
  let done = false;

  function feedback(kind, text) {
    fb.className = 'bb-feedback demo-bb-fb is-' + kind;
    fb.textContent = text;
  }

  function renderHints() {
    list.innerHTML = hints.map((h) => `<li>${h.replace(/</g, '&lt;')}</li>`).join('');
    const n = hints.length + 1;
    if (n > ctx.hintCosts.length) {
      buy.disabled = true;
      buy.textContent = 'All hints used';
    } else {
      buy.disabled = false;
      buy.textContent = `💡 Buy hint ${n} of ${ctx.hintCosts.length} (−${ctx.hintCosts[n - 1]} pts)`;
    }
  }

  buy.addEventListener('click', () => {
    const n = hints.length + 1;
    $('.demo-bb-confirm-text').textContent = `Spend ${ctx.hintCosts[n - 1]} points for hint ${n}?`;
    confirmBox.hidden = false;
    buy.hidden = true;
  }, { signal: ctx.signal });

  $('.demo-bb-no').addEventListener('click', () => { confirmBox.hidden = true; buy.hidden = false; }, { signal: ctx.signal });

  $('.demo-bb-yes').addEventListener('click', async () => {
    confirmBox.hidden = true;
    buy.hidden = false;
    buy.disabled = true;
    const res = await ctx.buyHint();
    if (res.ok) {
      hints[res.index - 1] = res.hint;
      hints = hints.filter(Boolean);
      ctx.progress.set({ hints });
      feedback('info', `💡 Hint ${res.index} unlocked (−${res.cost} points).`);
    } else if (res.reason === 'no-points') {
      feedback('warning', 'Not enough points for this hint yet.');
    }
    renderHints();
  }, { signal: ctx.signal });

  async function submit() {
    if (done || check.disabled || !input.value.trim()) return;
    check.disabled = true;
    const ok = await ctx.checkAnswer('final', input.value);
    if (ok) {
      done = true;
      input.classList.add('is-correct');
      input.disabled = true;
      buy.disabled = true;
      $('.demo-bb-table-wrap').classList.add('is-solved');
      feedback('success', '✅ Box cracked! It is a NAND gate.');
      timer = setTimeout(() => ctx.complete(), 1200);
      return;
    }
    input.classList.remove('is-wrong');
    requestAnimationFrame(() => input.classList.add('is-wrong'));
    feedback('error', '❌ That is not the gate inside.');
    check.disabled = false;
  }

  check.addEventListener('click', submit, { signal: ctx.signal });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); }, { signal: ctx.signal });
  input.addEventListener('animationend', () => input.classList.remove('is-wrong'), { signal: ctx.signal });

  renderHints();

  return {
    unmount() { clearTimeout(timer); },
  };
}
