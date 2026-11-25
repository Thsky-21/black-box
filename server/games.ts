import "server-only";
import type { AnswerRule } from "./judge";
import { HINT_COSTS } from "@/lib/config";
import * as demoMini from "./answers/demo-mini";
import * as demoBlackbox from "./answers/demo-blackbox";
import * as bbSealedGates from "./answers/bb-sealed-gates";
import * as bbOhmSweetOhm from "./answers/bb-ohm-sweet-ohm";
import * as bbHeartbeat from "./answers/bb-heartbeat";
import * as bbSilentLed from "./answers/bb-silent-led";
import * as bbDiwaliLights from "./answers/bb-diwali-lights";
import * as bbFinalTransmission from "./answers/bb-final-transmission";
import * as serverRouting from "./answers/01-server-routing";
import * as dataEscape from "./answers/02-data-escape";
import * as laserBounce from "./answers/03-laser-bounce";
import * as microPicross from "./answers/04-micro-picross";
import * as miniCircuitMatch from "./answers/mini-circuit-match";
import * as miniLedEcho from "./answers/mini-led-echo";
import * as miniMorseRiddles from "./answers/mini-morse-riddles";
import * as miniLogicGates from "./answers/mini-logic-gates";
import * as miniAnagram from "./answers/mini-anagram";
import * as miniDeadTerminal from "./answers/mini-dead-terminal";

// Server-only answers and hints for every game id used in lib/registry.ts.
// Integrating a game: move games/<id>/answers.js (and hints.js) to
// server/answers/<id>.js, add `import 'server-only'` at the top, and register it here.

type ServerGame = { answers: Record<string, AnswerRule>; hints?: readonly string[] };

const GAMES: Record<string, ServerGame> = {
  "demo-mini": { answers: demoMini.ANSWERS },
  "demo-blackbox": { answers: demoBlackbox.ANSWERS, hints: demoBlackbox.HINTS },
  "bb-sealed-gates": { answers: bbSealedGates.ANSWERS, hints: bbSealedGates.HINTS },
  "bb-ohm-sweet-ohm": { answers: bbOhmSweetOhm.ANSWERS, hints: bbOhmSweetOhm.HINTS },
  "bb-heartbeat": { answers: bbHeartbeat.ANSWERS, hints: bbHeartbeat.HINTS },
  "bb-silent-led": { answers: bbSilentLed.ANSWERS, hints: bbSilentLed.HINTS },
  "bb-diwali-lights": { answers: bbDiwaliLights.ANSWERS, hints: bbDiwaliLights.HINTS },
  "bb-final-transmission": { answers: bbFinalTransmission.ANSWERS, hints: bbFinalTransmission.HINTS },
  "01-server-routing": { answers: serverRouting.ANSWERS },
  "02-data-escape": { answers: dataEscape.ANSWERS },
  "03-laser-bounce": { answers: laserBounce.ANSWERS },
  "04-micro-picross": { answers: microPicross.ANSWERS },
  "mini-circuit-match": { answers: miniCircuitMatch.ANSWERS },
  "mini-led-echo": { answers: miniLedEcho.ANSWERS },
  "mini-morse-riddles": { answers: miniMorseRiddles.ANSWERS },
  "mini-logic-gates": { answers: miniLogicGates.ANSWERS },
  "mini-anagram": { answers: miniAnagram.ANSWERS },
  "mini-dead-terminal": { answers: miniDeadTerminal.ANSWERS },
};

export function serverGame(id: string): ServerGame {
  const g = GAMES[id];
  if (!g) throw new Error(`No server answers registered for game "${id}"`);
  if (g.hints && g.hints.length !== HINT_COSTS.length) throw new Error(`Game "${id}" must have ${HINT_COSTS.length} hints`);
  return g;
}

/** Every answer key of a game; the game is complete when all are solved. */
export function answerKeys(id: string): string[] {
  return Object.keys(serverGame(id).answers);
}
