import { DAYS, pretty, uid } from "../../shared/utils/dates";
import { field, $, head, btn, panel, empty, toast } from "../utils/ui";
import { today, store } from "../store";
import { forecast, catPlan } from "../../shared/utils/forecast";
import { fc, mutate } from "../services/workspace";
import { modal } from "../components/modal";
export function slotInputs(values, prefix = "s") {
  return (
    '<div class="slotgrid">' +
    DAYS.map((d, i) =>
      field(d, prefix + i, values[i], "number", 'min="0" max="10" required'),
    ).join("") +
    "</div>"
  );
}
export function forecastLabel(f) {
  return f.complete ? "Complete" : f.end ? pretty(f.end) : "No available slots";
}
export function applyWeekly(s, slots) {
  s.settings.base = slots;
  s.settings.weeklyFrom = today();
}
document.addEventListener("input", (e) => {
  const form = (e.target as HTMLInputElement).form;
  if (form?.id !== "baseform") return;
  const result = $("#gsforecast");
  if (!form.checkValidity()) {
    result.textContent = "Enter 0–10 lectures for each day";
    return;
  }
  const data = new FormData(form),
    copy = structuredClone(store.state);
  applyWeekly(
    copy,
    DAYS.map((_, i) => Number(data.get("s" + i))),
  );
  result.textContent = forecastLabel(forecast(copy)) + " (unsaved)";
});
export function settings() {
  const q = store.state.settings,
    f = fc();
  return (
    head(
      "Planning & settings",
      "Change your schedule and the forecast will recalculate immediately.",
      btn("Export backup", "export") + btn("Restore backup", "import"),
    ) +
    '<div class="grid columns"><div class="grid">' +
    panel(
      "Weekly lecture capacity",
      '<p class="muted small">Saving applies this weekly pattern from today onward and pauses date ranges. Single-day overrides still apply. Every day supports 0–10 lectures. At 150 minutes each, 10 lectures would require 25 hours; set realistic targets. Forecasts use lecture counts, not a hard daily hour cap.</p><div class="spacer"></div><form id="baseform">' +
        slotInputs(q.base) +
        '<button class="primary" type="submit">Save weekly schedule</button></form>',
    ) +
    panel(
      "Current GS forecast",
      '<div id="gsforecast" class="bigforecast" aria-live="polite">' +
        forecastLabel(f) +
        '</div><p class="note">Based on remaining lectures, calendar capacity, completed lectures today and date overrides. This is a planned forecast, not a guarantee.</p><div class="spacer"></div>' +
        btn("Preview alternate schedule", "whatif"),
    ) +
    panel(
      "Date-range schedules",
      '<p class="muted small">' +
        (q.weeklyFrom
          ? "Date ranges paused. " + btn("Use date ranges", "resume-phases")
          : "The last matching date range takes priority over weekly capacity.") +
        "</p>" +
        q.phases
          .map(
            (p) =>
              '<div class="schedule-row"><div class="row"><div><b>' +
              pretty(p.start) +
              " — " +
              pretty(p.end) +
              '</b><p class="small muted">' +
              p.slots.reduce((a, b) => a + b, 0) +
              " lectures/week · " +
              DAYS.map((d, i) => d + " " + p.slots[i]).join(" · ") +
              '</p></div><div class="actions">' +
              btn("Edit", "phase-edit", p.id) +
              btn("×", "phase-delete", p.id) +
              "</div></div></div>",
          )
          .join(""),
      btn("+ Phase", "phase-new"),
    ) +
    panel(
      "Single-day overrides",
      q.overrides.length
        ? q.overrides
            .map(
              (x) =>
                '<div class="listitem"><div class="grow">' +
                pretty(x.date) +
                " · " +
                x.slots +
                " lectures</div>" +
                btn("Remove", "override-delete", x.date) +
                "</div>",
            )
            .join("")
        : empty("No holidays or individual overrides."),
      btn("+ Override", "override-new"),
    ) +
    '</div><div class="grid">' +
    panel(
      "Exam & study targets",
      '<form id="settingsform">' +
        field("Planning start", "start", q.start, "date", "required") +
        field("GS target deadline", "target", q.target, "date", "required") +
        field(
          "Lecture minutes",
          "minutes",
          q.minutes,
          "number",
          'min="1" max="1440" required',
        ) +
        field("CAT date (optional)", "catDate", q.catDate, "date") +
        field("UPSC date (optional)", "upscDate", q.upscDate, "date") +
        field(
          "CAT percentile target",
          "percentile",
          q.percentile,
          "number",
          'min="0" max="100" step=".01" required',
        ) +
        field(
          "CAT score target",
          "score",
          q.score,
          "number",
          'min="0" max="1000" required',
        ) +
        field(
          "Streak minimum minutes",
          "streakMinutes",
          q.streakMinutes,
          "number",
          'min="1" max="1440" required',
        ) +
        field(
          "Daily study-hour target",
          "dailyHours",
          q.dailyHours,
          "number",
          'min="1" max="24" required',
        ) +
        field("Wake time", "wake", q.wake || "07:30", "time", "required") +
        field("Sleep time", "sleep", q.sleep || "00:00", "time", "required") +
        field(
          "TIME coaching starts",
          "coachingStart",
          q.coachingStart || "17:00",
          "time",
          "required",
        ) +
        field(
          "TIME coaching ends",
          "coachingEnd",
          q.coachingEnd || "20:00",
          "time",
          "required",
        ) +
        '<button class="primary" type="submit">Save settings</button></form>',
    ) +
    panel(
      "Data & storage",
      '<p class="note">' +
        (store.mode === "local"
          ? "Local browser storage only. Export JSON before clearing browser data or moving to the cloud."
          : "Your workspace is stored in MongoDB via a password-protected Netlify function. Export backups periodically.") +
        '</p><div class="spacer"></div><div class="actions">' +
        btn("Export JSON", "export") +
        btn("Restore JSON", "import") +
        btn("CSV logs", "csv") +
        (store.mode === "cloud"
          ? btn("Export unsynced draft", "draft-export")
          : "") +
        "</div>",
    ) +
    "</div></div>"
  );
}
export function routineSlots(d) {
  const a = DAYS.map((_, i) => Number(d["s" + i]));
  if (
    a.some(
      (n) =>
        (n * store.state.settings.minutes) / 60 >
        store.state.settings.dailyHours,
    )
  )
    toast(
      "Some lecture targets exceed your daily study-hour goal. Forecast assumes these slots are achievable.",
    );
  return a;
}
export function phaseDialog(p?) {
  modal(
    p ? "Edit date range" : "Add date range",
    field("Start", "start", p?.start || today(), "date", "required") +
      field("End", "end", p?.end || today(), "date", "required") +
      slotInputs(p?.slots || store.state.settings.base),
    (d) => {
      if (d.end < d.start) throw new Error("End date must follow start date.");
      mutate((s) => {
        const a = {
          id: p?.id || uid(),
          start: d.start,
          end: d.end,
          slots: routineSlots(d),
        };
        if (p)
          s.settings.phases = s.settings.phases.map((x) =>
            x.id === p.id ? a : x,
          );
        else s.settings.phases.push(a);
      });
    },
  );
}
export function editCatPlan() {
  const c = catPlan(store.state);
  modal(
    "CAT lecture schedule",
    field("Start date", "start", c.start, "date", "required") +
      field(
        "Minutes per lecture",
        "minutes",
        c.minutes,
        "number",
        'min="1" max="1440" required',
      ) +
      "<p>Maximum lectures per day · 0 for a day off</p>" +
      slotInputs(c.base),
    (d) => {
      const base = DAYS.map((_, i) => +d["s" + i]);
      if (base.some((n) => n * d.minutes > 1440))
        throw new Error("Daily lectures exceed 24 hours.");
      mutate(
        (s) => (s.catPlan = { start: d.start, minutes: +d.minutes, base }),
      );
    },
  );
}
