import { addNetworkStateListener, getNetworkStateAsync, type NetworkState } from 'expo-network';
import { createStore } from './store';

const store = createStore({ online: true });
const update = (s: NetworkState) => {
  const online = s.isConnected !== false && s.isInternetReachable !== false;
  if (online !== store.get().online) store.set({ online });
};
void getNetworkStateAsync().then(update, () => {});
addNetworkStateListener(update);

export const useOnline = () => store.use().online;
export const isOnline = () => store.get().online;
/** Bağlantı geri gelince çağrılır. */
export const onReconnect = (fn: () => void) => {
  let was = store.get().online;
  return store.subscribe(() => {
    const now = store.get().online;
    if (now && !was) fn();
    was = now;
  });
};
