/** In-memory database of the mock backend; `seed()` (seed.mjs) fills it and `POST /__reset` refills it. */
export const store = { db: undefined };

/**
 * Returns the current database.
 *
 * @returns The in-memory tables.
 */
export function db() {
  return store.db;
}
