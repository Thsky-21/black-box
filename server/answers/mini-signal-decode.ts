import "server-only";
import type { AnswerRule } from "../judge";

// Signal Decode (mini). LED rows decode (after flipping the two barred rows) to P H R I C E → CIPHER.
export const ANSWERS: Record<string, AnswerRule> = {
  word: ["CIPHER", "CYPHER"],
};
