import { useSyncExternalStore } from 'react';

export type Store<T> = { get: () => T; set: (patch: Partial<T>) => void; use: () => T; subscribe: (fn: () => void) => () => void };

export function createStore<T extends object>(initial: T): Store<T> {
  let state = initial;
  const listeners = new Set<() => void>();
  const get = () => state;
  const subscribe = (fn: () => void) => {
    listeners.add(fn);
    return () => { listeners.delete(fn); };
  };
  return {
    get,
    subscribe,
    set: (patch) => {
      state = { ...state, ...patch };
      for (const fn of listeners) fn();
    },
    use: () => useSyncExternalStore(subscribe, get),
  };
}
