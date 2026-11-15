import { z } from "zod";

import { legalDocTypes } from "@/lib/legal";

export const legalSearchSchema = z.object({
  query: z.string().trim().min(2, "Enter at least 2 characters.").max(1000, "Use 1,000 characters or fewer."),
  jurisdictionId: z.uuid("Choose a jurisdiction."),
  docTypes: z.array(z.enum(legalDocTypes)).max(legalDocTypes.length).optional(),
  limit: z.number().int().min(1).max(50).optional(),
});
export type LegalSearchInput = z.input<typeof legalSearchSchema>;
