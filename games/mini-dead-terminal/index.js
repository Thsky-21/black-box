import { CONTENT } from './content.js';

export const meta = {
  id: 'mini-dead-terminal',
  kind: 'mini',
  title: 'The Dead Terminal',
  answerKeys: ['password'],
  estimatedMinutes: 5,
};

const TOTAL = CONTENT.listed.length + 1;   // 5 listed probes + 1 hidden
const FIELD_AFTER = 5;                     // password field opens after this many probes
const MAX_WRONG = 3;                       // wrong passwords in a row before a lockout
const LOCK_MS = 20000;

function boxed(lines) {
  const w = Math.max(...lines.map((l) => l.length)) + 4;
  return [
    '╔' + '═'.repeat(w) + '╗',
    ...lines.map((l) => '║  ' + l.padEnd(w - 2) + '║'),
    '╚' + '═'.repeat(w) + '╝',
  ];
}

export function mount(root, ctx) {
  const P = 'game-mini-dead-terminal';
  root.classList.add(P);

  const timers = new Set();
  const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; };
  const wait = (ms) => new Promise((r) => later(r, ms));
  let lockTick = null;
  let dead = false;

  // ── state (restored from ctx.progress) ──
  const saved = ctx.progress.get() || {};
  const known = new Set([...CONTENT.listed, CONTENT.hidden]);
  const st = {
    probed: Array.isArray(saved.probed) ? [...new Set(saved.probed.filter((p) => known.has(p)))] : [],
    help: saved.help === true,
    wrong: Number.isInteger(saved.wrong) && saved.wrong >= 0 ? saved.wrong : 0,
    lockUntil: typeof saved.lockUntil === 'number' ? saved.lockUntil : 0,
    solved: saved.solved === true,
  };
  const save = () => ctx.progress.set({ ...st });
  let busy = false;          // a password check is in flight
  let completed = false;
  const cmdHist = [];
  let histPos = 0;
  let queue = Promise.resolve();

  // ── markup ──
  root.innerHTML = `
    <div class="bb-badge">${CONTENT.badge}</div>
    <p class="bb-subtitle">${CONTENT.subtitle}</p>
    <div class="bb-instructions">
      ${CONTENT.rules.map(([e, t]) => `<div class="bb-rule"><span>${e}</span><span>${t}</span></div>`).join('')}
    </div>

    <div class="dt-probes">
      <div class="dt-probes__top">
        <span class="bb-label">System probes</span>
        <span class="dt-probes__n bb-mono"></span>
      </div>
      <div class="dt-probes__bar"><div class="dt-probes__fill"></div></div>
    </div>

    <div class="bb-penalty dt-penalty">
      <div class="bb-penalty__title">🔒 TERMINAL LOCKED: too many wrong passwords</div>
      <div class="bb-penalty__count dt-penalty__n">20</div>
    </div>

    <div class="dt-term">
      <div class="dt-bar">
        <span class="dt-dots"><i class="r"></i><i class="y"></i><i class="g"></i></span>
        <span class="dt-title">${CONTENT.title}</span>
        <span class="dt-status"><i class="dt-status__dot"></i><span class="dt-status__txt">LOCKED</span></span>
      </div>
      <div class="dt-body">
        <div class="dt-out" aria-live="polite"></div>
        <label class="dt-promptline">
          <span class="dt-prompt">${CONTENT.prompt}</span>
          <input class="dt-in" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Terminal command" />
        </label>
      </div>
    </div>
    <div class="dt-hidden bb-hidden-hint">${CONTENT.hiddenHint}</div>

    <div class="dt-chips" hidden>
      <span class="bb-label">Known commands</span>
      <div class="dt-chips__row">
        ${CONTENT.listed.map((c) => `<button type="button" class="dt-chip" data-c="${c}">${c}</button>`).join('')}
      </div>
    </div>

    <div class="dt-unlock" hidden>
      <div class="bb-label">Enter password</div>
      <div class="dt-unlock__row">
        <input class="bb-input dt-pw" type="text" maxlength="12" autocomplete="off" spellcheck="false" placeholder="6 letters" aria-label="Password" />
        <button type="button" class="bb-btn bb-btn--gradient dt-pw-go">🔓 Unlock</button>
      </div>
    </div>

    <div class="bb-feedback dt-feedback"></div>
  `;

  const $ = (s) => root.querySelector(s);
  const on = (el, ev, fn) => el.addEventListener(ev, fn, { signal: ctx.signal });
  const term = $('.dt-term');
  const body = $('.dt-body');
  const out = $('.dt-out');
  const input = $('.dt-in');
  const chips = $('.dt-chips');
  const unlockBox = $('.dt-unlock');
  const pw = $('.dt-pw');
  const pwBtn = $('.dt-pw-go');
  const feedback = $('.dt-feedback');
  const penalty = $('.dt-penalty');

  function setFeedback(kind, text) {
    feedback.className = 'bb-feedback dt-feedback' + (kind ? ' is-' + kind : '');
    feedback.textContent = text || '';
  }
  const scroll = () => { body.scrollTop = body.scrollHeight; };
  const replay = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };

  // ── output ──
  function addLine(kind, text) {
    const d = document.createElement('div');
    d.className = 'dt-line' + (kind ? ' is-' + kind : '');
    d.textContent = text;
    out.appendChild(d);
    scroll();
    return d;
  }
  async function typeLine(kind, text) {
    const d = addLine(kind, '');
    const caret = document.createElement('span');
    caret.className = 'dt-caret';
    for (let i = 0; i < text.length; i += 3) {
      d.textContent = text.slice(0, i + 3);
      d.appendChild(caret);
      scroll();
      await wait(14);
    }
    caret.remove();
  }
  async function printLines(lines, mode) {
    for (const [kind, text] of lines) {
      if (dead) return;
      if (mode === 'type') await typeLine(kind, text);
      else {
        addLine(kind, text);
        if (mode === 'stagger') await wait(60 + Math.random() * 70);
      }
    }
  }
  const echo = (cmd) => addLine('cmd', `${CONTENT.prompt} ${cmd}`);

  // ── render ──
  function render() {
    const n = st.probed.length;
    $('.dt-probes__n').textContent = `${n} / ${TOTAL}`;
    $('.dt-probes__fill').style.width = `${(n / TOTAL) * 100}%`;
    $('.dt-probes').classList.toggle('is-full', n >= TOTAL);
    chips.hidden = !st.help;
    chips.querySelectorAll('.dt-chip').forEach((c) => c.classList.toggle('is-used', st.probed.includes(c.dataset.c)));
    unlockBox.hidden = !(n >= FIELD_AFTER || st.solved);
    const locked = isLocked();
    pw.disabled = st.solved || locked;
    pwBtn.disabled = st.solved || locked || busy;
    term.classList.toggle('is-solved', st.solved);
    $('.dt-status__txt').textContent = st.solved ? 'UNLOCKED' : 'LOCKED';
    if (st.solved) {
      input.disabled = true;
      pw.classList.add('is-correct');
      unlockBox.classList.add('is-solved');
    }
  }
  const isLocked = () => st.lockUntil > Date.now();

  function startLockTimer() {
    if (lockTick) clearInterval(lockTick);
    const tickFn = () => {
      const left = Math.ceil((st.lockUntil - Date.now()) / 1000);
      if (left <= 0) {
        clearInterval(lockTick); lockTick = null;
        penalty.classList.remove('is-show');
        st.lockUntil = 0; save();
        render();
        setFeedback('info', 'Terminal unlocked for input again. Check your fragments before the next try.');
        return;
      }
      penalty.classList.add('is-show');
      $('.dt-penalty__n').textContent = String(left);
    };
    tickFn();
    if (isLocked()) lockTick = setInterval(tickFn, 250);
  }

  // ── password ──
  async function tryPassword(raw) {
    const value = String(raw || '').trim();
    if (st.solved) { addLine('dim', 'already unlocked.'); return; }
    if (!value) { addLine('err', 'usage: unlock <password>'); return; }
    if (isLocked()) {
      addLine('err', `LOCKED OUT. try again in ${Math.ceil((st.lockUntil - Date.now()) / 1000)}s.`);
      replay(term, 'is-glitch');
      return;
    }
    if (busy) return;
    busy = true; render();
    addLine('dim', 'verifying key ...');
    setFeedback('info', 'Checking…');
    let ok = false;
    try { ok = await ctx.checkAnswer('password', value); } catch { ok = false; }
    busy = false;
    if (dead) return;
    if (ok) {
      st.solved = true; st.wrong = 0; st.lockUntil = 0; save();
      pw.value = value.toUpperCase();
      render();
      await printLines([
        ['ok', '█ ACCESS GRANTED █'],
        ['ok', 'archive node 7 is awake. welcome back, operator.'],
      ], 'stagger');
      setFeedback('success', '✅ ACCESS GRANTED. The dead terminal lives again!');
      later(finish, 1200);
      return;
    }
    st.wrong += 1;
    addLine('err', 'ACCESS DENIED.');
    replay(term, 'is-glitch');
    if (!unlockBox.hidden) replay(pw, 'is-wrong');
    if (st.wrong >= MAX_WRONG) {
      st.wrong = 0;
      st.lockUntil = Date.now() + LOCK_MS;
      save(); render();
      addLine('err', `security lockout: ${LOCK_MS / 1000}s.`);
      setFeedback('error', '❌ Wrong again. The terminal is locked for a moment. Not every bracket is a fragment…');
      startLockTimer();
    } else {
      save(); render();
      const left = MAX_WRONG - st.wrong;
      setFeedback('error', `❌ Access denied. ${left} ${left === 1 ? 'try' : 'tries'} before a lockout. (If a correct-looking key keeps failing, wait a few seconds: the system throttles fast guesses.)`);
    }
  }

  function finish() {
    if (completed) return;
    completed = true;
    ctx.complete();
  }

  // ── commands ──
  async function probe(id) {
    const dump = CONTENT.dumps[id];
    if (st.probed.includes(id)) {
      addLine('dim', `${id}: already probed. replaying cached dump ...`);
      await printLines(dump, 'instant');
      return;
    }
    st.probed.push(id);
    save(); render();
    await printLines(dump, 'stagger');
    const n = st.probed.length;
    if (n >= TOTAL) {
      addLine('dim', 'all cores probed. assemble the key: unlock <password>');
      setFeedback('info', `All ${TOTAL} cores probed. Assemble the password!`);
    } else if (n === FIELD_AFTER) {
      setFeedback('info', `${n} / ${TOTAL} probes. The password field is open below the terminal.`);
    } else if (id === CONTENT.hidden) {
      setFeedback('info', '🕵️ An unlisted core answered!');
    } else {
      setFeedback(null);
    }
  }

  async function exec(raw) {
    const line = raw.trim();
    echo(line);
    if (!line) return;
    const parts = line.split(/\s+/);
    let c = parts[0].toLowerCase();
    let arg = parts.slice(1).join(' ');
    if (c === 'probe' && parts[1]) { c = parts[1].toLowerCase(); arg = parts.slice(2).join(' '); }

    const id = Object.prototype.hasOwnProperty.call(CONTENT.aliases, c) ? CONTENT.aliases[c] : null;
    if (id) return probe(id);

    switch (c) {
      case 'help':
      case '?':
        await printLines(CONTENT.help, 'stagger');
        if (!st.help) { st.help = true; save(); render(); }
        return;
      case 'clear':
      case 'cls':
        out.innerHTML = '';
        return;
      case 'ls':
      case 'dir':
        return printLines(CONTENT.ls, 'stagger');
      case 'cat':
      case 'type':
      case 'more': {
        const f = arg.toLowerCase();
        if (!f) { addLine('err', 'usage: cat <file>'); return; }
        const lines = CONTENT.files[f] || CONTENT.files[f.replace(/^\.\//, '')];
        if (lines) return printLines(lines, 'stagger');
        if (/\.core\*?$|^cores\/?/.test(f)) { addLine('err', `cat: ${arg}: binary file. probe the core by name instead.`); return; }
        addLine('err', `cat: ${arg}: no such file`);
        return;
      }
      case 'whoami':
        return printLines(CONTENT.whoami, 'stagger');
      case 'history':
        await printLines(CONTENT.history, 'stagger');
        if (cmdHist.length > 1) {
          addLine('dim', '-- this session --');
          cmdHist.slice(0, -1).forEach((h, i) => addLine('', `    ${i + 1}  ${h}`));
        }
        return;
      case 'sudo':
      case 'su':
        replay(term, 'is-glitch');
        return printLines(CONTENT.sudo, 'stagger');
      case 'unlock':
      case 'login':
      case 'password':
        return tryPassword(arg);
      case 'reboot':
      case 'shutdown':
      case 'exit':
      case 'logout':
        addLine('err', `${c}: permission denied. nothing leaves archive node 7.`);
        return;
      default: {
        const tpl = CONTENT.errors[Math.floor(Math.random() * CONTENT.errors.length)];
        addLine('err', tpl.replace('{c}', parts[0].slice(0, 24)));
        replay(term, 'is-glitch');
      }
    }
  }

  function run(cmd) {
    if (st.solved && !/^\s*(clear|cls|help|ls|whoami|history)\b/i.test(cmd)) {
      echo(cmd); addLine('dim', 'the terminal is unlocked. nothing more to probe.');
      return;
    }
    if (cmd.trim()) { cmdHist.push(cmd.trim()); }
    histPos = cmdHist.length;
    queue = queue.then(() => (dead ? null : exec(cmd))).catch(() => {});
  }

  // ── input ──
  on(input, 'keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const v = input.value;
      input.value = '';
      run(v);
    } else if (e.key === 'ArrowUp') {
      if (!cmdHist.length) return;
      e.preventDefault();
      histPos = Math.max(0, histPos - 1);
      input.value = cmdHist[histPos] || '';
    } else if (e.key === 'ArrowDown') {
      if (!cmdHist.length) return;
      e.preventDefault();
      histPos = Math.min(cmdHist.length, histPos + 1);
      input.value = cmdHist[histPos] || '';
    }
  });
  on(body, 'click', () => { if (!window.getSelection()?.toString()) input.focus(); });
  chips.querySelectorAll('.dt-chip').forEach((b) => on(b, 'click', () => { run(b.dataset.c); input.focus(); }));
  on(pwBtn, 'click', () => {
    const v = pw.value;
    if (!v.trim()) { replay(pw, 'is-wrong'); return; }
    echo(`unlock ${'*'.repeat(v.trim().length)}`);
    queue = queue.then(() => (dead ? null : tryPassword(v))).catch(() => {});
  });
  on(pw, 'keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); pwBtn.click(); } });
  on(pw, 'input', () => pw.classList.remove('is-wrong'));

  // ── boot ──
  const banner = [...boxed(CONTENT.bannerBox).map((l) => ['hd', l]), ['', ''], ...CONTENT.bannerLines.map((l) => ['', l])];
  const fresh = !st.help && st.probed.length === 0 && !st.solved;
  render();
  if (isLocked()) startLockTimer();

  queue = queue.then(async () => {
    if (fresh) {
      input.disabled = true;
      await printLines(banner, 'type');
      if (dead) return;
      input.disabled = false;
      input.focus({ preventScroll: true });
      return;
    }
    // restore: re-print everything instantly
    await printLines(banner, 'instant');
    if (st.help) { echo('help'); await printLines(CONTENT.help, 'instant'); }
    for (const id of st.probed) { echo(id); await printLines(CONTENT.dumps[id], 'instant'); }
    if (st.solved) {
      await printLines([['ok', '█ ACCESS GRANTED █'], ['ok', 'archive node 7 is awake. welcome back, operator.']], 'instant');
      setFeedback('success', '✅ ACCESS GRANTED. The dead terminal lives again!');
      later(finish, 300);
    }
  }).catch(() => {});

  return {
    unmount() {
      dead = true;
      timers.forEach(clearTimeout);
      timers.clear();
      if (lockTick) { clearInterval(lockTick); lockTick = null; }
    },
  };
}
