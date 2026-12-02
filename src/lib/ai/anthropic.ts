import "server-only";

import Anthropic from "@anthropic-ai/sdk";

let client: Anthropic | null = null;

/** Server-only Claude client. Reads ANTHROPIC_API_KEY; never import this from client code. */
export function anthropic(): Anthropic {
  if (!process.env.ANTHROPIC_API_KEY) throw new Error("Missing ANTHROPIC_API_KEY. Add it to .env.local (server only).");
  client ??= new Anthropic();
  return client;
}
