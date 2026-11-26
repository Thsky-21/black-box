import "server-only";
import type { AnswerRule } from "../judge";

export const ANSWERS: Record<string, AnswerRule> = {
  gravity_calibration: "rx_captured",
};
