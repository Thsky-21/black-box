import "server-only";
import type { AnswerRule } from "../judge";

// CP4 Black Box 2 (the finale): Final Transmission (games/bb-final-transmission).
// Format "<TYPE>|<GAIN>|<FILTER>|<CUTOFF Hz>"; CUTOFF "0" when FILTER is NONE.
// ALPHA: +3, LPF 1 kHz. BETA: −5, HPF 2 kHz. GAMMA: −1, no filter.
export const ANSWERS: Record<string, AnswerRule> = {
  alpha: "NONINV|3|LPF|1000",
  beta: "INV|5|HPF|2000",
  gamma: "INV|1|NONE|0",
};

export const HINTS = [
  "Use the RAMP wave: if the output's slope is flipped, the module is inverting. Gain = output Vpp ÷ input Vpp. Don't trust it when the scope says CLIPPED.",
  "Sweep the frequency. Output dies at high frequency → low-pass. Dies at low frequency → high-pass. Never changes → no filter. The cutoff is where gain falls to 0.707 × its maximum.",
  "ALPHA is non-inverting with gain 3. BETA is a high-pass. GAMMA is NOT a wire.",
] as const;
