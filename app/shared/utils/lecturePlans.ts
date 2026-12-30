import { addDays, dateKey } from "./dates";
import { capacity, lecturePlan } from "./forecast";
import type { seed } from "../models/syllabus";
export type Assignment = { lectureId: string; date: string };
type PlanState = ReturnType<typeof seed> & {
  lectureAssignments?: Assignment[];
};
export function rolledAssignments(
  state: PlanState,
  day = dateKey(),
): Assignment[] {
  const assignments = new Map(
    (state.lectureAssignments ?? []).map((r) => [r.lectureId, { ...r }]),
  );
  const rows: Assignment[] = [];
  for (const group of new Set(state.subjects.map((s) => s.group))) {
    const plan = lecturePlan(state, group),
      schedule = group === "GS" ? plan : { ...plan, phases: [], overrides: [] };
    const used = new Map<string, number>(),
      missed: Assignment[] = [];
    const reserve = (d: string) => used.set(d, (used.get(d) ?? 0) + 1);
    for (const item of state.subjects
      .filter((s) => s.group === group)
      .flatMap((s) => s.items)) {
      const row = assignments.get(item.id);
      if (item.done && item.date === day) reserve(day);
      if (!row || (item.done && row.date < day)) continue;
      rows.push(row);
      if (item.done) continue;
      if (row.date < day) missed.push(row);
      else reserve(row.date);
    }
    // Keep explicit bookings intact. If no capacity exists leave the backlog overdue.
    let date = day < plan.start ? plan.start : day;
    const limit = addDays(date, 3660);
    for (const row of missed.sort((a, b) => a.date.localeCompare(b.date))) {
      while (date < limit && capacity(schedule, date) <= (used.get(date) ?? 0))
        date = addDays(date, 1);
      if (date >= limit) break;
      row.date = date;
      reserve(date);
    }
  }
  return rows;
}
