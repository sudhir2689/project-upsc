import { addDays } from "./dates";
export function coachingBlock({ date, minute, topic }) {
  const clock = (m) =>
    String(Math.floor(((m + 1440) % 1440) / 60)).padStart(2, "0") +
    ":" +
    String(m % 60).padStart(2, "0");
  const start = minute - 15,
    end = minute + 180;
  return {
    date,
    topic,
    minute,
    startDate: addDays(date, Math.floor(start / 1440)),
    endDate: addDays(date, Math.floor(end / 1440)),
    start: clock((start + 1440) % 1440),
    end: clock(end),
    scheduled: clock(minute),
  };
}
