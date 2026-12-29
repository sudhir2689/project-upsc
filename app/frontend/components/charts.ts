import { dailyTotals } from "../../shared/utils/sessions";
import {
  addDays,
  hms,
  hours,
  pretty,
  DAYS,
  weekday,
  daysBetween,
} from "../../shared/utils/dates";
import { today, store } from "../store";
import { tracked } from "./logs";
import { esc, bar, empty } from "../utils/ui";
import { progress } from "../../shared/models/syllabus";
export function weeklyChart(count = 7) {
  const totals = dailyTotals(store.state),
    days = Array.from({ length: count }, (_, i) =>
      addDays(today(), i - count + 1),
    );
  const max = Math.max(3600, ...days.map((d) => totals[d]?.total || 0));
  const series = tracked().map((name, i) => ({
    name,
    color:
      ["#96db72", "#429a63"][i] ?? "hsl(" + Math.round(i * 137.5) + " 58% 64%)",
  }));
  const columns = days.map((d) => {
    const v = totals[d] || {};
    const segments = series
      .map(
        ({ name, color }) =>
          '<span title="' +
          esc(name + " · " + hms(v[name])) +
          '" style="background:' +
          color +
          ";height:" +
          ((v[name] || 0) / max) * 100 +
          '%"></span>',
      )
      .join("");
    return (
      '<div class="chartcol"><small>' +
      hours(v.total || 0) +
      '</small><div class="charttrack" title="' +
      esc(pretty(d) + " · " + hms(v.total)) +
      '">' +
      segments +
      "</div><small>" +
      DAYS[weekday(d)] +
      "</small></div>"
    );
  });
  return (
    '<div class="chart">' +
    columns.join("") +
    '</div><div class="legend">' +
    series
      .map(
        ({ name, color }) =>
          '<span><i style="background:' +
          color +
          '"></i>' +
          esc(name) +
          "</span>",
      )
      .join("") +
    "</div>"
  );
}
export function subjectBars(subjects) {
  return (
    subjects
      .map((s) => {
        const p = progress([s]);
        return (
          '<div class="subjectrow"><span class="subjectname">' +
          esc(s.name) +
          "</span>" +
          bar(p.pct) +
          '<span class="number">' +
          p.done +
          "/" +
          p.total +
          "</span></div>"
        );
      })
      .join("") || empty("No subjects yet.")
  );
}
export let heatObserver;
export function heatmap() {
  return (
    '<div class="activity"></div><div class="legend heat-key">Less ' +
    [0, 1, 2, 3, 4, 5].map((l) => '<i class="level' + l + '"></i>').join("") +
    " More</div>"
  );
}
export function mountActivity() {
  heatObserver?.disconnect();
  if (typeof ResizeObserver === "undefined") return;
  const box = document.querySelector<HTMLElement>(".activity");
  if (!box) return;
  const totals = dailyTotals(store.state),
    year = store.month.slice(0, 4),
    start = year + "-01-01",
    end = year + "-12-31";
  const first = addDays(start, -weekday(start)),
    weeks = Math.floor(daysBetween(first, end) / 7) + 1;
  const selectedWeek = Math.floor(daysBetween(first, store.selected) / 7);
  let anchor = selectedWeek,
    count = 0,
    offset = 0;
  function draw() {
    offset = Math.max(
      0,
      Math.min(weeks - count, anchor - Math.floor(count / 2)),
    );
    const from = addDays(first, offset * 7),
      to = addDays(from, count * 7 - 1);
    const arrow = (step, label, disabled) =>
      '<button class="outline" data-step="' +
      step +
      '" aria-label="' +
      label +
      '" ' +
      (disabled ? "disabled" : "") +
      ">" +
      (step < 0 ? "‹" : "›") +
      "</button>";
    let labels = "",
      cells = "",
      last = -4;
    for (let i = 0; i < count * 7; i++) {
      const d = addDays(from, i),
        col = Math.floor(i / 7);
      if (d < start || d > end) {
        cells += "<span></span>";
        continue;
      }
      if (d.endsWith("-01") && col - last >= 3 && col < count - 1) {
        labels +=
          '<span style="grid-column:' +
          (col + 1) +
          ' / span 2">' +
          pretty(d).split(" ")[1].slice(0, 3) +
          "</span>";
        last = col;
      }
      const seconds = totals[d]?.total || 0,
        level = Math.min(5, Math.ceil(seconds / 7200));
      const label = pretty(d) + " · " + hms(seconds);
      cells +=
        '<button class="heatcell level' +
        level +
        '" data-action="heat-date" data-id="' +
        d +
        '" title="' +
        label +
        '" aria-label="' +
        label +
        '" ' +
        (d === store.selected ? 'aria-pressed="true"' : "") +
        "></button>";
    }
    box.style.setProperty("--weeks", String(count));
    box.innerHTML =
      '<div class="row heat-range">' +
      arrow(-1, "Earlier weeks", offset === 0) +
      '<span aria-live="polite">' +
      pretty(from < start ? start : from) +
      " – " +
      pretty(to > end ? end : to) +
      "</span>" +
      arrow(1, "Later weeks", offset + count === weeks) +
      '</div><div class="heat-months">' +
      labels +
      '</div><div class="heat">' +
      cells +
      "</div>";
  }
  box.addEventListener("click", (e) => {
    const step = Number((e.target as HTMLElement).dataset.step);
    if (!step) return;
    anchor = offset + step * count + Math.floor(count / 2);
    draw();
    (
      box.querySelector<HTMLButtonElement>(
        'button[data-step="' + step + '"]:enabled',
      ) || box.querySelector<HTMLButtonElement>("button[data-step]:enabled")
    )?.focus({ preventScroll: true });
  });
  heatObserver = new ResizeObserver(([entry]) => {
    const width = entry.contentRect.width;
    // Roomier touch targets on phones, denser weeks on larger screens.
    const pitch = Math.max(21, 82 - width / 10);
    const next = Math.min(weeks, Math.max(4, Math.floor(width / pitch)));
    if (count !== next) {
      if (count === weeks) anchor = selectedWeek;
      count = next;
      draw();
    }
  });
  heatObserver.observe(box);
}
