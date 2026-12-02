import { siteConfig } from "@/config/site";

export type Rendered = { subject: string; html: string; text: string };

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);

type Block = { eyebrow: string; title: string; paragraphs: string[]; cta?: { label: string; href: string }; footnote?: string };

/**
 * One accessible, table-based email in the brand style: paper background, ink text, mono labels,
 * square corners, one ink button. Every dynamic value is escaped. A plain-text version is built
 * from the same content.
 */
export function renderEmail(subject: string, block: Block, settingsUrl: string): Rendered {
  const mono = "'SFMono-Regular',Menlo,Consolas,monospace";
  const sans = "-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";
  const paragraphs = block.paragraphs.map((p) => `<p style="margin:0 0 16px;font:400 16px/1.55 ${sans};color:#151515;">${escape(p)}</p>`).join("");
  const cta = block.cta
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 24px;"><tr><td style="background:#151515;"><a href="${escape(block.cta.href)}" style="display:inline-block;padding:14px 22px;font:500 15px/1 ${sans};color:#f6f5f1;text-decoration:none;">${escape(block.cta.label)}</a></td></tr></table>`
    : "";
  const html = `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escape(subject)}</title></head>
<body style="margin:0;padding:0;background:#f6f5f1;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f5f1;"><tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e3e2dc;">
<tr><td style="padding:20px 28px;border-bottom:1px solid #e3e2dc;font:500 16px/1 ${sans};color:#151515;">${escape(siteConfig.name)}</td></tr>
<tr><td style="padding:28px;">
<p style="margin:0 0 12px;font:400 11px/1.4 ${mono};letter-spacing:.12em;text-transform:uppercase;color:#6b6b66;">${escape(block.eyebrow)}</p>
<h1 style="margin:0 0 20px;font:500 26px/1.15 ${sans};letter-spacing:-.02em;color:#151515;">${escape(block.title)}</h1>
${paragraphs}${cta}
${block.footnote ? `<p style="margin:0;font:400 13px/1.5 ${sans};color:#6b6b66;">${escape(block.footnote)}</p>` : ""}
</td></tr>
<tr><td style="padding:16px 28px;border-top:1px solid #e3e2dc;font:400 12px/1.5 ${sans};color:#6b6b66;">You're getting this because you have an account with ${escape(siteConfig.name)}. <a href="${escape(settingsUrl)}" style="color:#151515;">Email settings</a></td></tr>
</table></td></tr></table></body></html>`;

  const text = [
    block.eyebrow.toUpperCase(),
    "",
    block.title,
    "",
    ...block.paragraphs.flatMap((p) => [p, ""]),
    ...(block.cta ? [`${block.cta.label}: ${block.cta.href}`, ""] : []),
    ...(block.footnote ? [block.footnote, ""] : []),
    `Email settings: ${settingsUrl}`,
  ].join("\n");

  return { subject, html, text };
}
