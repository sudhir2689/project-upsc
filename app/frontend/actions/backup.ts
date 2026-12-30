import { store, today, DRAFT } from "../store";
import { sync, mutate } from "../services/workspace";
import { render } from "../router";
import { $, toast, download } from "../utils/ui";
import { upgradeCatSyllabus } from "../../shared/models/syllabus";
export function backupAction(a: string, id: string): boolean {
  switch (a) {
    case "export":
      download(
        "project-2028-" + today() + ".backup.json",
        JSON.stringify(store.state, null, 2),
        "application/json",
      );
      break;
    case "clear-draft":
      if (
        store.oldDraft &&
        confirm(
          "Have you exported the old unsynced draft? Continue with server data and remove the draft from this browser?",
        )
      ) {
        localStorage.removeItem(DRAFT);
        localStorage.removeItem(DRAFT + ".locked");
        store.oldDraft = false;
        store.locked = false;
        if (store.state.catSyllabusSeeded !== true)
          mutate((s) => upgradeCatSyllabus(s));
        else render();
      }
      break;
    case "draft-export": {
      const d = localStorage.getItem(DRAFT);
      if (d)
        download("project-2028-unsynced.backup.json", d, "application/json");
      else toast("No unsynced draft found.");
      break;
    }
    case "import":
      $<HTMLInputElement>("#importfile").click();
      break;
    case "csv": {
      const q = (v) =>
        '"' +
        String(v)
          .replaceAll('"', '""')
          .replace(/^([=+\-@])/, "'$1") +
        '"';
      download(
        "project-2028-study-logs.csv",
        "Date,Category,Activity,Seconds\n" +
          store.state.sessions
            .map((s) =>
              [s.date, s.category, s.label, s.seconds].map(q).join(","),
            )
            .join("\n"),
        "text/csv",
      );
      break;
    }
    case "retry":
      if (store.locked)
        toast(
          "Export the draft, then reload to retrieve the latest cloud version. Restore only after reviewing differences.",
        );
      else void sync();
      break;
    default:
      return false;
  }
  return true;
}
