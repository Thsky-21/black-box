import "server-only";
import type { AnswerRule } from "../judge";

// CP2 Black Box: Ohm Sweet Ohm. Arm A 2 kΩ, arm B 5 kΩ, arm C 1 kΩ + diode centre → C.
// Format: "<A kΩ>,<A diode>;<B kΩ>,<B diode>;<C kΩ>,<C diode>", diode ∈ none | in | out.
export const ANSWERS: Record<string, AnswerRule> = {
  network: "2,none;5,none;1,out",
};

export const HINTS = [
  "Probe every pair of terminals in BOTH directions; swap the probes. If a reading changes when you swap, something inside cares about direction.",
  "Every reading goes through exactly two arms: A→B = arm A + arm B. You have three working readings and three unknowns. Add all three, halve it, and you get A+B+C.",
  "Arm C is 1 kΩ, and the diode is on arm C.",
] as const;
