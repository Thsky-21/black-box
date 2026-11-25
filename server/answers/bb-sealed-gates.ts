import "server-only";
import type { AnswerRule } from "../judge";

// CP1 Black Box: The Sealed Gates. Value = palette ids in box order ALPHA,BRAVO,CHARLIE,DELTA.
export const ANSWERS: Record<string, AnswerRule> = {
  gates: "NOR,XOR,NOTB,NAND",
};

export const HINTS = [
  "Each box has only 4 switch settings: 00, 01, 10, 11. Try ALL four on every box and write down when the LED is ON. Don't stop early, because two of the boxes behave the same until the very last setting.",
  "Cheat sheet, LED for AB = 00/01/10/11: AND 0001 · OR 0111 · NAND 1110 · NOR 1000 · XOR 0110 · XNOR 1001 · NOT A 1100 · NOT B 1010. Match your notes to this table.",
  "BRAVO is XOR. CHARLIE doesn't care about switch A at all.",
] as const;
