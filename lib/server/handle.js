import { connection, NextResponse } from "next/server";
import { clearSession, getSessionUser } from "./session.js";
import { HttpError } from "./validate.js";

const MAX_BODY = 100 * 1024;

export function json(data, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

async function readBody(request) {
  if (!request.headers.get("content-type")?.includes("application/json"))
    return {};
  if (Number(request.headers.get("content-length")) > MAX_BODY)
    throw new HttpError(413, "Request is too large.");
  const text = await request.text();
  if (text.length > MAX_BODY) throw new HttpError(413, "Request is too large.");
  if (!text) return {};
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    throw new HttpError(400, "Invalid JSON.");
  }
  return body && typeof body === "object" ? body : {};
}

function errorResponse(error) {
  if (error?.code === 11000)
    return json({ message: "This email is already in use." }, 409);
  if (!(error instanceof HttpError)) {
    console.error(error);
    return json({ message: "Something went wrong." }, 500);
  }
  return json({ message: error.message }, error.status);
}

// Wraps a controller as a Route Handler: auth, role check, body parsing, errors.
export function handle(controller, { auth = true, role } = {}) {
  return async (request, context) => {
    // Outside the try block: it aborts build-time prerendering by throwing.
    await connection();

    let user = null;
    if (auth) {
      try {
        user = await getSessionUser(request);
      } catch (error) {
        const response = errorResponse(error);
        // proxy.js treats the cookie as "signed in", so a dead one would
        // bounce between /login and /dashboard.
        if (error.status === 401) clearSession(response);
        return response;
      }
    }

    try {
      if (role && user?.role !== role) throw new HttpError(403, "Forbidden.");
      return await controller({
        request,
        user,
        params: (await context.params) || {},
        query: Object.fromEntries(request.nextUrl.searchParams),
        body: ["GET", "HEAD"].includes(request.method)
          ? {}
          : await readBody(request),
      });
    } catch (error) {
      return errorResponse(error);
    }
  };
}
