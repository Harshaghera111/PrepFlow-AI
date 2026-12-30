// Shared 30-second clock tick for relative-time badges.
// Uses useSyncExternalStore so components stay pure during render.
import { useSyncExternalStore } from "react";

const listeners = new Set();
let intervalId = null;
const TICK_MS = 30000;

function subscribe(callback) {
  listeners.add(callback);
  if (!intervalId) {
    intervalId = setInterval(() => {
      listeners.forEach((cb) => cb());
    }, TICK_MS);
  }
  return () => {
    listeners.delete(callback);
    if (listeners.size === 0 && intervalId) {
      clearInterval(intervalId);
      intervalId = null;
    }
  };
}

function getSnapshot() {
  return Math.floor(Date.now() / TICK_MS);
}

export function useNow() {
  const tick = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  return tick * TICK_MS;
}
