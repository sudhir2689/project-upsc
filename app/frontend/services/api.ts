export async function api(method = "GET", data?: unknown) {
  const r = await fetch("/.netlify/functions/state", {
    method,
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    ...(data ? { body: JSON.stringify(data) } : {}),
  });
  let x;
  try {
    x = await r.json();
  } catch {
    throw Object.assign(new Error("Cloud API unavailable"), {
      status: r.status,
    });
  }
  if (!r.ok)
    throw Object.assign(new Error(x.error || "Cloud request failed"), {
      status: r.status,
    });
  return x;
}
