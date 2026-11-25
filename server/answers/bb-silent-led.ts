import "server-only";
import type { AnswerRule } from "../judge";

// CP4 Black Box 1: The Silent LED (games/bb-silent-led). Wheatstone bridge,
// R1 = 1 kΩ, R2 = 3.3 kΩ, balance at R3 = 1270 Ω → Rx = 3300 × 1270 / 1000.
// The game sends whole ohms as a string.
export const ANSWERS: Record<string, AnswerRule> = {
  rx: "4191",
};

export const HINTS = [
  "A dark LED is not the same as balanced: an LED needs about 1.8 V before it glows. Put the meter on DC V across the middle and aim for exactly 0.000 V.",
  "At balance R1/R3 = R2/Rx, so Rx = R2 × R3 ÷ R1. Read R1 and R2 from their colour bands, or pull them out and measure them in Ω.",
  "The bridge balances at R3 = 1270 Ω.",
] as const;
