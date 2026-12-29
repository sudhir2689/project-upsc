import { uid } from "../utils/dates.js";
export const progress = (subjects) => {
  const total = subjects.reduce((a, s) => a + s.items.length, 0),
    done = subjects.reduce(
      (a, s) => a + s.items.filter((x) => x.done).length,
      0,
    );
  return {
    total,
    done,
    left: total - done,
    pct: total ? (done / total) * 100 : 0,
  };
};
export const makeSubject = (name, group, count = 0, completed = 0) => ({
  id: uid(),
  name,
  group,
  items: Array.from({ length: count }, (_, i) => ({
    id: uid(),
    title: "Lecture " + (i + 1),
    done: i < completed,
    date: null,
  })),
});
export const CAT_SYLLABUS: [string, number][] = [
  ["Quantitative Aptitude", 90],
  ["LRDI", 50],
  ["VARC", 50],
];
export function upgradeCatSyllabus(state) {
  if (state.catSyllabusSeeded === true) return false;
  for (const subject of state.subjects.filter((s) => s.group === "CAT")) {
    const name = subject.name === "DILR" ? "LRDI" : subject.name;
    const entry = CAT_SYLLABUS.find(([n]) => n === name);
    if (!entry) continue;
    if (subject.name === "DILR") subject.name = "LRDI";
    if (subject.items.length === 0)
      subject.items = makeSubject(name, "CAT", entry[1]).items;
  }
  state.catSyllabusSeeded = true;
  return true;
}
export function seed() {
  const rows: [string, number, number][] = [
    ["Economy", 65, 0],
    ["Polity", 51, 0],
    ["Governance", 15, 0],
    ["Ancient, Medieval & Art and Culture", 35, 16],
    ["Modern History", 35, 0],
    ["Post-Independence India", 8, 0],
    ["World History", 21, 0],
    ["Geography", 44, 30],
    ["Mapping", 11, 0],
    ["Environment", 26, 0],
    ["Disaster Management", 5, 0],
    ["Science and Technology", 30, 0],
    ["Indian Society", 9, 0],
    ["International Relations", 22, 0],
    ["Internal Security", 10, 0],
    ["Ethics", 17, 0],
  ];
  return {
    schema: 1,
    catSyllabusSeeded: true,
    subjects: [
      ...rows.map(([n, t, c]) => makeSubject(n, "GS", t, c)),
      makeSubject("Sociology Paper 1", "Optional"),
      makeSubject("Sociology Paper 2", "Optional"),
      ...CAT_SYLLABUS.map(([n, t]) => makeSubject(n, "CAT", t)),
    ],
    sessions: [],
    tasks: [],
    mocks: [],
    timer: null,
    settings: {
      start: "2027-01-01",
      target: "2027-12-31",
      minutes: 150,
      catDate: "",
      upscDate: "",
      percentile: 99.8,
      score: 120,
      streakMinutes: 30,
      dailyHours: 6,
      wake: "07:30",
      sleep: "00:00",
      coachingStart: "17:00",
      coachingEnd: "20:00",
      base: [1, 1, 0, 1, 1, 3, 0],
      phases: [
        {
          id: uid(),
          start: "2027-01-01",
          end: "2027-02-28",
          slots: [2, 2, 0, 2, 2, 3, 0],
        },
        {
          id: uid(),
          start: "2027-03-01",
          end: "2027-08-31",
          slots: [1, 1, 0, 1, 1, 3, 0],
        },
        {
          id: uid(),
          start: "2027-09-01",
          end: "2027-09-30",
          slots: [1, 1, 0, 1, 0, 3, 0],
        },
        {
          id: uid(),
          start: "2027-10-01",
          end: "2027-10-31",
          slots: [1, 0, 0, 1, 0, 2, 0],
        },
        {
          id: uid(),
          start: "2027-11-01",
          end: "2027-11-30",
          slots: [0, 0, 0, 0, 0, 1, 0],
        },
        {
          id: uid(),
          start: "2027-12-01",
          end: "2027-12-31",
          slots: [2, 2, 0, 2, 2, 3, 0],
        },
      ],
      overrides: [],
    },
  };
}
