import { handler } from "../app/backend/index.js";

export default {
  async fetch(request: Request): Promise<Response> {
    const headers = Object.fromEntries(request.headers);
    headers.host = new URL(request.url).host;
    const result = await handler({
      httpMethod: request.method,
      headers,
      body: request.body ? await request.text() : undefined,
    });
    return new Response(result.body, {
      status: result.statusCode,
      headers: result.headers,
    });
  },
};
