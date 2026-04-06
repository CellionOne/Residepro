import app from "./app";
import { logger } from "./lib/logger";
import { db } from "@workspace/db";
import { residencesTable } from "@workspace/db/schema";
import { seed } from "./seed";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

async function autoSeedIfEmpty() {
  try {
    const rows = await db.select().from(residencesTable).limit(1);
    if (rows.length === 0) {
      logger.info("Database is empty — running seed...");
      await seed();
      logger.info("Auto-seed complete.");
    } else {
      logger.info({ count: rows.length }, "Database already seeded, skipping.");
    }
  } catch (err) {
    logger.error({ err }, "Auto-seed failed — server will still start.");
  }
}

app.listen(port, async (err) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  logger.info({ port }, "Server listening");
  await autoSeedIfEmpty();
});
