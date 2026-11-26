import "server-only";
import type { AnswerRule } from "../judge";

export const ANSWERS: Record<string, AnswerRule> = {
  anomaly_status: "anomaly_cleared",
};
