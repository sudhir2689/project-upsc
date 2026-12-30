import { focus } from "../components/focus";
import { progress } from "../../shared/models/syllabus";
import { store, today } from "../store";
import { pretty } from "../../shared/utils/dates";
import { head, panel, bar, btn, pct } from "../utils/ui";
export function dashboard() {
  const s = store.state;
  return (
    head(
      "Your study workspace",
      pretty(today()) +
        " · " +
        (s.courseMode ? "Coursework" : "Exam preparation"),
      btn(
        s.courseMode ? "Switch to exams" : "Switch to coursework",
        "workspace-mode",
      ),
    ) +
    focus() +
    (s.courseMode
      ? ""
      : panel(
          "Syllabus progress",
          ["GS", "Optional", "CAT"]
            .map((group) => {
              const p = progress(s.subjects.filter((x) => x.group === group));
              return (
                '<div class="track"><b>' +
                { GS: "UPSC", Optional: "Sociology", CAT: "CAT" }[group] +
                "</b>" +
                bar(p.pct || 0) +
                "<span>" +
                (p.total ? p.left + " left · " + pct(p.pct) : "Add topics") +
                "</span></div>"
              );
            })
            .join(""),
        ))
  );
}
