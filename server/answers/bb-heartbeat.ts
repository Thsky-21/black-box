import "server-only";
import type { AnswerRule } from "../judge";

// CP3 Black Box: The Heartbeat Box (games/bb-heartbeat). 4-bit LFSR, period 15,
// first all-ON at press 11 → 100th all-ON at 11 + 99 × 15.
export const ANSWERS: Record<string, AnswerRule> = {
  press: "1496",
};

export const HINTS = [
  "It only *looks* random. Write down all four LEDs after every press. Does the box ever come back to 0001?",
  "The box repeats itself every 15 presses (it never shows 0000). If all-ON appears at press p, it appears again at p+15, p+30, …",
  "All four LEDs are ON for the first time after exactly 11 presses.",
] as const;
