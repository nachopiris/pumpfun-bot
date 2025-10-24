const { listenNewPairs } = require("./new-pairs.js")
const { db } = require("./db.js")
const { logger } = require("./utils/logger.js")
const { startAnalyzer } = require("./analyzer.js")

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
