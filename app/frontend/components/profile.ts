import { $ } from "../utils/ui";
export function toggleProfile(open) {
  $("#profile-actions").hidden = !open;
  $("#account").setAttribute("aria-expanded", String(open));
}
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !$("#profile-actions").hidden) {
    toggleProfile(false);
    $("#account").focus();
  }
});
document.addEventListener("focusin", (e) => {
  if (!(e.target as HTMLElement).closest(".profile")) toggleProfile(false);
});
