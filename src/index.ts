import { listenNewPairs } from "./new-pairs.js";
import { db } from "./db.js";
import { logger } from "./utils/logger.js";
import { startAnalyzer } from "./analyzer.js";

async function main() {
  logger.info("🚀 Starting Pumpfun Bot...");

  startAnalyzer();
  logger.info("🔍 Analyzer started");

  listenNewPairs();
}

main().catch((err) => {
  logger.error("Fatal error:", err);
  db.close();
  process.exit(1);
});
