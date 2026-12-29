import { store, today } from "../store";
import { mutate } from "../services/workspace";
import { render } from "../router";
import { field } from "../utils/ui";
import { blockDialog } from "../pages/routine";
import { sessionDialog } from "../components/logs";
import { addDays, uid } from "../../shared/utils/dates";
import { modal } from "../components/modal";
export function routineAction(a: string, id: string): boolean {
  switch (a) {
    case "calendar-routine":
      store.routineDay = store.selected;
      location.hash = "routine";
      break;
    case "routine-day":
      store.routineDay = +id ? addDays(store.routineDay, +id) : today();
      render();
      break;
    case "routine-date":
      modal(
        "View routine",
        field("Day", "date", store.routineDay, "date", "required"),
        (d) => {
          store.routineDay = d.date;
          render();
        },
        "View",
      );
      break;
    case "copy-day":
      modal(
        "Copy plan",
        field(
          "Copy from",
          "date",
          addDays(store.routineDay, -1),
          "date",
          "required",
        ),
        (d) => {
          const rows = (store.state.blocks ?? []).filter(
            (b) => b.plan && b.date === d.date,
          );
          if (!rows.length) throw new Error("No plan on that day.");
          if (
            store.state.blocks.some(
              (b) => b.plan && b.date === store.routineDay,
            ) &&
            !confirm("Replace this day’s plan?")
          )
            return false;
          mutate(
            (s) =>
              (s.blocks = s.blocks
                .filter((b) => !b.plan || b.date !== store.routineDay)
                .concat(
                  rows.map((b) => ({
                    ...b,
                    date: store.routineDay,
                    id: uid(),
                  })),
                )),
          );
        },
      );
      break;
    case "routine-log": {
      const x = store.state.sessions.find((s) => s.id === id);
      if (x.parts.length === 1)
        blockDialog(false, {
          ...x,
          start: x.parts[0].start,
          end: x.parts[0].start + x.seconds,
          session: id,
        });
      else sessionDialog(x);
      break;
    }
    case "block":
      blockDialog(id === "plan");
      break;
    case "block-edit": {
      const b = store.state.blocks.find((b) => b.id === id);
      blockDialog(b.plan, b);
      break;
    }
    case "block-delete":
      if (confirm("Delete this activity?"))
        mutate((s) => (s.blocks = s.blocks.filter((b) => b.id !== id)));
      break;
    default:
      return false;
  }
  return true;
}
