import { forbidden } from "../http.mjs";

export const ok = (body) => ({ status: 200, body });

export const created = (body) => ({ status: 201, body });

/**
 * Lets only the owner, or staff, through.
 *
 * @param me Signed-in user.
 * @param ownerId Id of the owner of the resource.
 * @param message 403 message.
 */
export function assertOwnerOrStaff(me, ownerId, message) {
  if (me.idUser !== ownerId && me.role === "CUSTOMER") throw forbidden(message);
}
