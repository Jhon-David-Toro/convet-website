import { appointmentRoutes } from "./appointments.mjs";
import { authRoutes } from "./auth.mjs";
import { catalogRoutes } from "./catalog.mjs";
import { notificationRoutes } from "./notifications.mjs";
import { petRoutes } from "./pets.mjs";
import { recordRoutes } from "./records.mjs";
import { reviewRoutes } from "./reviews.mjs";
import { staffRoutes } from "./staff.mjs";
import { userRoutes } from "./users.mjs";

/** Every route of the mock backend; the first match wins, so literal paths come before `/:id` ones inside each module. */
export const routes = [
  ...authRoutes, ...userRoutes, ...petRoutes, ...catalogRoutes, ...staffRoutes,
  ...appointmentRoutes, ...recordRoutes, ...notificationRoutes, ...reviewRoutes,
];
