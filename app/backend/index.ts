import { session } from "./controllers/session.js";
import { workspace } from "./controllers/workspace.js";
import { MIN_PASSWORD_LENGTH, authenticated } from "./utils/auth.js";
import { response } from "./utils/http.js";
export async function handler(event: {
  httpMethod: string;
  headers: Record<string, string>;
  body?: string;
}) {
  if (
    !process.env.MONGODB_URI ||
    !process.env.APP_PASSWORD ||
    process.env.APP_PASSWORD.length < MIN_PASSWORD_LENGTH ||
    !process.env.SESSION_SECRET ||
    process.env.SESSION_SECRET.length < 32
  )
    return response(503, {
      error: "Cloud credentials have not been configured securely",
    });
  const method = event.httpMethod;
  if (!["GET", "POST", "PUT"].includes(method))
    return response(405, { error: "Method not allowed" });
  if (method !== "GET") {
    const origin = event.headers.origin;
    if (origin) {
      try {
        if (new URL(origin).host !== event.headers.host)
          return response(403, { error: "Origin forbidden" });
      } catch {
        return response(403, { error: "Origin forbidden" });
      }
    }
    if (!event.headers["content-type"]?.startsWith("application/json"))
      return response(415, { error: "JSON required" });
  }
  let body;
  try {
    if ((event.body?.length || 0) > 4 * 1024 * 1024)
      return response(413, { error: "Workspace exceeds size limit" });
    body = event.body ? JSON.parse(event.body) : {};
  } catch {
    return response(400, { error: "Invalid JSON" });
  }
  if (method === "POST") return session(event, body);
  if (!authenticated(event))
    return response(401, { error: "Sign in required" });
  return workspace(method, body);
}
