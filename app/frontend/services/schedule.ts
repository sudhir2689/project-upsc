import { api } from "./api";
import { store } from "../store";
import { coachingBlock } from "../../shared/utils/coaching";
import { path, render } from "../navigation";
export async function refreshClasses() {
  if (!store.timeEnabled || store.timeLoading) return;
  store.timeLoading = true;
  try {
    const data = await api("POST", { action: "time-list" });
    store.classes = data.classes
      .map(coachingBlock)
      .sort((a, b) => a.date.localeCompare(b.date) || a.minute - b.minute);
    store.timeError = false;
  } catch {
    store.timeError = true;
  } finally {
    store.timeLoading = false;
    if (
      store.mode === "cloud" &&
      ["calendar", "cat", "routine"].includes(path())
    )
      render();
  }
}
export function classesOn(day) {
  return store.classes.filter((c) => c.startDate <= day && day <= c.endDate);
}
