import type { Assignment } from "../shared/utils/lecturePlans";
import { dateKey } from "../shared/utils/dates";
import { seed } from "../shared/models/syllabus";
export const today = () => dateKey(),
  KEY = "project2028.local.v1",
  DRAFT = "project2028.cloud-draft.v1";
export const store = {
  state: seed() as WorkspaceState,
  mode: "loading",
  rev: 0,
  dirty: false,
  saving: false,
  locked: false,
  oldDraft: false,
  group: "GS",
  month: today().slice(0, 7),
  selected: today(),
  logFilter: "All",
  openSubjects: new Set(),
  modalCallback: null,
  toastTimeout: undefined,
  forecastCache: null,
  timeEnabled: false,
  timeLoading: false,
  timeError: false,
  classes: [],
  routineDay: today(),
};
type InitialState = ReturnType<typeof seed>;
type WorkspaceState = InitialState & {
  lectureAssignments?: Assignment[];
  settings: InitialState["settings"] & { weeklyFrom?: string };
  courseMode?: boolean;
  disciplines?: string[];
  blocks?: Array<{
    id: string;
    date: string;
    category: string;
    label: string;
    start: number;
    end: number;
    plan: boolean;
  }>;
  sociologyPlan?: { minutes: number; start: string; base: number[] };
  catPlan?: { minutes: number; start: string; base: number[] };
};
