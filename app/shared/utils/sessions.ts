import { dateKey, addDays, daysBetween } from "./dates";
export function splitSession(session) {
  if (Array.isArray(session.parts)) return session.parts;
  return [{ date: session.date, seconds: session.seconds }];
}
export function splitInterval(start, end) {
  const result = [];
  let t = start;
  while (t < end) {
    const d = dateKey(t),
      midnight = Date.parse(addDays(d, 1) + "T00:00:00+05:30"),
      stop = Math.min(end, midnight);
    result.push({
      date: d,
      seconds:
        Math.floor((stop - start) / 1000) - Math.floor((t - start) / 1000),
    });
    t = stop;
  }
  return result;
}
export function scopedTimer(timer, category = "") {
  return !category || timer?.category === category ? timer : null;
}
export function timerSeconds(timer, now = Date.now()) {
  if (!timer) return 0;
  return (
    timer.parts.reduce((a, x) => a + x.seconds, 0) +
    (timer.runningSince
      ? Math.max(0, Math.floor((now - timer.runningSince) / 1000))
      : 0)
  );
}
export function stopSegment(timer, now = Date.now()) {
  if (timer.runningSince) {
    let start = Math.floor(
      (timer.runningSince -
        Date.parse(dateKey(timer.runningSince) + "T00:00:00+05:30")) /
        1000,
    );
    for (const p of splitInterval(timer.runningSince, now)) {
      if (p.seconds) timer.parts.push({ ...p, start });
      start = 0;
    }
    timer.runningSince = null;
  }
  return timer;
}
export function dailyTotals(state) {
  const out: Record<string, Record<string, number>> = {};
  for (const s of state.sessions) {
    for (const p of splitSession(s)) {
      const x = (out[p.date] ??= { UPSC: 0, CAT: 0, Other: 0, total: 0 });
      x[s.category] = (x[s.category] ?? 0) + p.seconds;
      x.total += p.seconds;
    }
  }
  return out;
}
export function streaks(state, now = dateKey()) {
  const totals = dailyTotals(state),
    limit = state.settings.streakMinutes * 60,
    keys = Object.keys(totals)
      .filter((d) => totals[d].total >= limit && d <= now)
      .sort();
  let longest = 0,
    run = 0,
    prev = "";
  for (const d of keys) {
    run = prev && daysBetween(prev, d) === 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = d;
  }
  let d = now;
  if ((totals[d]?.total || 0) < limit) d = addDays(d, -1);
  let current = 0;
  while ((totals[d]?.total || 0) >= limit) {
    current++;
    d = addDays(d, -1);
  }
  return { current, longest };
}
export const sumSessions = (state, category?: string) =>
  state.sessions
    .filter((s) => !category || s.category === category)
    .reduce((a, s) => a + s.seconds, 0);
