"use client";
import { useCallback, useSyncExternalStore } from "react";

let cachedNow = 0;
const getNow = () => cachedNow || (cachedNow = Date.now());

/** Re-renders every `intervalMs` and returns the current time (0 during server prerender). */
export function useNow(intervalMs = 250) {
  const subscribe = useCallback(
    (cb: () => void) => {
      const id = setInterval(() => {
        cachedNow = Date.now();
        cb();
      }, intervalMs);
      return () => clearInterval(id);
    },
    [intervalMs],
  );
  return useSyncExternalStore(subscribe, getNow, () => 0);
}

const subscribeFs = (cb: () => void) => {
  document.addEventListener("fullscreenchange", cb);
  return () => document.removeEventListener("fullscreenchange", cb);
};

/** True while the page is fullscreen (always true on the server). */
export function useIsFullscreen() {
  return useSyncExternalStore(subscribeFs, () => !!document.fullscreenElement, () => true);
}

const noop = () => () => {};

/** Whether this browser can enforce fullscreen at all (false on the server and on iPhones). */
export function useFullscreenSupported() {
  return useSyncExternalStore(
    noop,
    () => !!document.fullscreenEnabled && typeof document.documentElement.requestFullscreen === "function",
    () => false,
  );
}

export async function enterFullscreen() {
  try {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: "hide" });
  } catch {
    /* denied or unsupported: the gate overlay stays up and the player can retry */
  }
}
