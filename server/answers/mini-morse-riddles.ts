import "server-only";
import type { AnswerRule } from "../judge";

// The Riddle Wire (mini). Each riddle accepts the device name plus common synonyms/plurals.
export const ANSWERS: Record<string, AnswerRule> = {
  "riddle-1": ["ANTENNA", "ANTENNAS", "ANTENNAE", "AERIAL", "RADIO ANTENNA"],
  "riddle-2": ["MICROPHONE", "MICROPHONES", "MIC", "MIKE"],
  "riddle-3": ["MAGNET", "MAGNETS", "BAR MAGNET", "ELECTROMAGNET", "FRIDGE MAGNET"],
  "riddle-4": ["SENSOR", "SENSORS", "MOTION SENSOR", "PIR SENSOR"],
  "riddle-5": ["SPEAKER", "SPEAKERS", "LOUDSPEAKER", "LOUD SPEAKER", "SPKR"],
  "riddle-6": ["RELAY", "RELAYS"],
};
