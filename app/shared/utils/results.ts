export function results(s, cat) {
  const list = s.mocks
    .filter((x) => ((x.exam ?? "CAT") === "CAT") === cat)
    .map((x) =>
      x.exam
        ? x
        : {
            ...x,
            exam: "CAT",
            section: "",
            score: x.quant + x.varc + x.dilr,
            max: null,
          },
    );
  const last = new Map();
  return list
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((x) => {
      const key = JSON.stringify([x.exam, x.section.toLowerCase(), !!x.max]);
      const score = x.max ? (100 * x.score) / x.max : x.score;
      const delta = last.has(key) ? score - last.get(key) : null;
      last.set(key, score);
      return { ...x, delta };
    })
    .reverse();
}
