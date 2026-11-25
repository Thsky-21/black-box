// Moved to server/answers/bb-final-transmission.ts at integration. Never import from index.js or content.js.
// Format: "<TYPE>|<GAIN>|<FILTER>|<CUTOFF Hz>", TYPE ∈ INV | NONINV, FILTER ∈ NONE | LPF | HPF, CUTOFF "0" when FILTER is NONE.
export const ANSWERS = {
  alpha: 'NONINV|3|LPF|1000',
  beta: 'INV|5|HPF|2000',
  gamma: 'INV|1|NONE|0',
};
