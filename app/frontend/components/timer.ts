import { btn, esc, titleRequired, panel } from "../utils/ui";
import { pretty, hms } from "../../shared/utils/dates";
import { store, today } from "../store";
import { mutate } from "../services/workspace";
import {
  scopedTimer,
  dailyTotals,
  timerSeconds,
} from "../../shared/utils/sessions";
import { tracked } from "./logs";
export function recentSessions(category) {
  const items = store.state.sessions
    .filter((x) => x.category === category)
    .reverse()
    .slice(0, 3);
  if (!items.length) return "";
  return (
    '<div class="spacer"></div><div class="row"><strong>Recently added</strong>' +
    btn("View all", "category-logs", category) +
    "</div>" +
    items
      .map(
        (x) =>
          '<div class="row recent-session"><div>' +
          esc(x.label) +
          '<div class="muted small">' +
          pretty(x.date) +
          " · " +
          hms(x.seconds) +
          "</div></div>" +
          btn("Delete", "session-delete", x.id) +
          "</div>",
      )
      .join("")
  );
}
export function startTimer(category, label) {
  mutate((s) => {
    if (s.timer) throw new Error("Finish the active session first.");
    s.timer = {
      category,
      label: titleRequired(label),
      parts: [],
      runningSince: Date.now(),
    };
  });
}
export function timerPanel(category = "") {
  const t = scopedTimer(store.state.timer, category),
    blocked = Boolean(store.state.timer && !t);
  const title = category ? category + " timer" : "Overall study timer";
  const totals = dailyTotals(store.state)[today()] || {
    total: 0,
    UPSC: 0,
    CAT: 0,
    Other: 0,
  };
  const total = category ? totals[category] : totals.total;
  const description = blocked
    ? "A different study session is active. Finish it in Overview first."
    : t
      ? esc(t.category + " · " + t.label)
      : category
        ? "Start a " + category + " study session."
        : "Start a session for any discipline.";
  const controls = blocked
    ? btn("Open Overview", "go-dashboard", "", "primary")
    : t
      ? (t.runningSince
          ? btn("Pause", "pause", category)
          : btn("Resume", "resume", category, "primary")) +
        btn("Finish & log", "finish", category, "primary") +
        btn("Discard", "discard", category)
      : btn("Start session", "timer-open", category, "primary");
  return panel(
    title,
    '<p class="muted small">' +
      description +
      '</p><div class="timerface" data-timer="' +
      esc(category) +
      '" aria-label="Current session duration">' +
      hms(timerSeconds(t)) +
      '</div><div class="timeractions">' +
      controls +
      '</div><div class="spacer"></div><div class="row"><div><div class="muted small">Logged today</div><strong class="timer-total">' +
      hms(total) +
      "</strong></div><div>" +
      btn("Add time manually", "manual-category", category) +
      "</div></div>" +
      (!category
        ? '<p class="muted small" style="margin-top:10px">' +
          tracked()
            .map((c) => esc(c) + " " + hms(totals[c]))
            .join(" · ") +
          "</p>"
        : recentSessions(category)),
  );
}
export function updateTimer() {
  document
    .querySelectorAll<HTMLElement>("[data-timer]")
    .forEach(
      (e) =>
        (e.textContent = hms(
          timerSeconds(scopedTimer(store.state.timer, e.dataset.timer)),
        )),
    );
}
