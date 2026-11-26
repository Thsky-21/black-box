// Qualifier quiz (/quiz) constants. Safe for client and server (nothing secret here).
// The questions and their answers live only in server/quiz/questions.ts.

export const QUIZ = {
  title: "The Qualifier",
  /** Minutes each team gets from pressing Start. */
  durationMin: 20,
  /** Points per correct answer (no negative marking). */
  pointsPerCorrect: 1,
  /** Answers arriving this long after the deadline are still accepted (network latency). */
  graceMs: 5000,
  /** Leaving fullscreen or switching tab/window: warnings 1..(n-1), the n-th eliminates. */
  maxViolations: 4,
} as const;

export const QUIZ_MS = QUIZ.durationMin * 60 * 1000;
