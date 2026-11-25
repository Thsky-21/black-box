import "server-only";
import type { AnswerRule } from "../judge";

// Mini game: LED Echo. Value = the colour ids the player pressed, in order.
// level-1: as flashed. level-2: diagonal opposite (red↔yellow, green↔blue). level-3: reversed.
export const ANSWERS: Record<string, AnswerRule> = {
  "level-1": { type: "exact", value: ["red", "blue", "yellow", "green", "blue", "red"] },
  "level-2": { type: "exact", value: ["blue", "yellow", "red", "red", "green", "yellow", "blue", "green"] },
  "level-3": { type: "exact", value: ["blue", "yellow", "green", "red", "yellow", "blue", "blue", "red", "green", "yellow"] },
};
