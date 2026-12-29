import { store } from "../store";
export const $ = <T extends HTMLElement = HTMLElement>(q: string) =>
    document.querySelector<T>(q),
  esc = (v) =>
    String(v ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
export function toast(t) {
  $("#toast").textContent = t;
  $("#toast").classList.add("show");
  clearTimeout(store.toastTimeout);
  store.toastTimeout = setTimeout(
    () => $("#toast").classList.remove("show"),
    4800,
  );
}
export function pct(n) {
  return n.toFixed(1) + "%";
}
export const bar = (n) =>
  '<div class="progressbar"><span style="width:' +
  Math.min(100, Math.max(0, n)) +
  '%"></span></div>';
export const metric = (label, value, sub) =>
  '<div class="panel metric"><div class="muted small">' +
  esc(label) +
  '</div><div class="value">' +
  esc(value) +
  '</div><div class="muted small">' +
  esc(sub) +
  "</div></div>";
export const btn = (label, action, id = "", cls = "outline") =>
  '<button class="' +
  cls +
  '" data-action="' +
  action +
  '" data-id="' +
  esc(id) +
  '">' +
  esc(label) +
  "</button>";
export function head(title, sub, actions = "") {
  return (
    '<div class="pagehead"><div><h1>' +
    esc(title) +
    '</h1><p class="sub">' +
    esc(sub) +
    '</p></div><div class="actions">' +
    actions +
    "</div></div>"
  );
}
export function panel(title, body, actions = "") {
  return (
    '<section class="panel"><div class="row sectiontitle"><h2>' +
    esc(title) +
    '</h2><div class="actions">' +
    actions +
    "</div></div>" +
    body +
    "</section>"
  );
}
export function empty(t) {
  return '<div class="empty">' + esc(t) + "</div>";
}
export function field(
  label,
  name,
  value: string | number = "",
  type = "text",
  extra = "",
) {
  return (
    '<div class="field"><label for="f-' +
    name +
    '">' +
    esc(label) +
    '</label><input id="f-' +
    name +
    '" name="' +
    name +
    '" type="' +
    type +
    '" value="' +
    esc(value) +
    '" ' +
    extra +
    "></div>"
  );
}
export function select(label, name, options, value) {
  return (
    '<div class="field"><label for="f-' +
    name +
    '">' +
    esc(label) +
    '</label><select id="f-' +
    name +
    '" name="' +
    name +
    '">' +
    options
      .map(
        (x) =>
          "<option " +
          (x === value ? "selected" : "") +
          ">" +
          esc(x) +
          "</option>",
      )
      .join("") +
    "</select></div>"
  );
}
export const titleRequired = (x) => {
  const t = x.trim();
  if (!t) throw new Error("Please enter a name.");
  return t;
};
export function download(filename, contents, type) {
  const url = URL.createObjectURL(new Blob([contents], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
