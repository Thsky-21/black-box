import "server-only";
import type { AnswerRule } from "../judge";

// Placeholder Black Box game so the flow works before Aayush's games arrive.
export const ANSWERS: Record<string, AnswerRule> = {
  final: ["NAND", "NAND GATE"],
};

export const HINTS = [
  "Placeholder hint 1: the output is low only when every input is high.",
  "Placeholder hint 2: it is an AND gate followed by a NOT gate.",
  "Placeholder hint 3: the universal gate whose name starts with N.",
] as const;
