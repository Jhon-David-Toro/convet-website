import { db } from "../store.mjs";
import { HttpError } from "../http.mjs";
import { authUser } from "../views.mjs";
import { created, ok } from "./result.mjs";

function login({ body }) {
  const email = String(body.email ?? "").toLowerCase();
  const user = db().users.find((u) => u.email.toLowerCase() === email && u.password === body.password);
  if (!user) throw new HttpError(401, "Invalid email or password");
  return created({ accessToken: `tok.${user.idUser}`, expiresIn: "1h", user: authUser(user) });
}

export const authRoutes = [
  { method: "POST", path: "/auth/login", access: "public", handler: login },
  { method: "GET", path: "/auth/me", access: "user", handler: ({ me }) => ok(authUser(me)) },
];
