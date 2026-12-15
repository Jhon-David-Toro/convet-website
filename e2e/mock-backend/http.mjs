/** Error the router turns into a Nest-style JSON answer. */
export class HttpError extends Error {
  /**
   * @param status HTTP status.
   * @param message One message, or the list a validation pipe would return.
   */
  constructor(status, message) {
    super(Array.isArray(message) ? message.join(", ") : message);
    this.status = status;
    this.payload = { statusCode: status, message, error: status === 400 ? "Bad Request" : "Error" };
  }
}

export const notFound = (what) => new HttpError(404, `${what} not found`);

export const forbidden = (message = "You do not have permission to perform this action") => new HttpError(403, message);

export const badRequest = (message) => new HttpError(400, message);

/**
 * Sends a JSON answer.
 *
 * @param res Node response.
 * @param status HTTP status.
 * @param body JSON body; omitted when undefined.
 */
export function sendJson(res, status, body) {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(body === undefined ? "" : JSON.stringify(body));
}

/**
 * Reads a JSON request body; an invalid or empty body becomes `{}`.
 *
 * @param req Node request.
 * @returns The parsed body.
 */
export function readBody(req) {
  return new Promise((resolve) => {
    let raw = "";
    req.on("data", (chunk) => (raw += chunk));
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve({});
      }
    });
  });
}

/**
 * Paginates a list like the backend does (`{ data, meta }`).
 *
 * @param items Full list.
 * @param query URLSearchParams with `page` and `limit`.
 * @returns The requested page.
 */
export function paginate(items, query) {
  const page = Number(query.get("page") ?? 1);
  const limit = Number(query.get("limit") ?? 20);
  return { data: items.slice((page - 1) * limit, page * limit), meta: { total: items.length, page, limit, totalPages: Math.max(1, Math.ceil(items.length / limit)) } };
}

/**
 * Turns a route pattern such as `/pets/:id/deactivate` into a matcher.
 *
 * @param pattern Route pattern.
 * @returns A function returning the params of a matching path, or undefined.
 */
export function compile(pattern) {
  const names = [];
  const source = pattern.replace(/:(\w+)/g, (_, name) => (names.push(name), "([^/]+)"));
  const regex = new RegExp(`^${source}$`);
  return (path) => {
    const match = regex.exec(path);
    return match ? Object.fromEntries(names.map((name, index) => [name, decodeURIComponent(match[index + 1])])) : undefined;
  };
}

/**
 * Copy of an object without one key.
 *
 * @param object Source object.
 * @param key Key to leave out.
 * @returns The copy.
 */
export function omit(object, key) {
  return Object.fromEntries(Object.entries(object).filter(([name]) => name !== key));
}
