import { createHmac, createHash, timingSafeEqual } from "node:crypto";
export const SESSION_SECONDS = 90 * 86400;
export const MIN_PASSWORD_LENGTH = 8;
export const equal = (a, b) =>
  timingSafeEqual(
    createHash("sha256").update(String(a)).digest(),
    createHash("sha256").update(String(b)).digest(),
  );
export const sign = (exp) =>
  createHmac("sha256", process.env.SESSION_SECRET)
    .update(
      String(exp) +
        ":" +
        createHash("sha256").update(process.env.APP_PASSWORD).digest("hex"),
    )
    .digest("hex");
export const secureCookie = (token, max) =>
  "p28_session=" +
  token +
  "; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=" +
  max;
export const authenticated = (e) => {
  const match = (e.headers.cookie || "").match(/(?:^|;\s*)p28_session=([^;]+)/);
  if (!match) return false;
  const [exp, sig] = match[1].split(".");
  return (
    Number(exp) > Date.now() &&
    Number(exp) <= Date.now() + SESSION_SECONDS * 1000 &&
    equal(sig, sign(exp))
  );
};
