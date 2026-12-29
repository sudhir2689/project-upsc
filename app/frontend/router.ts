import { cat } from "./pages/cat";
import { upsc } from "./pages/upsc";
import { calendar } from "./pages/calendar";
import { routine } from "./pages/routine";
import { analytics } from "./pages/analytics";
import { settings } from "./pages/settings";
import { $, btn, field } from "./utils/ui";
import { storage } from "./services/workspace";
import { streaks } from "../shared/utils/sessions";
import { logs } from "./pages/logs";
import { dashboard } from "./pages/dashboard";
import { updateTimer } from "./components/timer";
import { mountActivity } from "./components/charts";
import { store } from "./store";
export const pages = [
  "Overview",
  "UPSC",
  "CAT",
  "Calendar",
  "Routine",
  "Analytics",
  "Study Logs",
  "Settings",
];
import { path } from "./navigation";
export const pageKey = (p) =>
  p === "Overview" ? "dashboard" : p.toLowerCase().replaceAll(" ", "-");
export function render() {
  const workspace = store.mode === "local" || store.mode === "cloud";
  $("#account").hidden = !workspace && store.mode !== "unavailable";
  $("#profile-actions").innerHTML =
    (workspace ? '<button data-page="settings">Settings</button>' : "") +
    (store.mode === "cloud" || store.mode === "unavailable"
      ? btn("Log out", "logout")
      : "");
  document.title =
    "Project 2028 · " +
    (pages.find((p) => pageKey(p) === path()) || "Overview");
  $("#nav").innerHTML = pages
    .filter((p) => p !== "Overview" && p !== "Settings")
    .map(
      (p) =>
        '<button data-page="' +
        pageKey(p) +
        '" class="' +
        (pageKey(p) === path() ? "active" : "") +
        '">' +
        p +
        "</button>",
    )
    .join("");
  storage();
  if (!["local", "cloud"].includes(store.mode)) {
    $("#app").innerHTML =
      '<section class="panel" style="max-width:480px;margin:50px auto"><p class="eyebrow">Project 2028</p><h1>' +
      (store.mode === "login"
        ? "Your private workspace"
        : store.mode === "loading"
          ? "Loading workspace"
          : "Cloud unavailable") +
      '</h1><p class="muted">' +
      (store.mode === "login"
        ? "Enter your private access password to retrieve your study data."
        : store.mode === "loading"
          ? "Connecting to storage."
          : "We couldn’t load your workspace. Retry the connection or open your profile to log out.") +
      '</p><div class="spacer"></div>' +
      (store.mode === "login"
        ? '<form id="loginform">' +
          field(
            "Access password",
            "password",
            "",
            "password",
            'required autocomplete="current-password"',
          ) +
          '<button class="primary" type="submit">Sign in</button></form>'
        : btn("Retry", "reload")) +
      "</section>";
    return;
  }
  const s = streaks(store.state);
  $("#streak").textContent = "◇ " + s.current + " day streak";
  const fns = {
    dashboard,
    upsc,
    cat,
    calendar,
    routine,
    analytics,
    "study-logs": logs,
    settings,
  };
  $("#app").innerHTML = (fns[path()] || dashboard)();
  updateTimer();
  mountActivity();
}
