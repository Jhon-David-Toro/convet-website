// Stateful in-memory stand-in for the NestJS backend (backend-convetaruba), used by the E2E suite.
// It speaks the HTTP contract the Next.js server expects (see src/lib/api/*.contract.ts), so the real Server
// Components, Server Actions and route handlers run unchanged. No dependencies.
//
//   node e2e/mock-backend/server.mjs      (MOCK_BACKEND_PORT, default 4010)
//   POST /__reset                         restores the seed data between scenarios
//   GET  /__health                        readiness probe
import { createServer } from "node:http";

import { handle } from "./router.mjs";
import { seed } from "./seed.mjs";

const PORT = Number(process.env.MOCK_BACKEND_PORT ?? 4010);

seed();
createServer((req, res) => void handle(req, res)).listen(PORT, () => console.log(`mock backend on :${PORT}`));
