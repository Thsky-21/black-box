import "server-only";
import type { AnswerRule } from "../judge";

// Mini game: Micro Picross (games/04-micro-picross). 49-char row-major string,
// "1" = filled, "0" = empty or ×-marked. The 7x7 clues in content.js admit exactly
// one solution (verified by exhaustive search; also solvable by line logic alone):
//   . . # # # . .
//   . # # # # # .
//   . . # . # . .
//   # # . . . # #
//   # # . . . # #
//   # . . # . . #
//   . # # . # # .
export const ANSWERS: Record<string, AnswerRule> = {
  picross_state: "0011100011111000101001100011110001110010010110110",
};
