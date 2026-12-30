import mongoose from "mongoose";
import { connect } from "../services/database.js";
const attempts: mongoose.Model<{
  _id?: string;
  hits?: number;
  expires?: Date;
}> =
  mongoose.models.LoginWindow ??
  mongoose.model(
    "LoginWindow",
    new mongoose.Schema({
      _id: String,
      hits: Number,
      expires: { type: Date, expires: 0 },
    }),
  );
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
    try {
      await connect();
      const windowMs = 10 * 60 * 1000;
      const client =
        event.headers["x-vercel-forwarded-for"] ??
        event.headers["x-real-ip"] ??
        "owner";
      const row = await attempts
        .findOneAndUpdate(
          { _id: sign(client) + "-" + Math.floor(Date.now() / windowMs) },
          {
            $inc: { hits: 1 },
            $setOnInsert: { expires: new Date(Date.now() + windowMs) },
          },
          { upsert: true, new: true },
        )
        .lean();
      if (row.hits > 8)
        return response(
          429,
          { error: "Too many attempts. Try again in ten minutes." },
          { "Retry-After": "600" },
        );
    } catch {
      return response(503, { error: "Sign-in temporarily unavailable" });
    }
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
