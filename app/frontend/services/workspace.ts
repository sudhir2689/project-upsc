import { reconcile } from "../../shared/utils/merge";
const CACHE = "project2028.tab";
let base;
function remember(state, revision) {
  base = structuredClone(state);
  try {
    sessionStorage.setItem(CACHE, JSON.stringify({ state, revision }));
  } catch {}
}
export function forget() {
  try {
    sessionStorage.removeItem(CACHE);
  } catch {}
}
function cached() {
  try {
    return JSON.parse(sessionStorage.getItem(CACHE));
  } catch {
    return null;
  }
}
import { rolledAssignments } from "../../shared/utils/lecturePlans";
import { validateState } from "../../shared/models/validation";
import { KEY, store, DRAFT, today } from "../store";
import { toast, $ } from "../utils/ui";
import { seed, upgradeCatSyllabus } from "../../shared/models/syllabus";
import { render } from "../navigation";
import { api } from "./api";
import { refreshClasses } from "./schedule";
import { forecast } from "../../shared/utils/forecast";
export function readLocal(key) {
  try {
    const x = JSON.parse(localStorage.getItem(key));
    return x ? validateState(x) : null;
  } catch {
    return null;
  }
}
export function localSave(key = KEY) {
  try {
    localStorage.setItem(key, JSON.stringify(store.state));
    return true;
  } catch {
    toast("Storage is full or unavailable. Export your data now.");
    return false;
  }
}
export async function load() {
  if (["localhost", "127.0.0.1", "::1"].includes(location.hostname)) {
    store.mode = "local";
    store.state = readLocal(KEY) || seed();
    if (upgradeCatSyllabus(store.state)) localSave();
    render();
    return;
  }
  try {
    const previous = cached();
    let x;
    try {
      x = await api();
    } catch (e) {
      if (e.status === 401) {
        forget();
        throw e;
      }
      if (!previous || (e.status && e.status < 500)) throw e;
      x = previous;
      toast("Working offline in this tab. Changes will sync when connected.");
    }
    store.state = validateState(x.state);
    store.rev = x.revision;
    store.mode = "cloud";
    if (x.timeEnabled) {
      store.timeEnabled = true;
      void refreshClasses();
    }
    if (localStorage.getItem(DRAFT)) {
      try {
        if (!previous || localStorage.getItem(DRAFT + ".locked")) throw Error();
        store.state = validateState(
          reconcile(
            previous.state,
            validateState(JSON.parse(localStorage.getItem(DRAFT))),
            x.state,
          ),
        );
        store.dirty = true;
      } catch {
        localStorage.setItem(DRAFT + ".locked", "1");
        store.locked = true;
        store.oldDraft = true;
        toast(
          "Unsynced draft found. Export it from Settings before continuing.",
        );
      }
    }
    if (!store.locked) remember(x.state, x.revision);
    if (store.dirty) {
      localSave(DRAFT);
      void sync();
    }
    if (!store.locked && store.state.catSyllabusSeeded !== true)
      mutate((s) => upgradeCatSyllabus(s));
    else render();
  } catch (e) {
    store.mode = e.status === 401 ? "login" : "unavailable";
    render();
  }
}
export function storage() {
  const bar = $("#storagebar");
  if (store.mode === "local")
    bar.innerHTML =
      '<div class="storage">Local preview · data stays in this browser <button data-action="export">Export backup</button></div>';
  else if (store.mode === "cloud" && store.oldDraft)
    bar.innerHTML =
      '<div class="storage warning">Unsynced draft found · editing paused <button data-action="draft-export">Export draft</button><button data-action="clear-draft">Resolve draft</button>' +
      "</div>";
  else if (
    store.mode === "cloud" &&
    !store.saving &&
    (store.locked || store.dirty)
  )
    bar.innerHTML =
      '<div class="storage warning">' +
      (store.locked
        ? "Cloud conflict · changes preserved locally; export before reloading"
        : "Unsynced changes · retry needed") +
      (store.locked ? "" : '<button data-action="retry">Retry</button>') +
      '<button data-action="export">Export</button></div>';
  else bar.innerHTML = "";
}
export function mutate(fn) {
  if (!["local", "cloud"].includes(store.mode)) return;
  if (store.locked) {
    toast("Resolve the unsynced draft in Settings before editing.");
    return;
  }
  const previous = structuredClone(store.state);
  try {
    // Settle overdue dates before changing completion flags, then prune deleted lectures.
    const day = today();
    if (store.state.lectureAssignments)
      store.state.lectureAssignments = rolledAssignments(store.state, day);
    fn(store.state);
    if (store.state.lectureAssignments)
      store.state.lectureAssignments = rolledAssignments(store.state, day);
    validateState(store.state);
  } catch (e) {
    store.state = previous;
    toast(e.message);
    return;
  }
  store.forecastCache = null;
  if (store.mode === "local") localSave();
  else {
    store.dirty = true;
    localSave(DRAFT);
    void sync();
  }
  render();
}
export async function sync() {
  if (store.saving || !store.dirty || store.locked || store.mode !== "cloud")
    return;
  store.saving = true;
  storage();
  let retry = false;
  const snap = structuredClone(store.state);
  store.dirty = false;
  try {
    const x = await api("PUT", { state: snap, revision: store.rev });
    store.rev = x.revision;
    remember(snap, x.revision);
    if (!store.dirty) localStorage.removeItem(DRAFT);
  } catch (e) {
    store.dirty = true;
    if (e.status === 409) {
      try {
        const latest = await api();
        if (latest.revision <= store.rev) throw Error();
        store.state = validateState(reconcile(base, store.state, latest.state));
        store.forecastCache = null;
        store.rev = latest.revision;
        remember(latest.state, store.rev);
        localSave(DRAFT);
        render();
        retry = true;
      } catch {
        localStorage.setItem(DRAFT + ".locked", "1");
        store.locked = true;
        toast("Competing edits. Export your changes before reloading.");
      }
    } else
      toast(
        "Cloud save failed. Draft kept on this device. Retry when connected.",
      );
  } finally {
    store.saving = false;
    storage();
    if (
      store.dirty &&
      !store.locked &&
      (retry || JSON.stringify(snap) !== JSON.stringify(store.state))
    )
      void sync();
  }
}
export const gs = () => store.state.subjects.filter((x) => x.group === "GS");
export function fc() {
  const d = today();
  if (!store.forecastCache || store.forecastCache.day !== d)
    store.forecastCache = { day: d, value: forecast(store.state, d) };
  return store.forecastCache.value;
}
