import {
  authenticated,
  equal,
  SESSION_SECONDS,
  secureCookie,
  sign,
} from "../utils/auth.js";
import { response } from "../utils/http.js";
import { timeEnabled, readClasses } from "../services/schedule.js";
export async function session(event, body) {
  if (body.action === "time-list") {
    if (!authenticated(event))
      return response(401, { error: "Sign in required" });
    if (!timeEnabled()) return response(200, { classes: [] });
    try {
      return response(200, { classes: await readClasses() });
    } catch {
      return response(502, {
        error:
          "TIME schedule unavailable. Check Apps Script deployment and token.",
      });
    }
  }
  if (body.action === "login") {
    if (!equal(body.password || "", process.env.APP_PASSWORD)) {
      await new Promise((r) => setTimeout(r, 600));
      return response(401, { error: "Invalid password" });
    }
    const exp = Date.now() + SESSION_SECONDS * 1000;
    return response(
      200,
      { ok: true },
      { "Set-Cookie": secureCookie(exp + "." + sign(exp), SESSION_SECONDS) },
    );
  }
  if (body.action === "logout")
    return response(200, { ok: true }, { "Set-Cookie": secureCookie("", 0) });
  return response(400, { error: "Unknown action" });
}
