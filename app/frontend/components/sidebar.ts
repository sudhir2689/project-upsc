import {
  House,
  BookOpen,
  Target,
  CalendarDays,
  ListChecks,
  ChartColumn,
  NotebookPen,
  Settings,
  PanelLeft,
  GraduationCap,
  Ellipsis,
} from "lucide";
import { path } from "../navigation";
import { $ } from "../utils/ui";
export function icon(nodes: typeof House) {
  return (
    '<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
    nodes
      .map(
        ([tag, attrs]) =>
          "<" +
          tag +
          " " +
          Object.entries(attrs)
            .map(([k, v]) => k + '="' + v + '"')
            .join(" ") +
          "/>",
      )
      .join("") +
    "</svg>"
  );
}
const links: [string, string, typeof House][] = [
  ["dashboard", "Today", House],
  ["calendar", "Calendar", CalendarDays],
  ["routine", "Routine", ListChecks],
  ["courses", "Courses", GraduationCap],
  ["upsc", "UPSC", BookOpen],
  ["cat", "CAT", Target],
  ["analytics", "Analytics", ChartColumn],
  ["study-logs", "Study logs", NotebookPen],
  ["settings", "Settings", Settings],
];
export function sidebar() {
  const slim = localStorage.getItem("forest.slim") === "1";
  $("#nav").setAttribute("class", slim ? "slim" : "");
  return (
    '<button class="collapse" data-action="collapse" aria-label="Toggle sidebar" aria-expanded="' +
    !slim +
    '">' +
    icon(PanelLeft) +
    "<span>Collapse</span></button>" +
    links
      .map(
        ([key, label, g], i) =>
          '<button title="' +
          label +
          '" aria-label="' +
          label +
          '" data-page="' +
          key +
          '" class="' +
          (i >= 4 ? "extra " : "") +
          (path() === key ? "active" : "") +
          '">' +
          icon(g) +
          "<span>" +
          label +
          "</span></button>",
      )
      .join("") +
    '<button class="more" data-action="more" aria-expanded="false">' +
    icon(Ellipsis) +
    "More</button>"
  );
}
