import type { Credentials, Role } from "./env.types";

export const LIVE = Boolean(process.env.E2E_BASE_URL || process.env.E2E_BACKEND_URL);

export const MOCK_URL = `http://127.0.0.1:${process.env.MOCK_BACKEND_PORT ?? 4010}`;

export const CREDENTIALS: Record<Role, Credentials> = {
  customer: { email: process.env.E2E_CUSTOMER_EMAIL || "customer@convet.test", password: process.env.E2E_CUSTOMER_PASSWORD || "Passw0rd!" },
  vet: { email: process.env.E2E_STAFF_EMAIL || "vet@convet.test", password: process.env.E2E_STAFF_PASSWORD || "Passw0rd!" },
  admin: { email: process.env.E2E_ADMIN_EMAIL || "admin@convet.test", password: process.env.E2E_ADMIN_PASSWORD || "Passw0rd!" },
};

export const HOME_BY_ROLE: Record<Role, string> = { customer: "/app", vet: "/staff", admin: "/admin" };

export const SESSION_COOKIE = "convet_access_token";
