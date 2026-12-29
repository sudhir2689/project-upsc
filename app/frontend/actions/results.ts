import { store } from "../store";
import { mutate } from "../services/workspace";
import { scoreDialog, mockDialog } from "../components/results";
export function resultsAction(a: string, id: string): boolean {
  switch (a) {
    case "upsc-test":
      scoreDialog(false, false);
      break;
    case "sectional":
      scoreDialog(id === "CAT", true);
      break;
    case "mock-new":
      mockDialog();
      break;
    case "mock-edit": {
      const x = store.state.mocks.find((x) => x.id === id);
      if (x.exam) scoreDialog(x.exam === "CAT", !!x.section, x);
      else mockDialog(x);
      break;
    }
    case "mock-delete":
      if (confirm("Delete this mock result?"))
        mutate((s) => (s.mocks = s.mocks.filter((x) => x.id !== id)));
      break;
    default:
      return false;
  }
  return true;
}
