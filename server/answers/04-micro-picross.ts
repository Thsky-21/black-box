import "server-only";
import type { AnswerRule } from "../judge";

// Mini game: Micro Picross (games/04-micro-picross). 25-char row-major string,
// "1" = filled, "0" = empty or ×-marked. The clues in content.js admit exactly
// one solution (verified by exhaustive search over all row candidates):
//   1 1 1 1 0
//   1 0 0 1 1
//   1 1 1 1 1
//   1 0 0 0 1
//   1 1 1 1 1
export const ANSWERS: Record<string, AnswerRule> = {
  picross_state: "1111010011111111000111111",
};
