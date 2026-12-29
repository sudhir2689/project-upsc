import { head, btn, metric, panel, esc, empty } from "../utils/ui";
import { hms, pretty } from "../../shared/utils/dates";
import { sumSessions } from "../../shared/utils/sessions";
import { tracked } from "../components/logs";
import { store } from "../store";
export function logs() {
  const items = store.state.sessions
    .filter((s) => store.logFilter === "All" || s.category === store.logFilter)
    .sort((a, b) => b.date.localeCompare(a.date));
  return (
    head(
      "Study logs",
      "Actual study sessions, recorded to the second.",
      btn("+ Manual log", "manual", "", "primary") +
        btn("+ Discipline", "discipline") +
        btn("Export CSV", "csv"),
    ) +
    '<div class="grid metrics">' +
    metric("All study", hms(sumSessions(store.state)), "Lifetime") +
    tracked()
      .map((c) => metric(c, hms(sumSessions(store.state, c)), "Lifetime"))
      .join("") +
    '</div><div class="group-tabs">' +
    ["All", ...tracked()]
      .map((x) =>
        btn(x, "log-filter", x, store.logFilter === x ? "active" : ""),
      )
      .join("") +
    "</div>" +
    panel(
      "Recorded sessions",
      items.length
        ? '<div class="tablewrap"><table><thead><tr><th>Date</th><th>Category</th><th>Activity</th><th>Duration</th><th>Actions</th></tr></thead><tbody>' +
            items
              .map(
                (x) =>
                  "<tr><td>" +
                  pretty(x.date) +
                  "</td><td>" +
                  esc(x.category) +
                  "</td><td>" +
                  esc(x.label) +
                  "</td><td>" +
                  hms(x.seconds) +
                  "</td><td>" +
                  btn("Edit", "session-edit", x.id) +
                  btn("Delete", "session-delete", x.id) +
                  "</td></tr>",
              )
              .join("") +
            "</tbody></table></div>"
        : empty("No study sessions yet. Start a timer or log time manually."),
    )
  );
}
