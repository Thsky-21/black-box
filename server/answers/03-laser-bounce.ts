import "server-only";
import type { AnswerRule } from "../judge";

// Mini game: Laser Bounce (games/03-laser-bounce). The client submits the
// row-major mirror config "<r>,<c>:<rot>|..." only when its own beam trace hits
// the receiver. Layout since 2026-11-25: 1 fixed mount (P2 at 5,1) + 4 inventory
// mirrors. An exhaustive search that follows the beam through every possible
// placement/rotation found exactly one solved board, which uses all 5 mirrors.
export const ANSWERS: Record<string, AnswerRule> = {
  mirror_config: "0,5:3|2,1:2|2,3:3|5,1:1|5,5:0",
};
