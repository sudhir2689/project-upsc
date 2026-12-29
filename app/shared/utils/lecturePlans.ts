import { addDays, daysBetween, dateKey } from "./dates.js";

export type Assignment = { lectureId: string; date: string };
type PlanState = {
  subjects: { group: string; items: { id: string; done: boolean }[] }[];
  lectureAssignments?: Assignment[];
};

// Derive missed days even when the app was closed. Preserve gaps between dates.
export function rolledAssignments(
  state: PlanState,
  day = dateKey(),
): Assignment[] {
  const byId = new Map(
    (state.lectureAssignments ?? []).map((row) => [row.lectureId, row]),
  );
  const shifts = new Map<string, number>();
  const rows = [];
  for (const subject of state.subjects) {
    for (const item of subject.items) {
      const row = byId.get(item.id);
      if (!row) continue;
      if (item.done && row.date < day) continue;
      const group = subject.group;
      if (!item.done && row.date < day)
        shifts.set(
          group,
          Math.max(shifts.get(group) ?? 0, daysBetween(row.date, day)),
        );
      rows.push({ row, group, done: item.done });
    }
  }
  return rows.map(({ row, group, done }) => {
    const shift = shifts.get(group);
    return shift && !done ? { ...row, date: addDays(row.date, shift) } : row;
  });
}
