import { store, today } from "../store";
import { mutate } from "../services/workspace";
import { $, field } from "../utils/ui";
import {
  editCatPlan,
  phaseDialog,
  slotInputs,
  routineSlots,
  forecastLabel,
} from "../pages/settings";
import { modal } from "../components/modal";
import { forecast } from "../../shared/utils/forecast";
export function planningAction(a: string, id: string): boolean {
  switch (a) {
    case "cat-plan":
      editCatPlan();
      break;
    case "upsc-target":
      modal(
        "Edit UPSC target",
        field(
          "GS syllabus deadline",
          "target",
          store.state.settings.target,
          "date",
          "required",
        ) +
          field(
            "UPSC exam date (optional)",
            "upscDate",
            store.state.settings.upscDate,
            "date",
          ),
        (d) =>
          mutate((s) => {
            s.settings.target = d.target;
            s.settings.upscDate = d.upscDate;
          }),
      );
      break;
    case "cat-target":
      modal(
        "Edit CAT target",
        field(
          "Percentile goal",
          "percentile",
          store.state.settings.percentile,
          "number",
          'min="0" max="100" step=".01" required',
        ) +
          field(
            "Personal score goal",
            "score",
            store.state.settings.score,
            "number",
            'min="0" max="1000" required',
          ) +
          field(
            "CAT exam date (optional)",
            "catDate",
            store.state.settings.catDate,
            "date",
          ),
        (d) =>
          mutate((s) => {
            s.settings.percentile = +d.percentile;
            s.settings.score = +d.score;
            s.settings.catDate = d.catDate;
          }),
      );
      break;
    case "resume-phases":
      mutate((s) => {
        delete s.settings.weeklyFrom;
      });
      break;
    case "phase-new":
      phaseDialog();
      break;
    case "phase-edit":
      phaseDialog(store.state.settings.phases.find((x) => x.id === id));
      break;
    case "phase-delete":
      if (confirm("Remove schedule phase?"))
        mutate(
          (s) =>
            (s.settings.phases = s.settings.phases.filter((x) => x.id !== id)),
        );
      break;
    case "override-new":
      modal(
        "Set a date override",
        field("Date", "date", today(), "date", "required") +
          field(
            "Lecture capacity (0 for holiday)",
            "slots",
            "0",
            "number",
            'min="0" max="10" required',
          ),
        (d) =>
          mutate((s) => {
            s.settings.overrides = s.settings.overrides.filter(
              (x) => x.date !== d.date,
            );
            s.settings.overrides.push({ date: d.date, slots: +d.slots });
          }),
      );
      break;
    case "override-delete":
      mutate(
        (s) =>
          (s.settings.overrides = s.settings.overrides.filter(
            (x) => x.date !== id,
          )),
      );
      break;
    case "whatif":
      modal(
        "What-if forecast",
        '<p class="note">Preview a fixed schedule that replaces all future phases and overrides, without saving.</p>' +
          slotInputs(store.state.settings.base) +
          '<div id="whatifresult" class="bigforecast"></div>',
        (d) => {
          const copy = structuredClone(store.state);
          copy.settings.base = routineSlots(d);
          copy.settings.phases = [];
          copy.settings.overrides = [];
          const f = forecast(copy);
          $("#whatifresult").textContent =
            "Projected finish: " + forecastLabel(f);
          return false;
        },
        "Calculate",
      );
      break;
    default:
      return false;
  }
  return true;
}
