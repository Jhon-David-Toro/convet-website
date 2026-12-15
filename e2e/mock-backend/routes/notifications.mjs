import { notFound, omit, paginate } from "../http.mjs";
import { db } from "../store.mjs";
import { ok } from "./result.mjs";

const mine = (me) => db().notifications.filter((n) => n.userId === me.idUser);

function list({ me, query }) {
  const all = mine(me);
  const { data, meta } = paginate(all, query);
  return ok({
    data: data.map((notification) => omit(notification, "userId")),
    pagination: { page: meta.page, limit: meta.limit, total: meta.total, totalPages: meta.totalPages },
    unreadCount: all.filter((n) => !n.isRead).length,
  });
}

function readAll({ me }) {
  mine(me).forEach((n) => (n.isRead = true));
  return ok({ ok: true });
}

function readOne({ me, params }) {
  const notification = mine(me).find((n) => n.idNotification === params.id);
  if (!notification) throw notFound("Notification");
  notification.isRead = true;
  return ok({ ok: true });
}

export const notificationRoutes = [
  { method: "GET", path: "/notifications", access: "user", handler: list },
  { method: "PATCH", path: "/notifications/read-all", access: "user", handler: readAll },
  { method: "PATCH", path: "/notifications/:id/read", access: "user", handler: readOne },
];
