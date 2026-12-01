import { connection, NextResponse } from "next/server";
import { ADMIN_ROLE } from "../domain.js";
import { connectDB } from "./db.js";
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
    return json({ message: error.keyPattern?.email ? "This email is already in use." : "That already exists. Please try again." }, 409);
  if (!(error instanceof HttpError)) {
    console.error(error);
    return json({ message: "Something went wrong." }, 500);
  }
  return json({ message: error.message, code: error.code }, error.status);
}

// Wraps a controller as a Route Handler: auth, admin check, body parsing, errors.
// `multipart` leaves the body unread for the controller. `beforePasswordChange`
// marks the few routes usable while a password change is still required.
export function handle(controller, { auth = true, admin = false, multipart = false, beforePasswordChange = false } = {}) {
  return async (request, context) => {
    // Outside the try block: it aborts build-time prerendering by throwing.
    await connection();

    const writes = !["GET", "HEAD"].includes(request.method);
    // Browsers label cross-site requests; a form upload needs no preflight.
    if (writes && ["cross-site", "same-site"].includes(request.headers.get("sec-fetch-site")))
      return json({ message: "Cross-site requests are not allowed." }, 403);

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
      if (user?.mustChangePassword && !beforePasswordChange)
        throw new HttpError(403, "Change your password to continue.", "PASSWORD_CHANGE_REQUIRED");
      if (admin && user?.role !== ADMIN_ROLE) throw new HttpError(403, "Forbidden.");
      if (auth) await connectDB();
      return await controller({
        request,
        user,
        params: (await context.params) || {},
        query: Object.fromEntries(request.nextUrl.searchParams),
        body: writes && !multipart ? await readBody(request) : {},
      });
    } catch (error) {
      return errorResponse(error);
    }
  };
}
