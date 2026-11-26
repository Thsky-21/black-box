import "server-only";
import type { AnswerRule } from "../judge";

export const ANSWERS: Record<string, AnswerRule> = {
  waveform_calibration: "amp:70,freq:3.5,phase:120",
};
