import "server-only";
import type { AnswerRule } from "../judge";

// Anagram Overload (mini). Four scrambled words, solved in order. Word 4's tiles
// carry one decoy letter (A) that is not part of the answer.
export const ANSWERS: Record<string, AnswerRule> = {
  "word-1": "CIRCUIT",
  "word-2": "INDUCTOR",
  "word-3": "OSCILLATOR",
  "word-4": "MULTIPLEXER",
};
