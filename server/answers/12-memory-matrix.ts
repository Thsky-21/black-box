import "server-only";
import type { AnswerRule } from "../judge";

export const ANSWERS: Record<string, AnswerRule> = {
  matrix_status: "matrix_decrypted",
};
