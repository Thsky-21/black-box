// Order of play: checkpoint → its mini games, then its Black Box game(s).
// Checkpoints 1–2: 7 mini games + 1 Black Box game. Checkpoint 3: 6 mini games +
// 1 Black Box game. Checkpoint 4 (the finale): 2 Black Box games only. Public
// (game ids are not secret). Answers/hints live in server/games.ts.
// When a game is integrated, place its id here AND register its
// answers in server/games.ts.
import { CHECKPOINTS, POINTS, TOTAL_SLOTS, type GameKind } from "./config";

const ORDER: readonly { mini: readonly string[]; blackbox: readonly string[] }[] = [
  {
    mini: [
      "01-server-routing",
      "02-data-escape",
      "03-laser-bounce",
      "04-micro-picross",
      "05-frequency-sync",
      "11-anomaly-detection",
      "12-memory-matrix",
    ],
    blackbox: ["bb-sealed-gates"],
  },
  {
    mini: [
      "mini-circuit-match",
      "mini-led-echo",
      "mini-morse-riddles",
      "mini-logic-gates",
      "06-codebreaker",
      "08-towers-of-hanoi",
      "09-hex-core-bypass",
    ],
    blackbox: ["bb-heartbeat"],
  },
  {
    mini: [
      "mini-dead-terminal",
      "10-crypto-waveform",
      "07-constraint-password",
      "14-sonar-ping",
      "13-gravity-node",
      "15-cipher-wheels",
    ],
    blackbox: ["bb-silent-led"],
  },
  { mini: [], blackbox: ["bb-diwali-lights", "bb-final-transmission"] },
];

export type Slot = {
  /** 0-based index over all games, in play order. */
  slot: number;
  /** 1-based checkpoint number. */
  checkpoint: number;
  /** 1-based position inside the checkpoint. */
  game: number;
  /** Number of games in this checkpoint. */
  of: number;
  gameId: string;
  kind: GameKind;
};

export const SLOTS: readonly Slot[] = ORDER.flatMap((cp, c) => {
  const ids: [string, GameKind][] = [
    ...cp.mini.map((id): [string, GameKind] => [id, "mini"]),
    ...cp.blackbox.map((id): [string, GameKind] => [id, "blackbox"]),
  ];
  return ids.map(([gameId, kind], g) => ({ slot: 0, checkpoint: c + 1, game: g + 1, of: ids.length, gameId, kind }));
}).map((s, i) => ({ ...s, slot: i }));

/** Games per checkpoint, in order (for the header pills). */
export const CHECKPOINT_SIZES: readonly number[] = ORDER.map((cp) => cp.mini.length + cp.blackbox.length);

/** Maximum score without hints. */
export const MAX_POINTS = SLOTS.reduce((sum, s) => sum + POINTS[s.kind], 0);

if (ORDER.length !== CHECKPOINTS || SLOTS.length !== TOTAL_SLOTS) {
  throw new Error(`registry: expected ${CHECKPOINTS} checkpoints and ${TOTAL_SLOTS} games, got ${ORDER.length} / ${SLOTS.length}`);
}
