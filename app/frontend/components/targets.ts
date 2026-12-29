import { fc } from "../services/workspace";
import { realisticForecast } from "../../shared/utils/forecast";
import { daysBetween, pretty } from "../../shared/utils/dates";
import { panel, btn, esc, empty } from "../utils/ui";
import { store, today } from "../store";

export function upscTargets() {
  const f = fc(),
    real = realisticForecast(store.state),
    target = store.state.settings.target,
    diff = f.end ? daysBetween(target, f.end) : null;
  return panel(
    "UPSC target",
    '<div class="muted small">GS syllabus deadline</div><div class="bigforecast">' +
      pretty(target) +
      '</div><div class="muted small">Projected completion</div><div class="bigforecast">' +
      (f.complete ? "Complete" : f.end ? pretty(f.end) : "Unscheduled") +
      '</div><p class="note">' +
      (diff === null
        ? "Configure your lecture schedule for a projection."
        : diff === 0
          ? "On target"
          : Math.abs(diff) +
            " days " +
            (diff > 0 ? "behind" : "ahead") +
            " of target") +
      '</p><div class="spacer"></div><div class="muted small">UPSC exam date</div><strong>' +
      (store.state.settings.upscDate
        ? pretty(store.state.settings.upscDate)
        : "Not set") +
      '</strong><div class="spacer"></div><div class="muted small">Actual-pace estimate</div><strong>' +
      (real
        ? real.end
          ? pretty(real.end)
          : "Not enough progress"
        : "Gathering data") +
      '</strong><p class="note">' +
      (real
        ? "Recent completion pace: " +
          Math.round(real.ratio * 100) +
          "% of scheduled lectures. Estimate, not a guarantee."
        : "Based on your actual completion history after at least 14 days and seven planned lectures.") +
      "</p>",
    btn("Edit target", "upsc-target"),
  );
}
export function todayUpscPlan() {
  const plan = fc().plan.filter((x) => x.date === today());
  return panel(
    "Today’s lecture plan",
    plan.length
      ? '<div class="today-plan">' +
          plan
            .map(
              (x) =>
                '<div class="listitem"><div class="grow"><b>' +
                esc(
                  store.state.subjects.find((s) => s.id === x.subject)?.name,
                ) +
                '</b><div class="small muted">' +
                esc(x.item.title) +
                "</div></div>" +
                btn("Done", "lecture-done", x.item.id) +
                "</div>",
            )
            .join("") +
          "</div>"
      : empty("No pending lectures scheduled today."),
  );
}
export function catTargets() {
  return panel(
    "CAT target",
    '<div class="muted small">Percentile goal</div><div class="bigforecast">' +
      store.state.settings.percentile +
      ' percentile</div><div class="muted small">Personal score goal</div><div class="bigforecast">' +
      store.state.settings.score +
      ' marks</div><div class="muted small">CAT exam date</div><strong>' +
      (store.state.settings.catDate
        ? pretty(store.state.settings.catDate)
        : "Not set") +
      "</strong>",
    btn("Edit target", "cat-target"),
  );
}
