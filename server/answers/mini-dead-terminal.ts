import "server-only";
import type { AnswerRule } from "../judge";

// The Dead Terminal (mini). The six crc=PASS fragments ordered by seg number.
export const ANSWERS: Record<string, AnswerRule> = {
  password: "BUFFER",
};
