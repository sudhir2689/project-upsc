import { onRefresh } from "./navigation";
import { render } from "./router";
import { load } from "./services/workspace";
import "./events";

export function startApp() {
  onRefresh(render);
  window.addEventListener("hashchange", render);
  return load();
}
