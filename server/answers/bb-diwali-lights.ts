import "server-only";
import type { AnswerRule } from "../judge";

// CP3 Black Box: The Diwali Lights Box (medium, 2026-11-26). Value = "<socket 1>|<socket 2>|<socket 3>|<sockets 4,5 sorted>".
// Wiring: 1 YELLOW (main wire), 2 BLUE (top branch), 3 RED (bottom branch), 4/5 GREEN + WHITE (parallel after RED).
export const ANSWERS: Record<string, AnswerRule> = {
  wiring: "YELLOW|BLUE|RED|GREEN,WHITE",
};

export const HINTS = [
  "Unscrew one bulb at a time and note which OTHER bulbs go dark, and which get brighter or dimmer.",
  "A bulb that kills EVERYTHING sits on the main wire (socket 1). A bulb that kills exactly two others is socket 3: the two it kills are in sockets 4 and 5.",
  "YELLOW is socket 1 and RED is socket 3.",
] as const;
