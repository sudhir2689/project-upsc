import { onRefresh } from "./navigation";
import { render } from "./router";
import { load } from "./services/workspace";
import "./events";

export function startApp() {
  if ("serviceWorker" in navigator)
    void navigator.serviceWorker.register("/sw.js").catch(console.warn);
  onRefresh(render);
  window.addEventListener("hashchange", render);
  return load();
}
