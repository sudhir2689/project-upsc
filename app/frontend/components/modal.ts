import { $ } from "../utils/ui";
import { store } from "../store";
export function modal(title, html, callback, submit = "Save") {
  store.modalCallback = callback;
  $("#modaltitle").textContent = title;
  $("#modalbody").innerHTML =
    html + '<div id="modal-error" role="alert"></div>';
  $("#modalsubmit").textContent = submit;
  $<HTMLDialogElement>("#modal").showModal();
}
$("#modalform").addEventListener("submit", (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target as HTMLFormElement));
  try {
    if (store.modalCallback?.(data) !== false)
      $<HTMLDialogElement>("#modal").close();
  } catch (err) {
    $("#modal-error").textContent = err.message;
  }
});
