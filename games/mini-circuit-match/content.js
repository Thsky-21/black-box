// Card texts only. Which ids pair up lives in answers.js (server-only), never here.
// Card order and ids are deliberately scrambled; the client shuffles the layout anyway.
export const CONTENT = {
  subtitle: 'Every circuit behaviour is hiding inside a gadget you use daily. Pair each purple behaviour with the one real-world system that runs on it.',
  previewMs: 4000,
  cooldownMs: 15000,
  maxWrongStreak: 3,
  cards: [
    { id: 'k7',  side: 'circuit', text: 'A countdown runs. At zero the LED goes OFF and a buzzer beeps 3 times.' },
    { id: 'k12', side: 'system',  icon: '🚨', text: 'Smoke alarm on a hostel ceiling' },
    { id: 'k3',  side: 'circuit', text: 'ON below 40, OFF above 60. In between, it keeps doing whatever it was already doing.' },
    { id: 'k15', side: 'system',  icon: '🚗', text: "A car's cabin light after you shut the door" },
    { id: 'k9',  side: 'system',  icon: '🚦', text: 'Traffic signal at a busy junction' },
    { id: 'k1',  side: 'circuit', text: 'Hold the button: one pulse, a short pause, then rapid pulses until you let go.' },
    { id: 'k18', side: 'system',  icon: '🍱', text: 'Microwave oven reheating your lunch' },
    { id: 'k5',  side: 'circuit', text: 'Many identical LEDs light one after another at equal speed, so the light seems to run.' },
    { id: 'k14', side: 'circuit', text: 'LED is ON while the input is HIGH. When the input drops, it dims slowly to dark.' },
    { id: 'k10', side: 'system',  icon: '⌨️', text: 'Holding down a letter key on a keyboard' },
    { id: 'k2',  side: 'system',  icon: '🚗', text: "A car's reversing (parking) sensor" },
    { id: 'k16', side: 'circuit', text: 'LED blinks once every 40 s. If the sensor passes a limit, a tone sounds non-stop.' },
    { id: 'k8',  side: 'system',  icon: '🏢', text: 'Office corridor light that goes off a minute after the last person passes' },
    { id: 'k11', side: 'circuit', text: 'Three LEDs light one at a time in a fixed order, each for a different length of time.' },
    { id: 'k4',  side: 'system',  icon: '🪔', text: 'Diwali serial lights on a balcony' },
    { id: 'k17', side: 'circuit', text: 'Beeps come faster as the measured distance shrinks, then merge into one solid tone.' },
    { id: 'k6',  side: 'circuit', text: 'Each pulse restarts a 60 s timer. LED goes OFF only after 60 s with no pulse.' },
    { id: 'k13', side: 'system',  icon: '🚿', text: 'Geyser (water heater) thermostat' },
  ],
};
