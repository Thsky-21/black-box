// Moved to server/answers/mini-circuit-match.ts at integration. Never import from index.js/content.js.
// Each pair = [circuit card id, system card id]. The game is complete when all 9 are found.
export const ANSWERS = {
  pair: {
    type: 'pairs',
    pairs: [
      ['k7', 'k18'],  // countdown → beep → off        = microwave
      ['k14', 'k15'], // stays on, then fades out       = car cabin light
      ['k6', 'k8'],   // retriggerable timer            = corridor motion light
      ['k1', 'k10'],  // pulse, pause, auto-repeat      = keyboard key repeat
      ['k16', 'k12'], // idle blink + threshold alarm   = smoke alarm
      ['k3', 'k13'],  // hysteresis band                = geyser thermostat
      ['k17', 'k2'],  // rate rises as distance falls   = parking sensor
      ['k11', 'k9'],  // 3 LEDs, fixed order, uneven    = traffic signal
      ['k5', 'k4'],   // many LEDs, equal-speed chase   = Diwali chaser lights
    ],
  },
};
