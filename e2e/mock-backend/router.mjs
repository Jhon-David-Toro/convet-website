import { compile, forbidden, HttpError, readBody, sendJson } from "./http.mjs";
import { seed } from "./seed.mjs";
import { userById } from "./views.mjs";
import { routes } from "./routes/index.mjs";

const COMPILED = routes.map((route) => ({ ...route, match: compile(route.path) }));

const TOKEN_PREFIX = "tok.";

/**
 * Finds the signed-in user from the `Bearer tok.<idUser>` header.
 *
 * @param req Node request.
 * @returns The user, or undefined.
 */
function currentUser(req) {
  const token = (req.headers.authorization ?? "").replace(/^Bearer /, "");
  return token.startsWith(TOKEN_PREFIX) ? userById(token.slice(TOKEN_PREFIX.length)) : undefined;
}

/**
 * Checks the access level a route asks for.
 *
 * @param access `public`, `optional`, `user`, `staff` or `admin`.
 * @param me Signed-in user, if any.
 */
function authorize(access, me) {
  if (access === "public" || access === "optional") return;
  if (!me) throw new HttpError(401, "Missing access token");
  if (access === "staff" && me.role === "CUSTOMER") throw forbidden();
  if (access === "admin" && me.role !== "ADMIN") throw forbidden();
}

/**
 * Looks the route up, enforces its access level and runs its handler.
 *
 * @param req Node request.
 * @param res Node response.
 */
async function dispatch(req, res) {
  const url = new URL(req.url, "http://mock");
  const path = url.pathname.replace(/\/+$/, "") || "/";
  const found = COMPILED.map((route) => ({ route, params: route.method === req.method ? route.match(path) : undefined })).find((hit) => hit.params);
  if (!found) throw new HttpError(404, `Cannot ${req.method} ${path}`);

  const me = currentUser(req);
  authorize(found.route.access, me);
  const body = ["POST", "PATCH", "PUT"].includes(req.method) ? await readBody(req) : {};
  const result = await found.route.handler({ me, body, params: found.params, query: url.searchParams, hasAuthHeader: Boolean(req.headers.authorization) });
  sendJson(res, result.status, result.body);
}

/**
 * Request listener of the mock backend.
 *
 * @param req Node request.
 * @param res Node response.
 */
export async function handle(req, res) {
  const path = new URL(req.url, "http://mock").pathname;
  if (path === "/__health") return sendJson(res, 200, { ok: true });
  if (path === "/__reset" && req.method === "POST") {
    seed();
    return sendJson(res, 200, { ok: true });
  }
  try {
    await dispatch(req, res);
  } catch (error) {
    if (error instanceof HttpError) return sendJson(res, error.status, error.payload);
    console.error(error);
    sendJson(res, 500, { statusCode: 500, message: "Mock backend error", error: "Internal Server Error" });
  }
}
