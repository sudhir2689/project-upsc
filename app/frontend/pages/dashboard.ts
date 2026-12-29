import { progress } from "../../shared/models/syllabus";
import { gs } from "../services/workspace";
import { store } from "../store";
import { head, metric, pct } from "../utils/ui";
import { timerPanel } from "../components/timer";
export function dashboard() {
  const p = progress(gs()),
    c = progress(store.state.subjects.filter((x) => x.group === "CAT"));
  return (
    head(
      "Your study workspace",
      "CAT 2027 • UPSC CSE 2028 · Sociology optional",
    ) +
    '<div class="grid metrics">' +
    metric(
      "UPSC completion",
      pct(p.pct),
      p.done + " / " + p.total + " GS lectures",
    ) +
    metric(
      "CAT completion",
      pct(c.pct),
      c.done + " / " + c.total + " lectures",
    ) +
    metric("UPSC remaining lectures", p.left, "General Studies") +
    metric("CAT remaining lectures", c.left, "Quant · LRDI · VARC") +
    '</div><div class="overview-timer">' +
    timerPanel() +
    "</div>"
  );
}
