import { Hono } from "hono";
import { csrf } from "hono/csrf";
import { logger } from "hono/logger";
import { requestId } from "hono/request-id";
import { secureHeaders } from "hono/secure-headers";
import { HTTPException } from "hono/http-exception";
import { uaBlocker } from "@hono/ua-blocker";
import { aiBots } from "@hono/ua-blocker/ai-bots";
import { vValidator } from "@hono/valibot-validator";
import { URLScraperRequestSchema } from "./types";
import Scraper from "./scraper";
import { scraperRules } from "./scraper-rules";
import { errorHandler, notFoundHandler } from "./middleware";

const app = new Hono();
app.use(csrf());
app.use(logger());
app.use(requestId());
app.use(secureHeaders());
app.use(uaBlocker({ blocklist: aiBots }));

app.onError(errorHandler);
app.notFound(notFoundHandler);

app.basePath("/api").post("/extract", vValidator("json", URLScraperRequestSchema), async (c) => {
  let { url } = c.req.valid("json");

  try {
    const requestedUrl = new URL(url);

    // Use old.reddit.com for richer metadata
    if (requestedUrl.hostname.includes("reddit.com")) {
      requestedUrl.hostname = "old.reddit.com";
      url = requestedUrl.toString();
    }

    const scraper = new Scraper();
    await scraper.fetch(url);

    // Extract metadata using rules
    const metadata = await scraper.getMetadata(scraperRules);

    return c.json({
      metadata,
    });
  } catch (error) {
    console.error("Error while processing request: ", error);
    throw new HTTPException(500, { message: "Internal Server Error" });
  }
});

export default app;
