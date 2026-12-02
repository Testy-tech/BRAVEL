import { z } from "zod";

export const chatRequestSchema = z.object({
  chatId: z.uuid().optional(),
  jurisdictionId: z.uuid("Choose a jurisdiction."),
  question: z.string().trim().min(3, "Ask a fuller question.").max(2000, "Keep the question under 2,000 characters."),
});
export type ChatRequest = z.infer<typeof chatRequestSchema>;

export const renameChatSchema = z.object({ chatId: z.uuid(), title: z.string().trim().min(1).max(120) });
