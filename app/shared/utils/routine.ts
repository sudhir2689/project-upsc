import { stopSegment } from "./sessions";
export function routineData(s, date, now = Date.now()) {
  const rows = (s.blocks ?? []).filter((b) => b.date === date);
  const plans = rows.filter((b) => b.plan),
    actual = rows.filter((b) => !b.plan);
  const sessions = s.timer
    ? [...s.sessions, stopSegment(structuredClone(s.timer), now)]
    : s.sessions;
  for (const x of sessions)
    for (const p of x.parts ?? []) {
      if (p.date === date && p.start !== undefined && p.seconds)
        actual.push({
          ...p,
          end: p.start + p.seconds,
          category: x.category,
          label: x.label,
          session: x.id,
          live: !x.id,
        });
    }
  const order = (a, b) => a.start - b.start;
  actual.sort(order);
  let total = 0,
    matched = 0;
  const key = (b) =>
    b.category === "Personal" ? b.label.trim().toLowerCase() : b.category;
  const planned = plans.sort(order).map((b) => {
    let cursor = b.start,
      hit = 0;
    for (const a of actual) {
      if (key(a) !== key(b) || a.category !== b.category) continue;
      const end = Math.min(b.end, a.end);
      hit += Math.max(0, end - Math.max(cursor, a.start));
      cursor = Math.max(cursor, end);
    }
    total += b.end - b.start;
    matched += hit;
    return { ...b, hit };
  });
  return { planned, actual, total, matched };
}
