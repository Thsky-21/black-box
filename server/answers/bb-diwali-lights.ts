import "server-only";
import type { AnswerRule } from "../judge";

// CP4 Black Box: The Diwali Lights Box. Value = "<sockets 1,5 sorted>|<socket 2>|<sockets 3,4 sorted>".
// Wiring: 1 RED, 2 GREEN, 3 BLUE, 4 YELLOW, 5 WHITE.
export const ANSWERS: Record<string, AnswerRule> = {
  wiring: "RED,WHITE|GREEN|BLUE,YELLOW",
};

export const HINTS = [
  "Unscrew one bulb at a time and note which OTHER bulbs go dark. Five clicks tell you almost everything.",
  "If removing a bulb kills EVERYTHING, it's on the main wire (sockets 1 and 5). If two bulbs always go dark together, they're in the same branch, one after the other (sockets 3 and 4).",
  "RED and WHITE are the main-wire bulbs.",
] as const;
