import { practiceAction } from "./components/practice";
import { focusAction } from "./components/focus";
import { editDay } from "./components/lecturePlans";
import { routineAction } from "./actions/routine";
import { subjectsAction } from "./actions/subjects";
import { studyAction } from "./actions/study";
import { planningAction } from "./actions/planning";
import { resultsAction } from "./actions/results";
import { backupAction } from "./actions/backup";
import { store, today } from "./store";
import { forget, sync, mutate, load } from "./services/workspace";
import { startTimer, updateTimer } from "./components/timer";
import { path, render } from "./navigation";
import { $, toast } from "./utils/ui";
import { routineBody } from "./pages/routine";
import { markLecture } from "./components/subjects";
import { toggleProfile } from "./components/profile";
import { api } from "./services/api";
import { routineSlots, applyWeekly, savePlan } from "./pages/settings";
import { refreshClasses } from "./services/schedule";
import { upgradeCatSyllabus } from "../shared/models/syllabus";
import { validateState } from "../shared/models/validation";
window.addEventListener("beforeunload", (e) => {
  if (store.mode === "cloud" && (store.dirty || store.saving)) {
    e.preventDefault();
    e.returnValue = "";
  }
});
window.addEventListener("online", () => void sync());
let displayedDay = today();
setInterval(() => {
  if (
    ["dashboard", "upsc", "cat", "settings"].includes(path()) &&
    displayedDay !== today() &&
    !$<HTMLDialogElement>("#modal").open
  ) {
    displayedDay = today();
    render();
  }
  updateTimer();
  if (
    store.state.timer?.runningSince &&
    path() === "routine" &&
    $("#routine-body")
  )
    $("#routine-body").innerHTML = routineBody();
}, 1000);
document.addEventListener(
  "toggle",
  (e) => {
    const target = e.target as HTMLDetailsElement;
    if (target.matches("details[data-subject]")) {
      if (target.open) store.openSubjects.add(target.dataset.subject);
      else store.openSubjects.delete(target.dataset.subject);
    }
  },
  true,
);
document.addEventListener("change", (e) => {
  const t = e.target as HTMLInputElement;
  if (t.dataset.change === "lecture") markLecture(t.dataset.id, t.checked);
});
document.addEventListener("click", async (e) => {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>(
    "button[data-action],button[data-page]",
  );
  if (b?.dataset.action === "account") {
    toggleProfile($("#profile-actions").hidden);
    return;
  }
  toggleProfile(false);
  if (!b) return;
  if (b.dataset.page) {
    if (path() === b.dataset.page) {
      render();
      return;
    }
    location.hash = b.dataset.page;
    return;
  }
  const a = b.dataset.action,
    id = b.dataset.id;
  if (a === "close") {
    $<HTMLDialogElement>("#modal").close();
    return;
  }
  if (a === "logout") {
    if (store.dirty || store.saving) {
      toast("Save pending changes before logging out.");
      return;
    }
    b.disabled = true;
    try {
      await api("POST", { action: "logout" });
      forget();
      location.reload();
    } catch (err) {
      b.disabled = false;
      toast("Could not log out. " + err.message);
    }
    return;
  }
  if (a === "reload") {
    location.reload();
    return;
  }
  if (!["local", "cloud"].includes(store.mode)) return;
  if (a === "collapse") {
    localStorage.setItem(
      "forest.slim",
      localStorage.getItem("forest.slim") === "1" ? "0" : "1",
    );
    render();
    return;
  }
  if (a === "more") {
    const open = $("#nav").classList.toggle("expanded");
    b.setAttribute("aria-expanded", String(open));
    return;
  }
  if (a === "course-focus") {
    if (!store.state.timer) startTimer(id, "Coursework");
    else toast("Finish your current session first.");
    location.hash = "dashboard";
    return;
  }
  if (a === "workspace-mode") {
    mutate((s) => (s.courseMode = !s.courseMode));
    return;
  }
  if (a.startsWith("go-")) {
    location.hash = a.slice(3);
    return;
  }
  if (a === "plan-day") return editDay(id);
  if (a === "plan-week") {
    location.hash = "settings";
    window.addEventListener(
      "hashchange",
      () => document.getElementById("week-" + id)?.scrollIntoView(),
      { once: true },
    );
    return;
  }
  if (focusAction(a, id) || practiceAction(a, id)) return;
  if (routineAction(a, id)) return;
  if (subjectsAction(a, id)) return;
  if (studyAction(a, id)) return;
  if (planningAction(a, id)) return;
  if (resultsAction(a, id)) return;
  if (backupAction(a, id)) return;
  switch (a) {
    case "time-refresh":
      await refreshClasses();
      break;
    case "select-date":
      store.selected = id;
      render();
      break;
    case "heat-date":
      store.selected = id;
      store.month = id.slice(0, 7);
      location.hash = "calendar";
      render();
      break;
    case "today-month":
      store.selected = today();
      store.month = store.selected.slice(0, 7);
      render();
      break;
    case "prev-month":
    case "next-month": {
      const d = new Date(store.month + "-01T00:00:00Z");
      d.setUTCMonth(d.getUTCMonth() + (a === "prev-month" ? -1 : 1));
      store.month = d.toISOString().slice(0, 7);
      store.selected = store.month + "-01";
      render();
      break;
    }
  }
});
document.addEventListener("submit", async (e) => {
  const form = e.target as HTMLFormElement;
  if (form.id === "modalform") return;
  const d = Object.fromEntries(new FormData(form));
  if (savePlan(form)) {
    e.preventDefault();
    return;
  }
  if (form.id === "baseform") {
    e.preventDefault();
    mutate((s) => applyWeekly(s, routineSlots(d)));
  } else if (form.id === "settingsform") {
    e.preventDefault();
    mutate((s) => {
      for (const k of [
        "start",
        "target",
        "catDate",
        "upscDate",
        "wake",
        "sleep",
        "coachingStart",
        "coachingEnd",
      ])
        s.settings[k] = d[k];
      for (const k of [
        "minutes",
        "percentile",
        "score",
        "streakMinutes",
        "dailyHours",
      ])
        s.settings[k] = Number(d[k]);
    });
  } else if (form.id === "loginform") {
    e.preventDefault();
    try {
      await api("POST", { action: "login", password: d.password });
      await load();
    } catch (err) {
      toast(err.message);
    }
  }
});
$<HTMLInputElement>("#importfile").addEventListener("change", async (e) => {
  const file = (e.target as HTMLInputElement).files[0];
  if (!file) return;
  try {
    if (file.size > 4 * 1024 * 1024)
      throw new Error("Backup exceeds size limit.");
    const data = validateState(JSON.parse(await file.text()));
    upgradeCatSyllabus(data);
    if (
      confirm(
        "Replace the current workspace with this backup? Export your current data first.",
      )
    )
      mutate(() => {
        store.state = data;
      });
  } catch (err) {
    toast(err.message);
  }
  (e.target as HTMLInputElement).value = "";
});
