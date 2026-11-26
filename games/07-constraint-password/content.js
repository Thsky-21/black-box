/**
 * 07-constraint-password — Puzzle Content & Escalating Rules
 *
 * Each rule provides a display prompt and a deterministic validator function.
 */

export const CONTENT = {
  subtitle:
    'Forge a master passphrase that simultaneously satisfies every expanding security protocol constraint injected by the kernel.',
  badgeText: '🛡️ POLICY ENGINE — SATISFY ALL RULES SIMULTANEOUSLY',
  rulesInfo: [
    { icon: '🎯', html: '<strong>Objective:</strong> Type a single passphrase that passes every revealed system rule.' },
    { icon: '📈', html: '<strong>Progressive Reveal:</strong> Passing the newest rule unlocks the next constraint automatically.' },
    { icon: '⚠️', html: '<strong>Regression Watch:</strong> Editing your input can break earlier rules — all rules must stay green together.' },
  ],
  constraints: [
    {
      id: 1,
      text: 'Rule 01: Password must be at least 6 characters long.',
      test: (val) => val.length >= 6,
    },
    {
      id: 2,
      text: 'Rule 02: Must include at least one uppercase letter (A–Z).',
      regex: /[A-Z]/,
      test: (val) => /[A-Z]/.test(val),
    },
    {
      id: 3,
      text: 'Rule 03: Must contain at least two numeric digits (0–9).',
      test: (val) => (val.match(/\d/g) || []).length >= 2,
    },
    {
      id: 4,
      text: 'Rule 04: Must include a security symbol from ! @ # $ %',
      regex: /[!@#$%]/,
      test: (val) => /[!@#$%]/.test(val),
    },
    {
      id: 5,
      text: 'Rule 05: The sum of all digits in the password must equal exactly 14.',
      test: (val) => {
        const digits = val.match(/\d/g);
        if (!digits || digits.length === 0) return false;
        const sum = digits.reduce((acc, d) => acc + Number(d), 0);
        return sum === 14;
      },
    },
    {
      id: 6,
      text: 'Rule 06: Must contain a valid uppercase protocol tag: TCP, UDP, SSH, or HEX.',
      regex: /(TCP|UDP|SSH|HEX)/,
      test: (val) => /(TCP|UDP|SSH|HEX)/.test(val),
    },
    {
      id: 7,
      text: 'Rule 07: Must terminate with an even digit (0, 2, 4, 6, 8) or the # symbol.',
      regex: /[02468#]$/,
      test: (val) => /[02468#]$/.test(val),
    },
  ],
};
