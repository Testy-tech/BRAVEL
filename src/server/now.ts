import "server-only";

import { connection } from "next/server";

/**
 * The current time for a dynamic render (countdowns, "time left"). Awaiting connection() keeps
 * the value out of prerendered output and out of render-time impurity checks.
 */
export async function requestNow(): Promise<number> {
  await connection();
  return Date.now();
}
