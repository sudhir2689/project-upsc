import { todayLectures } from "../components/lecturePlans";
import { store, today } from "../store";
import { head, btn } from "../utils/ui";
import { forecast } from "../../shared/utils/forecast";
import { syllabusCards } from "../components/syllabus";
import { subjectCard } from "../components/subjects";
import { timerPanel } from "../components/timer";
import { upscTargets } from "../components/targets";
import { testPanel } from "../components/results";
export function upsc() {
  const group = store.group,
    list = store.state.subjects.filter((s) => s.group === group),
    f = forecast(store.state, today(), group);
  return (
    head(
      "UPSC preparation",
      "CSE 2028 · track GS and Sociology separately",
      btn("+ Subject", "subject-new", store.group, "primary"),
    ) +
    syllabusCards(group, list, f) +
    '<div class="grid columns"><div><div class="group-tabs"><button data-action="group" data-id="GS" class="' +
    (store.group === "GS" ? "active" : "") +
    '">General Studies</button><button data-action="group" data-id="Optional" class="' +
    (store.group === "Optional" ? "active" : "") +
    '">Sociology optional</button></div>' +
    list.map((s) => subjectCard(s, f.ends)).join("") +
    '</div><div class="grid">' +
    todayLectures(group) +
    timerPanel("UPSC") +
    upscTargets() +
    testPanel(false) +
    "</div></div>"
  );
}
