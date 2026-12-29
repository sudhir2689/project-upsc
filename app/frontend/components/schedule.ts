import { classesOn } from "../services/schedule";
import { today, store } from "../store";
import { pretty } from "../../shared/utils/dates";
import { esc, panel, btn } from "../utils/ui";
export function timePanel(day?) {
  if (!store.timeEnabled) return "";
  const rows = day
    ? classesOn(day)
    : store.classes.filter((c) => c.endDate >= today()).slice(0, 8);
  const label = (d, t) => (d === day ? t : pretty(d) + " " + t);
  const content = rows
    .map(
      (c) =>
        '<div class="listitem"><div class="grow"><strong>' +
        esc(c.topic) +
        "</strong><div>" +
        label(c.startDate, c.start) +
        " – " +
        label(c.endDate, c.end) +
        '</div><div class="muted small">Class starts at ' +
        c.scheduled +
        " IST</div></div></div>",
    )
    .join("");
  return panel(
    day ? "TIME coaching · IST" : "Upcoming TIME classes · IST",
    (store.timeError
      ? '<p role="alert">Refresh failed. Check the TIME connection. Times shown may be outdated.</p>'
      : "") +
      (content ||
        (store.timeLoading
          ? "Loading schedule…"
          : store.timeError
            ? ""
            : day
              ? "No imported class for this date."
              : store.classes.length
                ? "All imported classes have ended."
                : "No classes in the TIME feed. Refresh reloads the saved timetable. Check the syncTime trigger in Apps Script if a schedule email is missing.")),
    btn("Refresh", "time-refresh"),
  );
}
