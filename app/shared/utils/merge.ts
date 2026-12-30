// Three-way merge independent fields and records. Competing edits fail closed.
export function reconcile(
  base: unknown,
  local: unknown,
  remote: unknown,
  key = "",
): unknown {
  const same = (a: unknown, b: unknown) =>
    JSON.stringify(a) === JSON.stringify(b);
  if (same(local, remote) || same(local, base)) return remote;
  if (same(remote, base)) return local;
  const values = [base, local, remote];
  if (
    key !== "timer" &&
    values.every((v) => v && typeof v === "object" && !Array.isArray(v))
  ) {
    const [b, l, r] = values as Record<string, unknown>[];
    return Object.fromEntries(
      [...new Set([...Object.keys(r), ...Object.keys(l), ...Object.keys(b)])]
        .map((k) => [k, reconcile(b[k], l[k], r[k], k)])
        .filter(([, v]) => v !== undefined),
    );
  }
  if (
    [
      "tasks",
      "sessions",
      "mocks",
      "blocks",
      "subjects",
      "items",
      "lectureAssignments",
      "practice",
    ].includes(key) &&
    Array.isArray(local) &&
    Array.isArray(remote) &&
    (base === undefined || Array.isArray(base))
  ) {
    const [b, l, r] = [base ?? [], local, remote].map(
      (rows) =>
        new Map(
          (rows as Record<string, string>[]).map((x) => [
            x.id ?? x.lectureId,
            x,
          ]),
        ),
    );
    const order = (m: typeof b) =>
      [...m.keys()].filter((id) => b.has(id) && l.has(id) && r.has(id));
    const ids = reconcile(order(b), order(l), order(r)) as string[];
    const preferred = same(ids, order(r)) ? r : l;
    return [...new Set([...preferred.keys(), ...l.keys(), ...r.keys()])]
      .map((id) => reconcile(b.get(id), l.get(id), r.get(id)))
      .filter(Boolean);
  }
  throw Error("Conflicting changes to " + key);
}
