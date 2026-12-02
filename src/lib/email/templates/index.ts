import { siteConfig } from "@/config/site";
import { renderEmail, type Rendered } from "@/lib/email/templates/layout";

/** Absolute links are built by the caller from the site URL. */
type Links = { base: string; settings: string };

const name = siteConfig.name;

export const emailTemplates = {
  // Lawyers -----------------------------------------------------------------
  requestNew: (l: Links, p: { practiceArea: string; urgency: string; recipientId: string }): Rendered =>
    renderEmail(`New ${p.practiceArea.toLowerCase()} request`, {
      eyebrow: "New request",
      title: `A client needs help with ${p.practiceArea.toLowerCase()}.`,
      paragraphs: [`Urgency: ${p.urgency}. The client's name and contact details stay private until you accept and they confirm.`, "Requests close after 72 hours."],
      cta: { label: "Read the request", href: `${l.base}/inbox/${p.recipientId}` },
    }, l.settings),

  requestExpired: (l: Links, p: { practiceArea: string }): Rendered =>
    renderEmail("A request closed without an answer", {
      eyebrow: "Request expired",
      title: `A ${p.practiceArea.toLowerCase()} request has closed.`,
      paragraphs: ["It expired before you answered. Answering quickly, even to decline, helps clients and keeps your response rate up."],
      cta: { label: "Open your inbox", href: `${l.base}/inbox` },
    }, l.settings),

  verificationApproved: (l: Links): Rendered =>
    renderEmail("You're verified", {
      eyebrow: "Verification",
      title: "Your profile is verified.",
      paragraphs: [`Clients in your area can now find you on ${name} and send you requests. Verification lasts 12 months.`],
      cta: { label: "View your profile", href: `${l.base}/profile` },
    }, l.settings),

  verificationRejected: (l: Links, p: { reason: string | null }): Rendered =>
    renderEmail("Your verification needs changes", {
      eyebrow: "Verification",
      title: "We need a few changes before we can verify you.",
      paragraphs: [p.reason ? `Our reviewer wrote: "${p.reason}"` : "Please check your profile and documents.", "Update your profile and submit it again."],
      cta: { label: "Update your profile", href: `${l.base}/profile` },
    }, l.settings),

  verificationSuspended: (l: Links, p: { reason: string | null }): Rendered =>
    renderEmail("Your profile is suspended", {
      eyebrow: "Verification",
      title: "Your profile is hidden from clients.",
      paragraphs: [p.reason ? `Reason: "${p.reason}"` : "Please contact us for details.", "Reply to this email if you think this is a mistake."],
    }, l.settings),

  verificationExpiring: (l: Links, p: { date: string }): Rendered =>
    renderEmail("Your verification expires in 30 days", {
      eyebrow: "Verification",
      title: `Your verification expires on ${p.date}.`,
      paragraphs: ["Upload this year's practising fee receipt and resubmit, so clients can keep finding you."],
      cta: { label: "Renew verification", href: `${l.base}/profile` },
    }, l.settings),

  // Clients -----------------------------------------------------------------
  lawyerAccepted: (l: Links, p: { lawyerName: string; requestId: string }): Rendered =>
    renderEmail(`${p.lawyerName} accepted your request`, {
      eyebrow: "Request accepted",
      title: `${p.lawyerName} can help.`,
      paragraphs: ["Confirm to connect. Only then do they see your name and email address."],
      cta: { label: "Review and connect", href: `${l.base}/requests/${p.requestId}` },
      footnote: "This is general information about your request, not legal advice.",
    }, l.settings),

  lawyerDeclined: (l: Links, p: { lawyerName: string; requestId: string }): Rendered =>
    renderEmail(`${p.lawyerName} declined your request`, {
      eyebrow: "Request declined",
      title: `${p.lawyerName} can't take this on.`,
      paragraphs: ["You can send your request to another verified lawyer while it's open."],
      cta: { label: "Choose another lawyer", href: `${l.base}/requests/${p.requestId}` },
    }, l.settings),

  // Both --------------------------------------------------------------------
  connectionConfirmed: (l: Links, p: { otherName: string; connectionId: string }): Rendered =>
    renderEmail(`You're connected with ${p.otherName}`, {
      eyebrow: "Connected",
      title: `You're connected with ${p.otherName}.`,
      paragraphs: ["Your contact details are now shared with each other. You can message inside the app or close the matter at any time."],
      cta: { label: "Open the connection", href: `${l.base}/connections/${p.connectionId}` },
    }, l.settings),

  newMessage: (l: Links, p: { senderName: string; connectionId: string }): Rendered =>
    renderEmail(`New message from ${p.senderName}`, {
      eyebrow: "New message",
      title: `${p.senderName} sent you a message.`,
      paragraphs: ["For your privacy the message isn't included in this email."],
      cta: { label: "Read it", href: `${l.base}/connections/${p.connectionId}` },
      footnote: "We send at most one of these an hour for each conversation.",
    }, l.settings),
};
