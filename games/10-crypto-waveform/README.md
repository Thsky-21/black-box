# 10 — Cryptographic Waveform

## What it is
An HTML5 `<canvas>` oscilloscope matching puzzle. A static dashed amber **Target Wave** and a live glowing `--teal` **Telemetry Wave** (`y = sin(x * 2π * freq + phase) * amp`) are rendered over a dark graph-paper oscilloscope screen. Adjusting the three custom-styled range sliders (**Amplitude**, **Frequency**, **Phase**) morphs the wave in real time. Releasing a slider on exact alignment validates `'amp:70,freq:3.5,phase:120'`. Slider steps: amplitude 5 px (10–100), frequency 0.25 Hz (1–6), phase 5° (0–355).

## Answer keys (`ctx.checkAnswer`)
* `'waveform_calibration'`: Validates `'amp:70,freq:3.5,phase:120'`.

## What `ctx.progress` stores
```json
{
  "amp": 70,
  "freq": 3.5,
  "phase": 120,
  "solved": false
}
```

## Penalties / timers
* No cooldown penalties.
* `requestAnimationFrame` scan loop and completion `setTimeout` are cancelled cleanly in `unmount()`.

## Hidden hints
None.

## Requests for Akash
None.
