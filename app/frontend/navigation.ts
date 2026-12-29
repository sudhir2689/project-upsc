export const path = () =>
  decodeURIComponent(location.hash.slice(1) || "dashboard").toLowerCase();
let refresh: () => void;
export function onRefresh(callback: () => void) {
  refresh = callback;
}
export function render() {
  refresh();
}
