import "server-only";
import type { AnswerRule } from "../judge";

// Mini game: Laser Bounce (games/03-laser-bounce). The client submits the
// row-major mirror config "<r>,<c>:<rot>|..." only when its own beam trace hits
// the receiver. An exhaustive search over every reachable board (6.27M configs:
// 0-3 inventory mirrors on 34 free cells x 4 rotations, x 16 pre-placed
// rotations) found exactly one solved state, which uses all 5 mirrors.
export const ANSWERS: Record<string, AnswerRule> = {
  mirror_config: "0,5:3|2,1:2|2,3:3|5,1:1|5,5:0",
};
