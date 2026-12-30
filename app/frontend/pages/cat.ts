import { practice } from "../components/practice";
import { todayLectures } from "../components/lecturePlans";
import { store, today } from "../store";
import { head, btn } from "../utils/ui";
import { forecast } from "../../shared/utils/forecast";
import { syllabusCards } from "../components/syllabus";
import { subjectCard } from "../components/subjects";
import { timePanel } from "../components/schedule";
import { timerPanel } from "../components/timer";
import { catTargets } from "../components/targets";
import { testPanel } from "../components/results";
export function cat() {
  const group = "CAT",
    list = store.state.subjects.filter((s) => s.group === group),
    f = forecast(store.state, today(), group);
  return (
    head(
      "CAT preparation",
      store.timeEnabled && store.classes.length
        ? "CAT 2027 · TIME coaching schedule · IST"
        : "CAT 2027 · TIME coaching, weekdays " +
            (store.state.settings.coachingStart || "17:00") +
            "–" +
            (store.state.settings.coachingEnd || "20:00") +
            " (editable)",
      btn("+ Subject", "subject-new", "CAT", "primary"),
    ) +
    syllabusCards(group, list, f) +
    '<div class="grid columns"><div>' +
    list.map((s) => subjectCard(s, f.ends)).join("") +
    '</div><div class="grid">' +
    timePanel() +
    todayLectures(group) +
    timerPanel("CAT") +
    catTargets() +
    testPanel(true) +
    practice() +
    "</div></div>"
  );
}
