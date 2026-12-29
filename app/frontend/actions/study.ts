import { store } from "../store";
import { mutate } from "../services/workspace";
import { startTimer } from "../components/timer";
import { render } from "../router";
import { toast, field, select } from "../utils/ui";
import { addDiscipline, sessionDialog, categories } from "../components/logs";
import { uid, pretty, hms } from "../../shared/utils/dates";
import { modal } from "../components/modal";
import {
  scopedTimer,
  stopSegment,
  timerSeconds,
} from "../../shared/utils/sessions";
export function studyAction(a: string, id: string): boolean {
  switch (a) {
    case "discipline":
      addDiscipline();
      break;
    case "log-filter":
      store.logFilter = id;
      render();
      break;
    case "manual":
      sessionDialog(null, id);
      break;
    case "manual-category":
      sessionDialog(null, "", id);
      break;
    case "session-edit":
      sessionDialog(store.state.sessions.find((x) => x.id === id));
      break;
    case "category-logs":
      store.logFilter = id;
      location.hash = "study-logs";
      break;
    case "session-delete": {
      const entry = store.state.sessions.find((x) => x.id === id);
      if (
        entry &&
        confirm(
          `Delete ${entry.category} · ${entry.label} (${pretty(entry.date)}, ${hms(entry.seconds)})? This updates your totals and streaks.`,
        )
      ) {
        mutate((s) => s.sessions.splice(s.sessions.indexOf(entry), 1));
      }
      break;
    }
    case "timer-open":
      if (store.state.timer) {
        location.hash = "dashboard";
        break;
      }
      if (id === "UPSC" || id === "CAT") {
        startTimer(id, "Study");
        break;
      }
      modal(
        "Start study session",
        select("Category", "category", categories(), "UPSC") +
          field(
            "Activity",
            "label",
            "Lecture / practice",
            "text",
            'required maxlength="300"',
          ),
        (d) => startTimer(d.category, d.label),
        "Start",
      );
      break;
    case "pause":
      if (scopedTimer(store.state.timer, id))
        mutate((s) => stopSegment(s.timer));
      break;
    case "resume":
      if (scopedTimer(store.state.timer, id))
        mutate((s) => {
          if (!s.timer.runningSince) s.timer.runningSince = Date.now();
        });
      break;
    case "finish": {
      if (!scopedTimer(store.state.timer, id)) break;
      const seconds = timerSeconds(store.state.timer);
      if (seconds === 0) {
        toast("Study at least one second before saving.");
        break;
      }
      if (
        seconds > 86400 &&
        !confirm(
          "This session is over 24 hours. Are you sure the time is correct?",
        )
      )
        break;
      mutate((s) => {
        const t = stopSegment(s.timer),
          total = t.parts.reduce((a, p) => a + p.seconds, 0);
        if (total > 0)
          s.sessions.push({
            id: uid(),
            category: t.category,
            label: t.label,
            date: t.parts[0].date,
            seconds: total,
            parts: t.parts,
          });
        s.timer = null;
      });
      break;
    }
    case "discard":
      if (
        scopedTimer(store.state.timer, id) &&
        confirm("Discard timer without logging?")
      )
        mutate((s) => (s.timer = null));
      break;
    default:
      return false;
  }
  return true;
}
