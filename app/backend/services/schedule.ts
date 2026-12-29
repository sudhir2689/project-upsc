export function timeEnabled() {
  return Boolean(
    process.env.TIME_SYNC_TOKEN?.length >= 32 &&
    /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(
      process.env.TIME_SCRIPT_URL,
    ),
  );
}
export async function readClasses() {
  const response = await fetch(process.env.TIME_SCRIPT_URL, {
    method: "POST",
    body: process.env.TIME_SYNC_TOKEN,
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw Error("Schedule unavailable");
  const rows = await response.json();
  if (!Array.isArray(rows) || rows.length > 3000)
    throw Error("Invalid schedule");
  return rows.map(({ date, minute, topic }) => {
    if (
      typeof date !== "string" ||
      !/^\d{4}-\d\d-\d\d$/.test(date) ||
      new Date(date + "T00:00Z").toISOString().slice(0, 10) !== date ||
      !Number.isInteger(minute) ||
      minute < 0 ||
      minute >= 1440 ||
      typeof topic !== "string" ||
      !topic.trim() ||
      topic.length > 300
    )
      throw Error("Invalid class");
    return { date, minute, topic };
  });
}
