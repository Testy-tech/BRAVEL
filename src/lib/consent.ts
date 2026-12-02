/**
 * Consent wording shown to clients. The version is stored with every consent row, so change
 * the version whenever the text changes (never edit a published version's text).
 */
export const consentWording = {
  summary: {
    version: "summary-2026-12-v1",
    title: "Share your summary",
    text: "We will share this summary, without your name or contact details, with the lawyers you picked. You can withdraw at any time.",
    checkbox: "I agree to share this summary with the lawyers I picked.",
  },
  chatHistory: {
    version: "chat-2026-12-v1",
    title: "Share your conversation (optional)",
    text: "We will also share your questions and the answers from Ask with these lawyers, so they have more context. Personal details were already removed before anything was sent to the AI. You can withdraw this at any time.",
    checkbox: "I agree to share this conversation with the lawyers I picked.",
  },
  contactDetails: {
    version: "contact-2026-12-v1",
    title: "Share contact details",
    text: "We will share your name and email address with this lawyer, and show you theirs, so you can talk about your matter. Other lawyers you picked will be released. You can withdraw at any time, and the lawyer will lose access to your details straight away.",
    checkbox: "I agree to share my name and email address with this lawyer.",
  },
} as const;
