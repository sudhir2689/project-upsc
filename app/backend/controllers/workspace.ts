import { response } from "../utils/http.js";
import { timeEnabled } from "../services/schedule.js";
import { connect, Workspace, KEY } from "../services/database.js";
import { seed } from "../../shared/models/syllabus.js";
import { validateState } from "../../shared/models/validation.js";
export async function workspace(method: string, body) {
  try {
    await connect();
    if (method === "GET") {
      let doc = await Workspace.findById(KEY).lean();
      if (!doc) {
        try {
          doc = await Workspace.create({
            _id: KEY,
            revision: 0,
            state: seed(),
          });
        } catch (e) {
          if (e.code !== 11000) throw e;
          doc = await Workspace.findById(KEY).lean();
        }
      }
      return response(200, {
        state: doc.state,
        revision: doc.revision,
        timeEnabled: timeEnabled(),
      });
    }
    if (!Number.isInteger(body.revision) || body.revision < 0)
      return response(400, { error: "Invalid revision" });
    try {
      validateState(body.state);
    } catch {
      return response(400, { error: "Invalid study data" });
    }
    const doc = await Workspace.findOneAndUpdate(
      { _id: KEY, revision: body.revision },
      { $set: { state: body.state }, $inc: { revision: 1 } },
      { new: true },
    ).lean();
    if (!doc)
      return response(409, {
        error:
          "Workspace changed on another device. Export local edits before reloading.",
      });
    return response(200, { revision: doc.revision });
  } catch (e) {
    console.error("Database operation failed:", e.name);
    return response(503, {
      error: "Database unavailable; check Atlas connection and access settings",
    });
  }
}
