export function validateState(s) {
  const fail = () => {
      throw new Error("Invalid study data");
    },
    arr = (x, max) => Array.isArray(x) && x.length <= max,
    str = (x, max = 200) => typeof x === "string" && x.length <= max,
    day = (x) =>
      typeof x === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(x) &&
      Number.isFinite(Date.parse(x + "T00:00:00Z")) &&
      new Date(x + "T00:00:00Z").toISOString().slice(0, 10) === x,
    num = (x, min, max) => Number.isInteger(x) && x >= min && x <= max,
    slots = (x) => arr(x, 7) && x.length === 7 && x.every((v) => num(v, 0, 10)),
    cat = (x) => ["UPSC", "CAT", "Other", ...(s.disciplines ?? [])].includes(x),
    part = (p) =>
      p &&
      day(p.date) &&
      num(p.seconds, 0, 86400) &&
      (p.start === undefined || num(p.start, 0, 86400 - p.seconds));
  if (
    !s ||
    (s.courseMode !== undefined && typeof s.courseMode !== "boolean") ||
    s.schema !== 1 ||
    (s.catSyllabusSeeded !== undefined &&
      typeof s.catSyllabusSeeded !== "boolean") ||
    !arr(s.subjects, 300) ||
    !arr(s.sessions, 20000) ||
    !arr(s.tasks, 10000) ||
    !arr(s.mocks, 10000) ||
    !s.settings
  )
    fail();
  const ids = new Set();
  const id = (x) => {
    if (!str(x, 80) || !x || ids.has(x)) fail();
    ids.add(x);
  };
  const lectures = new Set<string>();
  for (const x of s.subjects) {
    id(x.id);
    if (
      !str(x.name) ||
      !x.name ||
      !["GS", "Optional", "CAT"].includes(x.group) ||
      !arr(x.items, 10000)
    )
      fail();
    for (const l of x.items) {
      id(l.id);
      lectures.add(l.id);
      if (
        (l.notes !== undefined && typeof l.notes !== "boolean") ||
        (l.pyq !== undefined && typeof l.pyq !== "boolean") ||
        (l.reviews !== undefined && !num(l.reviews, 0, 3)) ||
        !str(l.title) ||
        !l.title ||
        typeof l.done !== "boolean" ||
        !(l.date === null || day(l.date))
      )
        fail();
    }
  }
  if (!arr(s.lectureAssignments ?? [], 30000)) fail();
  for (const row of s.lectureAssignments ?? []) {
    if (!row || !day(row.date) || !lectures.delete(row.lectureId)) fail();
  }
  const names = s.disciplines ?? [];
  if (
    !arr(names, 200) ||
    names.some((n) => !validName(n)) ||
    new Set(names.map((n) => n.toLowerCase())).size !== names.length
  )
    fail();
  for (const c of [s.catPlan, s.sociologyPlan])
    if (
      c &&
      (!day(c.start) ||
        !slots(c.base) ||
        !num(c.minutes, 1, 1440) ||
        c.base.some((v) => v * c.minutes > 1440))
    )
      fail();
  if (!arr(s.blocks ?? [], 20000)) fail();
  for (const b of s.blocks ?? []) {
    id(b.id);
    if (
      !day(b.date) ||
      !num(b.start, 0, 86399) ||
      !num(b.end, b.start + 1, 86400) ||
      typeof b.plan !== "boolean" ||
      !(b.category === "Personal" || cat(b.category)) ||
      !str(b.label, 300)
    )
      fail();
  }
  for (const x of s.sessions) {
    id(x.id);
    if (
      !cat(x.category) ||
      !day(x.date) ||
      !num(x.seconds, 1, 604800) ||
      !str(x.label, 300) ||
      (x.parts !== undefined &&
        (!arr(x.parts, 100) ||
          !x.parts.every(part) ||
          x.parts.reduce((a, p) => a + p.seconds, 0) !== x.seconds))
    )
      fail();
  }
  for (const x of s.tasks) {
    id(x.id);
    if (
      !str(x.title, 300) ||
      !x.title ||
      !cat(x.category) ||
      !day(x.date) ||
      typeof x.done !== "boolean"
    )
      fail();
  }
  for (const x of s.mocks) {
    id(x.id);
    if (!arr(x.practice ?? [], 2000)) fail();
    for (const r of x.practice ?? []) {
      id(r.id);
      if (
        (x.exam && x.exam !== "CAT") ||
        !["Quant", "VARC", "DILR"].includes(r.section) ||
        (x.section && r.section !== x.section) ||
        !str(r.topic, 100) ||
        !r.topic ||
        !num(r.attempts, 1, 500) ||
        !num(r.correct, 0, r.attempts) ||
        !num(r.minutes, 0, 1440) ||
        !str(r.error, 500) ||
        typeof r.done !== "boolean"
      )
        fail();
    }
    if (x.exam !== undefined) {
      if (
        !["CAT", "Prelims", "Mains"].includes(x.exam) ||
        !str(x.section, 100) ||
        !day(x.date) ||
        !str(x.name) ||
        !Number.isFinite(x.score) ||
        !Number.isFinite(x.max) ||
        x.max <= 0 ||
        x.score > x.max
      )
        fail();
      continue;
    }
    if (
      !str(x.name) ||
      !day(x.date) ||
      !["quant", "varc", "dilr"].every(
        (k) =>
          typeof x[k] === "number" &&
          Number.isFinite(x[k]) &&
          Math.abs(x[k]) <= 1000,
      ) ||
      typeof x.percentile !== "number" ||
      x.percentile < 0 ||
      x.percentile > 100
    )
      fail();
  }
  const q = s.settings;
  if (
    (q.weeklyFrom !== undefined && !day(q.weeklyFrom)) ||
    !day(q.start) ||
    !day(q.target) ||
    !num(q.minutes, 1, 1440) ||
    !num(q.streakMinutes, 1, 1440) ||
    !num(q.dailyHours, 1, 24) ||
    !slots(q.base) ||
    !arr(q.phases, 100) ||
    !arr(q.overrides, 1000) ||
    !(q.catDate === "" || day(q.catDate)) ||
    !(q.upscDate === "" || day(q.upscDate)) ||
    typeof q.percentile !== "number" ||
    q.percentile < 0 ||
    q.percentile > 100 ||
    !num(q.score, 0, 1000)
  )
    fail();
  for (const k of ["wake", "sleep", "coachingStart", "coachingEnd"])
    if (
      q[k] !== undefined &&
      !(typeof q[k] === "string" && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(q[k]))
    )
      fail();
  for (const p of q.phases) {
    id(p.id);
    if (!day(p.start) || !day(p.end) || p.end < p.start || !slots(p.slots))
      fail();
  }
  for (const p of q.overrides) {
    if (!day(p.date) || !num(p.slots, 0, 10)) fail();
  }
  if (s.timer !== null) {
    const t = s.timer;
    if (
      !t ||
      !cat(t.category) ||
      !str(t.label, 300) ||
      !arr(t.parts, 100) ||
      !t.parts.every(part) ||
      !(t.runningSince === null || num(t.runningSince, 0, Date.now() + 60000))
    )
      fail();
  }
  return s;
}
export function validName(n) {
  return (
    typeof n === "string" &&
    n.length <= 60 &&
    n.trim() === n &&
    !!n &&
    !(n in Object.prototype) &&
    !/^(all|other|others|total|personal|cat|upsc)$/i.test(n)
  );
}
