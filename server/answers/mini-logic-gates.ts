import "server-only";
import type { AnswerRule } from "../judge";

// Logic Trace (mini). Circuit: G1 = NAND(A,A) = A', G2 = A+B, G3 = G1·G2 = A'B,
// G4 = NOR(B,C) = B'C', Y = G3 + G4 = A'B + B'C'. G6 (XOR) only feeds test point TP1.
// table: Y for ABC = 000…111. expr: client sends "<truth table of typed expression>:<letter count>";
// accepted if it matches the circuit with at most 4 letters (A'B + B'C' or (A'+B')(B+C')).
export const ANSWERS: Record<string, AnswerRule> = {
  table: "10111000",
  expr: ["10111000:4", "10111000:3", "10111000:2", "10111000:1"],
};
