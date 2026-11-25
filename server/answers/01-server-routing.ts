import "server-only";
import type { AnswerRule } from "../judge";

// CP mini: Server Routing (games/01-server-routing). The serialized 5×5 rotation
// state ('I' tiles mod 2, 'L'/'T' mod 4, locked M/C tiles at their fixed rotation).
// Verified by exhaustive search: this is the ONLY board state in which all three
// clients receive power (every one of the 25 tiles is on the route).
export const ANSWERS: Record<string, AnswerRule> = {
  grid_state: "01212-03013-11302-02220-13030",
};
