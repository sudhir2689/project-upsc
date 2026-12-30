import { today, store } from "../store";
import { pretty } from "../../shared/utils/dates";
import { esc, panel, btn } from "../utils/ui";
export function timePanel() {
  if (!store.timeEnabled) return "";
  const rows = store.classes.filter((c) => c.endDate >= today()).slice(0, 8);
  const content = rows.map((c) => classRow(c)).join("");
  return panel(
    "Upcoming TIME classes · IST",
    (store.timeError
      ? '<p role="alert">Refresh failed. Check the TIME connection. Times shown may be outdated.</p>'
      : "") +
      (content ||
        (store.timeLoading
          ? "Loading schedule…"
          : store.timeError
            ? ""
            : store.classes.length
              ? "All imported classes have ended."
              : "No classes in the TIME feed. Refresh reloads the saved timetable. Check the syncTime trigger in Apps Script if a schedule email is missing.")),
    btn("Refresh", "time-refresh"),
  );
}

export function classRow(c, day?, routine = false) {
  const label = (d, t) => (d === day ? t : pretty(d) + " " + t);
  return (
    '<div class="listitem"><div class="grow"><strong>' +
    (routine ? "TIME coaching · " : "") +
    esc(c.topic) +
    "</strong><div>" +
    label(c.startDate, c.start) +
    " – " +
    label(c.endDate, c.end) +
    '</div><div class="muted small">Class starts at ' +
    c.scheduled +
    " IST" +
    (routine ? " · Read-only · Excluded from accuracy" : "") +
    "</div></div></div>"
  );
}
