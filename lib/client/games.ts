// Client-side game loader. EXPLICIT static map only: a template-string import such as
// import(`@/games/${id}/index.js`) would make the bundler include every file under games/,
// including answers.js. Each game's game.css is imported here too (all selectors are
// scoped under .game-<id>, so loading them all is safe).
//
// Integrating a game: add its CSS import and a loader line below, put its id in
// lib/registry.ts, and move its answers/hints to server/answers/ (see server/games.ts).
import "@/games/bb-sealed-gates/game.css";
import "@/games/bb-ohm-sweet-ohm/game.css";
import "@/games/bb-heartbeat/game.css";
import "@/games/bb-silent-led/game.css";
import "@/games/bb-diwali-lights/game.css";
import "@/games/bb-final-transmission/game.css";
import "@/games/01-server-routing/game.css";
import "@/games/02-data-escape/game.css";
import "@/games/03-laser-bounce/game.css";
import "@/games/04-micro-picross/game.css";
import "@/games/05-frequency-sync/game.css";
import "@/games/06-codebreaker/game.css";
import "@/games/07-constraint-password/game.css";
import "@/games/08-towers-of-hanoi/game.css";
import "@/games/09-hex-core-bypass/game.css";
import "@/games/10-crypto-waveform/game.css";
import "@/games/11-anomaly-detection/game.css";
import "@/games/12-memory-matrix/game.css";
import "@/games/13-gravity-node/game.css";
import "@/games/14-sonar-ping/game.css";
import "@/games/15-cipher-wheels/game.css";
import "@/games/mini-circuit-match/game.css";
import "@/games/mini-led-echo/game.css";
import "@/games/mini-morse-riddles/game.css";
import "@/games/mini-logic-gates/game.css";
import "@/games/mini-anagram/game.css";
import "@/games/mini-dead-terminal/game.css";

export type GameMeta = {
  id: string;
  kind: "mini" | "blackbox";
  title: string;
  answerKeys: string[];
  estimatedMinutes?: number;
};

export type HintResult = { ok: boolean; hint?: string; index?: number; cost?: number; reason?: "no-points" | "no-hints-left" };

export type GameCtx = {
  signal: AbortSignal;
  complete(): void;
  checkAnswer(key: string, value: unknown): Promise<boolean>;
  buyHint(): Promise<HintResult>;
  hintCosts: readonly number[];
  progress: { get(): Record<string, unknown>; set(obj: unknown): void };
};

export type GameModule = {
  meta: GameMeta;
  mount(root: HTMLElement, ctx: GameCtx): { unmount?(): void } | void;
};

const LOADERS: Record<string, () => Promise<unknown>> = {
  "bb-sealed-gates": () => import("@/games/bb-sealed-gates/index.js"),
  "bb-ohm-sweet-ohm": () => import("@/games/bb-ohm-sweet-ohm/index.js"),
  "bb-heartbeat": () => import("@/games/bb-heartbeat/index.js"),
  "bb-silent-led": () => import("@/games/bb-silent-led/index.js"),
  "bb-diwali-lights": () => import("@/games/bb-diwali-lights/index.js"),
  "bb-final-transmission": () => import("@/games/bb-final-transmission/index.js"),
  "01-server-routing": () => import("@/games/01-server-routing/index.js"),
  "02-data-escape": () => import("@/games/02-data-escape/index.js"),
  "03-laser-bounce": () => import("@/games/03-laser-bounce/index.js"),
  "04-micro-picross": () => import("@/games/04-micro-picross/index.js"),
  "05-frequency-sync": () => import("@/games/05-frequency-sync/index.js"),
  "06-codebreaker": () => import("@/games/06-codebreaker/index.js"),
  "07-constraint-password": () => import("@/games/07-constraint-password/index.js"),
  "08-towers-of-hanoi": () => import("@/games/08-towers-of-hanoi/index.js"),
  "09-hex-core-bypass": () => import("@/games/09-hex-core-bypass/index.js"),
  "10-crypto-waveform": () => import("@/games/10-crypto-waveform/index.js"),
  "11-anomaly-detection": () => import("@/games/11-anomaly-detection/index.js"),
  "12-memory-matrix": () => import("@/games/12-memory-matrix/index.js"),
  "13-gravity-node": () => import("@/games/13-gravity-node/index.js"),
  "14-sonar-ping": () => import("@/games/14-sonar-ping/index.js"),
  "15-cipher-wheels": () => import("@/games/15-cipher-wheels/index.js"),
  "mini-circuit-match": () => import("@/games/mini-circuit-match/index.js"),
  "mini-led-echo": () => import("@/games/mini-led-echo/index.js"),
  "mini-morse-riddles": () => import("@/games/mini-morse-riddles/index.js"),
  "mini-logic-gates": () => import("@/games/mini-logic-gates/index.js"),
  "mini-anagram": () => import("@/games/mini-anagram/index.js"),
  "mini-dead-terminal": () => import("@/games/mini-dead-terminal/index.js"),
};

export async function loadGame(id: string): Promise<GameModule> {
  const load = LOADERS[id];
  if (!load) throw new Error(`Game "${id}" is not registered in lib/client/games.ts`);
  return (await load()) as GameModule;
}
