/**
 * construction/host.ts — SmartProp as the host of the Construction screens (browser side).
 *
 * The engine's screens never read SmartProp's session or router directly; they go through this small object:
 * where the API lives, how to get/renew the access token, and how live updates arrive (SmartProp's WebSocket).
 */
import { setClientHost } from "@constructwise/engine/client";
import { refreshAccessToken } from "@/lib/queryClient";
import { subscribeWsEvent } from "@/hooks/useWebSocket";

let done = false;

export function installConstructionHost(): void {
  if (done) return;
  done = true;
  setClientHost({
    name: "smartprop",
    apiBase: "/api/construction",
    getAccessToken: () => localStorage.getItem("access_token") || sessionStorage.getItem("access_token"),
    refreshSession: async () => !!(await refreshAccessToken()),
    live: {
      // Only a signal arrives ({ channel }); the screen re-reads through the permission-checked endpoints.
      subscribe: (channel, onChange) => subscribeWsEvent("construction:changed", (p) => { if (p?.channel === channel) onChange(); }, onChange),
    },
  });
}
