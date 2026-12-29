import { weekday, dateKey, addDays, daysBetween } from "./dates";
import { progress } from "../models/syllabus";
export function capacity(s, d) {
  const o = s.overrides.find((x) => x.date === d);
  if (o) return o.slots;
  if (s.weeklyFrom && d >= s.weeklyFrom) return s.base[weekday(d)];
  const phase = [...s.phases].reverse().find((x) => x.start <= d && x.end >= d);
  return (phase?.slots || s.base)[weekday(d)] || 0;
}
export const catPlan = (s) =>
  s.catPlan ?? {
    start: s.settings.start,
    minutes: 240,
    base: Array(7).fill(1),
  };
export function lecturePlan(s, group: string) {
  if (group === "GS") return s.settings;
  if (group === "CAT") return catPlan(s);
  return (
    s.sociologyPlan ?? {
      start: s.settings.start,
      minutes: 150,
      base: Array(7).fill(1),
    }
  );
}
export function forecast(state, now = dateKey(), group = "GS") {
  const subjects = state.subjects.filter((s) => s.group === group);
  const pending = subjects.flatMap((s) =>
    s.items.filter((x) => !x.done).map((x) => ({ subject: s.id, item: x })),
  );
  const schedule =
    group !== "GS"
      ? { ...lecturePlan(state, group), phases: [], overrides: [] }
      : state.settings;
  const start = now > schedule.start ? now : schedule.start;
  let d = start,
    i = 0,
    ends = {},
    plan = [];
  if (!subjects.some((s) => s.items.length))
    return { end: null, ends, plan, complete: false, empty: true };
  if (!pending.length) return { end: null, ends, plan, complete: true };
  for (
    let days = 0;
    days < 3660 && i < pending.length;
    days++, d = addDays(d, 1)
  ) {
    let slots = capacity(schedule, d);
    if (d === now)
      slots = Math.max(
        0,
        slots -
          subjects
            .flatMap((s) => s.items)
            .filter((x) => x.done && x.date === now).length,
      );
    for (let k = 0; k < slots && i < pending.length; k++, i++) {
      const x = pending[i];
      ends[x.subject] = d;
      plan.push({ date: d, ...x });
    }
  }
  return {
    end: i === pending.length ? plan.at(-1).date : null,
    ends,
    plan,
    complete: false,
  };
}
export function realisticForecast(state, now = dateKey()) {
  const start = state.settings.start,
    elapsed = daysBetween(start, now);
  if (elapsed < 14) return null;
  const first =
    daysBetween(start, addDays(now, -28)) > 0 ? addDays(now, -28) : start;
  let expected = 0;
  for (let d = first; d < now; d = addDays(d, 1))
    expected += capacity(state.settings, d);
  if (expected < 7) return null;
  const done = state.subjects
    .filter((x) => x.group === "GS")
    .flatMap((x) => x.items)
    .filter((x) => x.done && x.date && x.date >= first && x.date < now).length;
  const ratio = Math.min(1.5, done / expected);
  if (ratio === 0) return { ratio, end: null };
  let remaining = progress(state.subjects.filter((x) => x.group === "GS")).left,
    carry = 0;
  if (!remaining) return { ratio, end: null };
  for (let i = 0, d = now; i < 3660; i++, d = addDays(d, 1)) {
    const used =
      d === now
        ? state.subjects
            .filter((x) => x.group === "GS")
            .flatMap((x) => x.items)
            .filter((x) => x.done && x.date === d).length
        : 0;
    carry += Math.max(0, capacity(state.settings, d) * ratio - used);
    const n = Math.floor(carry);
    carry -= n;
    remaining -= n;
    if (remaining <= 0) return { ratio, end: d };
  }
  return { ratio, end: null };
}
