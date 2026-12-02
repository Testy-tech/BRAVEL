import { z } from "zod";

export const messageLimits = { body: 4000, attachmentBytes: 10 * 1024 * 1024 } as const;
export const attachmentTypes = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
] as const;

export const sendMessageSchema = z
  .object({
    connectionId: z.uuid(),
    body: z.string().max(messageLimits.body, `Keep messages under ${messageLimits.body} characters.`).default(""),
    attachmentPath: z.string().max(300).optional(),
    attachmentName: z.string().trim().max(200).optional(),
  })
  .refine((v) => v.body.trim().length > 0 || v.attachmentPath, { message: "Write a message or attach a file." })
  .refine((v) => !v.attachmentPath || v.attachmentPath.startsWith(`${v.connectionId}/`), { message: "That attachment doesn't belong here." });
