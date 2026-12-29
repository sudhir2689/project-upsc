import { weekPlanner } from "../components/lecturePlans";
import { DAYS, pretty, uid } from "../../shared/utils/dates";
import { field, $, head, btn, panel, empty, toast } from "../utils/ui";
import { today, store } from "../store";
import { forecast, lecturePlan } from "../../shared/utils/forecast";
import { forecastLabel } from "../components/syllabus";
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
export function applyWeekly(s, slots) {
  s.settings.base = slots;
  s.settings.weeklyFrom = today();
}
const tracks = [
  { group: "CAT", name: "CAT", key: "catPlan", prefix: "cat" },
  {
    group: "Optional",
    name: "Sociology",
    key: "sociologyPlan",
    prefix: "sociology",
  },
] as const;
type Track = (typeof tracks)[number];
function schedulePanel(t: Track) {
  const plan = lecturePlan(store.state, t.group),
    p = t.prefix;
  return panel(
    t.name + " weekly lecture capacity",
    '<form id="' +
      p +
      'form"><div class="formgrid">' +
      field("Start date", p + "Start", plan.start, "date", "required") +
      field(
        "Minutes per lecture",
        p + "Minutes",
        plan.minutes,
        "number",
        'min="1" max="1440" required',
      ) +
      '</div><p class="muted small">Maximum lectures per day · 0 for a day off</p>' +
      slotInputs(plan.base, p) +
      '<button class="primary" type="submit">Save ' +
      t.name +
      " schedule</button></form>",
  );
}
function forecastPanel(t: Track) {
  return panel(
    "Current " + t.name + (t.group === "CAT" ? " syllabus" : "") + " forecast",
    '<div class="bigforecast" id="' +
      t.prefix +
      'forecast" aria-live="polite">' +
      forecastLabel(forecast(store.state, today(), t.group)) +
      "</div>",
  );
}
function updatePlan(form: HTMLFormElement, t: Track, save: boolean) {
  const p = t.prefix,
    result = $("#" + p + "forecast");
  if (!form.checkValidity()) {
    result.textContent = "Check the date, duration and daily lecture counts.";
    return;
  }
  const data = new FormData(form);
  const plan = {
    start: String(data.get(p + "Start")),
    minutes: Number(data.get(p + "Minutes")),
    base: DAYS.map((_, i) => Number(data.get(p + i))),
  };
  if (plan.base.some((n) => n * plan.minutes > 1440)) {
    result.textContent = "Daily lectures exceed 24 hours.";
    if (save) toast(result.textContent);
    return;
  }
  if (save) mutate((s) => (s[t.key] = plan));
  else
    result.textContent =
      forecastLabel(
        forecast({ ...store.state, [t.key]: plan }, today(), t.group),
      ) + " (unsaved)";
}
export function savePlan(form: HTMLFormElement) {
  const track = tracks.find((t) => form.id === t.prefix + "form");
  if (!track) return false;
  updatePlan(form, track, true);
  return true;
}
document.addEventListener("input", (e) => {
  const form = (e.target as HTMLInputElement).form;
  const track = tracks.find((t) => form?.id === t.prefix + "form");
  if (track) return updatePlan(form, track, false);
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
      "UPSC GS weekly lecture capacity",
      '<p class="muted small">' +
        (q.weeklyFrom
          ? "Date ranges paused. "
          : q.phases.length
            ? "Saved date ranges apply until you save a weekly plan. "
            : "") +
        'Enter 0–10 lectures per day. Single-day overrides still apply.</p><div class="spacer"></div><form id="baseform">' +
        slotInputs(q.base) +
        '<button class="primary" type="submit">Save weekly schedule</button></form>',
    ) +
    weekPlanner("GS") +
    tracks.map((t) => schedulePanel(t) + weekPlanner(t.group)).join("") +
    panel(
      "Current GS forecast",
      '<div id="gsforecast" class="bigforecast" aria-live="polite">' +
        forecastLabel(f) +
        '</div><p class="note">Based on remaining lectures, calendar capacity, completed lectures today and date overrides. This is a planned forecast, not a guarantee.</p><div class="spacer"></div>' +
        btn("Preview alternate schedule", "whatif"),
    ) +
    tracks.map(forecastPanel).join("") +
    /* Date-range editor paused. Keep saved ranges until a GS weekly plan replaces them.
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
    */
    panel(
      "GS single-day overrides",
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
          "GS lecture minutes",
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
          : "Your workspace is stored in MongoDB via a password-protected API. Export backups periodically.") +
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
