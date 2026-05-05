import * as v from "valibot";

export const URLScraperRequestSchema = v.object({
  url: v.pipe(v.string(), v.url()),
});

export type URLScraperRequest = v.InferOutput<typeof URLScraperRequestSchema>;
