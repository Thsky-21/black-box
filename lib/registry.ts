// Order of play: checkpoint → 5 game ids (4 mini, then the Black Box game).
// Public (game ids are not secret). Answers/hints live in server/games.ts.
// When one of Aayush's games is integrated, replace a placeholder id here
// AND register its answers in server/games.ts.
import { CHECKPOINTS, GAMES_PER_CHECKPOINT, type GameKind } from "./config";

const ORDER: readonly (readonly string[])[] = [
  ["01-server-routing", "02-data-escape", "03-laser-bounce", "04-micro-picross", "bb-sealed-gates"],
  ["mini-circuit-match", "mini-led-echo", "mini-morse-riddles", "mini-logic-gates", "bb-ohm-sweet-ohm"],
  ["mini-dead-terminal", "mini-anagram", "demo-mini", "demo-mini", "bb-heartbeat"],
];

export type Slot = {
  /** 0-based index over all 15 games, in play order. */
  slot: number;
  /** 1-based checkpoint number. */
  checkpoint: number;
  /** 1-based position inside the checkpoint (5 = Black Box game). */
  game: number;
  gameId: string;
  kind: GameKind;
};

if (ORDER.length !== CHECKPOINTS || ORDER.some((c) => c.length !== GAMES_PER_CHECKPOINT)) {
  throw new Error(`registry: expected ${CHECKPOINTS} checkpoints × ${GAMES_PER_CHECKPOINT} games`);
}

export const SLOTS: readonly Slot[] = ORDER.flatMap((ids, c) =>
  ids.map((gameId, g) => ({
    slot: c * GAMES_PER_CHECKPOINT + g,
    checkpoint: c + 1,
    game: g + 1,
    gameId,
    kind: g === GAMES_PER_CHECKPOINT - 1 ? ("blackbox" as const) : ("mini" as const),
  })),
);
