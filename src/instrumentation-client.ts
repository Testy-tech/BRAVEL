import { z } from "zod";

// Avoid Zod's optional Function-constructor probe under the enforced browser CSP.
// Its normal interpreter validates the same schemas without unsafe-eval.
z.config({ jitless: true });
