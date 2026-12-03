/** AI settings. Server code reads these; nothing here is secret. */
export const aiConfig = {
  model: "claude-opus-5-5",
  /** Thinking depth. Answers come from a handful of passages, so medium is enough. */
  effort: "medium",
  maxTokens: 8000,
  /** Questions per user per day (UTC), by mode. */
  dailyLimit: { research: 60, client_qa: 25 },
  /** How many passages to retrieve and send. */
  passages: 8,
  /** Earlier turns sent with each question (user + assistant messages). */
  historyTurns: 6,
  /**
   * A passage is relevant if its semantic similarity reaches this, or it matched the full-text
   * search strongly. Below both for every passage, Claude is not called at all.
   */
  minSimilarity: 0.4,
  minFtsRank: 0.3,
} as const;

export const aiDisclaimer = "AI-generated from the sources shown. Check them before relying on this. Not legal advice.";

export const noSourcesReply =
  "The library does not currently have enough verified sources to answer this for the selected jurisdiction. No legal answer has been generated. Check your selected jurisdiction or consult a lawyer.";

export const noAnswerDisclaimer = "No source-backed answer available. Not legal advice.";
