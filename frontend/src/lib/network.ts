import NetInfo, { type NetInfoState } from "@react-native-community/netinfo";
import { onlineManager } from "@tanstack/react-query";
import { useEffect, useState } from "react";

/** Online unless NetInfo positively reports the internet as unreachable. */
function isOnline(state: NetInfoState): boolean {
  return Boolean(state.isConnected && state.isInternetReachable !== false);
}

/** Feed NetInfo connectivity into React Query's onlineManager. */
export function setupNetworkManager(): void {
  onlineManager.setEventListener((setOnline) =>
    NetInfo.addEventListener((state) => setOnline(isOnline(state))),
  );
}

export function useIsOnline(): boolean {
  const [online, setOnline] = useState(true);

  useEffect(() => NetInfo.addEventListener((state) => setOnline(isOnline(state))), []);

  return online;
}
